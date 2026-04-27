import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ToggleReactionDto {
  @ApiProperty({ example: '👍' })
  @IsString()
  emoji: string;
}
