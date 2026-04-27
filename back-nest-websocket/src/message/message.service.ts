import { Injectable, ForbiddenException, NotFoundException, Inject, forwardRef } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChatGateway } from '../chat/chat.gateway';
import { CreateMessageDto } from './dto/create-message.dto';

@Injectable()
export class MessageService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => ChatGateway)) private chatGateway: ChatGateway,
  ) {}

  async getMessages(userId: string, roomId: string) {
    const member = await this.prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
    });
    if (!member) throw new ForbiddenException('Not a member of this room');

    const where: { roomId: string; createdAt?: { gte: Date } } = { roomId };
    if (member.canSeeHistoryFrom) {
      where.createdAt = { gte: member.canSeeHistoryFrom };
    }

    return this.prisma.message.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      include: {
        author: { select: { id: true, username: true, displayColor: true } },
        reactions: {
          include: { user: { select: { id: true, username: true } } },
        },
      },
    });
  }

  async deleteMessage(userId: string, role: Role, messageId: string) {
    const message = await this.prisma.message.findUnique({ where: { id: messageId } });
    if (!message) throw new NotFoundException('Message not found');
    if (message.authorId !== userId && role !== Role.ADMIN) {
      throw new ForbiddenException('Cannot delete this message');
    }
    await this.prisma.message.delete({ where: { id: messageId } });
    const result = { messageId, roomId: message.roomId };
    this.chatGateway.broadcastMessageDeleted(result);
    return result;
  }

  async createMessage(userId: string, roomId: string, dto: CreateMessageDto) {
    const member = await this.prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
    });
    if (!member) throw new ForbiddenException('Not a member of this room');

    return this.prisma.message.create({
      data: { roomId, authorId: userId, content: dto.content },
      include: {
        author: { select: { id: true, username: true, displayColor: true } },
        reactions: {
          include: { user: { select: { id: true, username: true } } },
        },
      },
    });
  }
}
