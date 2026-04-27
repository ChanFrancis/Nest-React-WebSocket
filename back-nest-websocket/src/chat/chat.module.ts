import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ChatGateway } from './chat.gateway';
import { MessageModule } from '../message/message.module';
import { ReactionModule } from '../reaction/reaction.module';
import { PrismaModule } from '../prisma/prisma.module';
import { RoomModule } from '../room/room.module';

@Module({
  imports: [
    forwardRef(() => MessageModule),
    ReactionModule,
    PrismaModule,
    forwardRef(() => RoomModule),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET'),
      }),
    }),
  ],
  providers: [ChatGateway],
  exports: [ChatGateway],
})
export class ChatModule {}
