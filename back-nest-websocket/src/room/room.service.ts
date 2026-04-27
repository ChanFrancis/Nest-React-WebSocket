import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  ConflictException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ChatGateway } from '../chat/chat.gateway';
import { CreateRoomDto } from './dto/create-room.dto';
import { InviteUserDto } from './dto/invite-user.dto';

@Injectable()
export class RoomService {
  constructor(
    private prisma: PrismaService,
    @Inject(forwardRef(() => ChatGateway)) private chatGateway: ChatGateway,
  ) {}

  async createRoom(userId: string, dto: CreateRoomDto) {
    const room = await this.prisma.room.create({
      data: {
        name: dto.name,
        isPublic: dto.isPublic ?? true,
        members: {
          create: { userId, canSeeHistoryFrom: null },
        },
      },
    });

    if (dto.inviteUsernames?.length) {
      for (const username of dto.inviteUsernames) {
        const invited = await this.prisma.user.findUnique({ where: { username } });
        if (invited) {
          await this.createInvitation(room.id, invited.id, userId, dto.allowHistory ?? true);
        }
      }
    }

    if (room.isPublic) {
      this.chatGateway.broadcastPublicRoom(room);
    }

    return room;
  }

  async getPublicRooms() {
    return this.prisma.room.findMany({
      where: { isPublic: true },
      select: {
        id: true,
        name: true,
        createdAt: true,
        _count: { select: { members: true } },
      },
    });
  }

  async getMyRooms(userId: string) {
    return this.prisma.room.findMany({
      where: { members: { some: { userId } } },
      select: { id: true, name: true, isPublic: true, createdAt: true },
    });
  }

  async joinRoom(userId: string, roomId: string) {
    const room = await this.prisma.room.findUnique({ where: { id: roomId } });
    if (!room) throw new NotFoundException('Room not found');
    if (!room.isPublic) throw new ForbiddenException('Room is private');

    const existing = await this.prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId } },
    });
    if (existing) throw new ConflictException('Already a member');

    const member = await this.prisma.roomMember.create({
      data: { roomId, userId, canSeeHistoryFrom: new Date() },
    });
    this.chatGateway.joinUserToRoom(userId, roomId);
    return member;
  }

  async inviteUser(inviterUserId: string, roomId: string, dto: InviteUserDto) {
    const isMember = await this.prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId: inviterUserId } },
    });
    if (!isMember) throw new ForbiddenException('Not a member of this room');

    const invited = await this.prisma.user.findUnique({ where: { username: dto.username } });
    if (!invited) throw new NotFoundException('User not found');

    const alreadyMember = await this.prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId: invited.id } },
    });
    if (alreadyMember) throw new ConflictException('User is already a member');

    return this.createInvitation(roomId, invited.id, inviterUserId, dto.allowHistory ?? true);
  }

  private async createInvitation(roomId: string, invitedUserId: string, inviterUserId: string, allowHistory: boolean) {
    const invitation = await this.prisma.roomInvitation.create({
      data: { roomId, invitedUserId, inviterUserId, allowHistory },
      include: {
        room: { select: { id: true, name: true } },
        inviterUser: { select: { username: true, displayColor: true } },
      },
    });
    this.chatGateway.sendInvitationToUser(invitedUserId, invitation);
    return invitation;
  }

  async leaveRoom(userId: string, roomId: string) {
    const room = await this.prisma.room.findUnique({ where: { id: roomId } });
    if (!room) throw new NotFoundException('Room not found');
    if (room.isGeneral) throw new ForbiddenException('Cannot leave the general room');

    await this.prisma.roomMember.delete({
      where: { roomId_userId: { roomId, userId } },
    });
    return { message: 'Left room' };
  }

  async getMembers(requesterId: string, roomId: string) {
    const isMember = await this.prisma.roomMember.findUnique({
      where: { roomId_userId: { roomId, userId: requesterId } },
    });
    if (!isMember) throw new Error('Not a member');

    return this.prisma.roomMember.findMany({
      where: { roomId },
      select: {
        joinedAt: true,
        user: { select: { id: true, username: true, displayColor: true } },
      },
      orderBy: { joinedAt: 'asc' },
    });
  }

  async searchAllUsers(q: string) {
    return this.prisma.user.findMany({
      where: { username: { contains: q, mode: 'insensitive' } },
      select: { id: true, username: true, displayColor: true },
      take: 10,
    });
  }

  async searchUsersToInvite(requesterId: string, roomId: string, q: string) {
    const members = await this.prisma.roomMember.findMany({
      where: { roomId },
      select: { userId: true },
    });
    const memberIds = members.map((m) => m.userId);
    if (!memberIds.includes(requesterId)) throw new ForbiddenException('Not a member');

    return this.prisma.user.findMany({
      where: {
        id: { notIn: memberIds },
        username: { contains: q, mode: 'insensitive' },
      },
      select: { id: true, username: true, displayColor: true },
      take: 10,
    });
  }

  async getPendingInvitations(userId: string) {
    return this.prisma.roomInvitation.findMany({
      where: { invitedUserId: userId, acceptedAt: null },
      include: {
        room: { select: { id: true, name: true } },
        inviterUser: { select: { username: true, displayColor: true } },
      },
    });
  }

  async acceptInvitation(userId: string, invitationId: string) {
    const invitation = await this.prisma.roomInvitation.findUnique({
      where: { id: invitationId },
    });
    if (!invitation) throw new NotFoundException('Invitation not found');
    if (invitation.invitedUserId !== userId) throw new ForbiddenException();
    if (invitation.acceptedAt) throw new ConflictException('Already accepted');

    const canSeeHistoryFrom = invitation.allowHistory ? null : new Date();

    await this.prisma.roomMember.create({
      data: { roomId: invitation.roomId, userId, canSeeHistoryFrom },
    });
    this.chatGateway.joinUserToRoom(userId, invitation.roomId);

    return this.prisma.roomInvitation.update({
      where: { id: invitationId },
      data: { acceptedAt: new Date() },
    });
  }
}
