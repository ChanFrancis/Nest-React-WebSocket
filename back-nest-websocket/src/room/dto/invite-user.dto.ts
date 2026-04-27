import { IsString, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class InviteUserDto {
  @ApiProperty()
  @IsString()
  username: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  allowHistory?: boolean;
}
