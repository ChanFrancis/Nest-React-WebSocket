import { Controller, Post, Param, Body, UseGuards, Req } from '@nestjs/common';
import { ReactionService } from './reaction.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ToggleReactionDto } from './dto/toggle-reaction.dto';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';

type AuthedRequest = { user: { userId: string; role: Role } };

@ApiTags('reactions')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('messages/:messageId/reactions')
export class ReactionController {
  constructor(private readonly reactionService: ReactionService) {}

  @Post('toggle')
  toggle(
    @Req() req: AuthedRequest,
    @Param('messageId') messageId: string,
    @Body() dto: ToggleReactionDto,
  ) {
    return this.reactionService.toggleReaction(req.user.userId, messageId, dto.emoji);
  }
}
