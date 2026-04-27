import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReactionService {
  constructor(private prisma: PrismaService) {}

  async toggleReaction(userId: string, messageId: string, emoji: string) {
    const existing = await this.prisma.reaction.findFirst({
      where: { messageId, userId },
    });

    if (existing) {
      if (existing.emoji === emoji) {
        await this.prisma.reaction.delete({ where: { id: existing.id } });
        return { action: 'removed', emoji, messageId, userId };
      } else {
        const updated = await this.prisma.reaction.update({
          where: { id: existing.id },
          data: { emoji },
          include: { user: { select: { id: true, username: true } } },
        });
        return { action: 'updated', reaction: updated, messageId };
      }
    }

    const reaction = await this.prisma.reaction.create({
      data: { messageId, userId, emoji },
      include: { user: { select: { id: true, username: true } } },
    });
    return { action: 'added', reaction, messageId };
  }
}
