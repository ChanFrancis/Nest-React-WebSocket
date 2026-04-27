import { Controller, Get, Post, Delete, Param, Body, Query, UseGuards, Req } from '@nestjs/common';
import { RoomService } from './room.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateRoomDto } from './dto/create-room.dto';
import { InviteUserDto } from './dto/invite-user.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';

type AuthedRequest = { user: { userId: string; role: Role } };

@ApiTags('rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('rooms')
export class RoomController {
  constructor(private readonly roomService: RoomService) {}

  @Post()
  create(@Req() req: AuthedRequest, @Body() dto: CreateRoomDto) {
    return this.roomService.createRoom(req.user.userId, dto);
  }

  @Get('public')
  getPublic() {
    return this.roomService.getPublicRooms();
  }

  @Get('mine')
  getMine(@Req() req: AuthedRequest) {
    return this.roomService.getMyRooms(req.user.userId);
  }

  @Get('invitations')
  getInvitations(@Req() req: AuthedRequest) {
    return this.roomService.getPendingInvitations(req.user.userId);
  }

  @Get('users/search')
  searchUsers(@Query('q') q: string) {
    return this.roomService.searchAllUsers(q ?? '');
  }

  @Post(':id/join')
  join(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.roomService.joinRoom(req.user.userId, id);
  }

  @Get(':id/members')
  getMembers(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.roomService.getMembers(req.user.userId, id);
  }

  @Get(':id/users/search')
  searchUsersInRoom(@Req() req: AuthedRequest, @Param('id') id: string, @Query('q') q: string) {
    return this.roomService.searchUsersToInvite(req.user.userId, id, q ?? '');
  }

  @Post(':id/invite')
  invite(@Req() req: AuthedRequest, @Param('id') id: string, @Body() dto: InviteUserDto) {
    return this.roomService.inviteUser(req.user.userId, id, dto);
  }

  @Post('invitations/:id/accept')
  acceptInvitation(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.roomService.acceptInvitation(req.user.userId, id);
  }

  @Delete(':id/leave')
  leave(@Req() req: AuthedRequest, @Param('id') id: string) {
    return this.roomService.leaveRoom(req.user.userId, id);
  }
}
