import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { JwtService } from '@nestjs/jwt';
import { MessageService } from '../message/message.service';
import { ReactionService } from '../reaction/reaction.service';
import { PrismaService } from '../prisma/prisma.service';

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSocketMap = new Map<string, string>();

  constructor(
    private jwtService: JwtService,
    private messageService: MessageService,
    private reactionService: ReactionService,
    private prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth?.token as string;
      const payload = this.jwtService.verify<{ sub: string }>(token);
      client.data.userId = payload.sub;
      this.userSocketMap.set(payload.sub, client.id);

      const userRecord = await this.prisma.user.findUnique({
        where: { id: payload.sub },
        select: { username: true },
      });
      client.data.username = userRecord?.username ?? '';

      const memberships = await this.prisma.roomMember.findMany({
        where: { userId: payload.sub },
        select: { roomId: true },
      });
      for (const { roomId } of memberships) {
        await client.join(roomId);
      }
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    if (client.data.userId) {
      this.userSocketMap.delete(client.data.userId as string);
    }
  }

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const userId = client.data.userId as string;
    const member = await this.prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId: data.roomId, userId } },
    });
    if (!member) {
      client.emit('error', { message: 'Not a member of this room' });
      return;
    }
    await client.join(data.roomId);
  }

  joinUserToRoom(userId: string, roomId: string) {
    const socketId = this.userSocketMap.get(userId);
    if (socketId) {
      const socket = this.server.sockets.sockets.get(socketId);
      socket?.join(roomId);
    }
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @MessageBody() data: { roomId: string; content: string },
    @ConnectedSocket() client: Socket,
  ) {
    const userId = client.data.userId as string;
    try {
      const message = await this.messageService.createMessage(userId, data.roomId, {
        content: data.content,
      });
      this.server.to(data.roomId).emit('newMessage', message);
    } catch (e: unknown) {
      client.emit('error', { message: (e as Error).message });
    }
  }

  @SubscribeMessage('typing')
  handleTyping(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const userId = client.data.userId as string;
    const username = client.data.username as string;
    client.to(data.roomId).emit('userTyping', { userId, username });
  }

  @SubscribeMessage('stopTyping')
  handleStopTyping(
    @MessageBody() data: { roomId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const userId = client.data.userId as string;
    client.to(data.roomId).emit('userStoppedTyping', { userId });
  }

  @SubscribeMessage('toggleReaction')
  async handleToggleReaction(
    @MessageBody() data: { messageId: string; emoji: string },
    @ConnectedSocket() client: Socket,
  ) {
    const userId = client.data.userId as string;
    try {
      const result = await this.reactionService.toggleReaction(userId, data.messageId, data.emoji);
      const message = await this.prisma.message.findUnique({
        where: { id: data.messageId },
        select: { roomId: true },
      });
      if (message) {
        this.server.to(message.roomId).emit('reactionUpdated', result);
      }
    } catch (e: unknown) {
      client.emit('error', { message: (e as Error).message });
    }
  }

  sendInvitationToUser(userId: string, invitation: unknown) {
    const socketId = this.userSocketMap.get(userId);
    if (socketId) {
      this.server.to(socketId).emit('newInvitation', invitation);
    }
  }

  broadcastPublicRoom(room: unknown) {
    this.server.emit('publicRoomCreated', room);
  }

  broadcastMessageDeleted({ messageId, roomId }: { messageId: string; roomId: string }) {
    this.server.to(roomId).emit('messageDeleted', { messageId });
  }
}
