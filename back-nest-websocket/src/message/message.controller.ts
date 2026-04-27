import { Controller, Get, Post, Delete, Param, Body, UseGuards, Req } from '@nestjs/common';
import { MessageService } from './message.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateMessageDto } from './dto/create-message.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';

type AuthedRequest = { user: { userId: string; role: Role } };

@ApiTags('messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('rooms/:roomId/messages')
export class MessageController {
  constructor(private readonly messageService: MessageService) {}

  @Get()
  getMessages(@Req() req: AuthedRequest, @Param('roomId') roomId: string) {
    return this.messageService.getMessages(req.user.userId, roomId);
  }

  @Post()
  createMessage(
    @Req() req: AuthedRequest,
    @Param('roomId') roomId: string,
    @Body() dto: CreateMessageDto,
  ) {
    return this.messageService.createMessage(req.user.userId, roomId, dto);
  }

  @Delete(':messageId')
  deleteMessage(
    @Req() req: AuthedRequest,
    @Param('messageId') messageId: string,
  ) {
    return this.messageService.deleteMessage(req.user.userId, req.user.role, messageId);
  }
}
