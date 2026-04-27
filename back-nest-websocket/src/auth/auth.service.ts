import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Verify2faDto } from './dto/verify-2fa.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
  ) {}

  async register(dto: RegisterDto) {
    const existingEmail = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (existingEmail) throw new BadRequestException('Email already used');

    const existingUsername = await this.prisma.user.findUnique({
      where: { username: dto.username },
    });
    if (existingUsername) throw new BadRequestException('Username already used');

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const emailToken = crypto.randomBytes(32).toString('hex');

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        username: dto.username,
        passwordHash,
        emailToken,
      },
      select: { id: true, email: true, username: true },
    });

    await this.mail.sendVerificationEmail(dto.email, emailToken);
    return { message: 'Inscription réussie. Vérifiez votre email.', user };
  }

  async verifyEmail(token: string) {
    const user = await this.prisma.user.findFirst({
      where: { emailToken: token },
    });
    if (!user) throw new BadRequestException('Token invalide');

    await this.prisma.user.update({
      where: { id: user.id },
      data: { isEmailVerified: true, emailToken: null },
    });

    const generalRoom = await this.prisma.room.findFirst({ where: { isGeneral: true } });
    if (generalRoom) {
      const alreadyMember = await this.prisma.roomMember.findUnique({
        where: { roomId_userId: { roomId: generalRoom.id, userId: user.id } },
      });
      if (!alreadyMember) {
        await this.prisma.roomMember.create({
          data: { roomId: generalRoom.id, userId: user.id, canSeeHistoryFrom: null },
        });
      }
    }

    return { message: 'Email vérifié avec succès' };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    if (!user.isEmailVerified) {
      throw new UnauthorizedException('Email non vérifié');
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 10 * 60 * 1000);

    await this.prisma.user.update({
      where: { id: user.id },
      data: { twoFactorCode: code, twoFactorExpiry: expiry },
    });

    await this.mail.sendTwoFactorCode(user.email, code);
    return { message: 'Code 2FA envoyé par email' };
  }

  async verify2fa(dto: Verify2faDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (!user || user.twoFactorCode !== dto.code) {
      throw new UnauthorizedException('Code invalide');
    }
    if (!user.twoFactorExpiry || user.twoFactorExpiry < new Date()) {
      throw new UnauthorizedException('Code expiré');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { twoFactorCode: null, twoFactorExpiry: null },
    });

    const token = await this.signToken(user.id, user.role);
    return {
      user: { id: user.id, email: user.email, username: user.username, role: user.role },
      accessToken: token,
    };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        displayColor: true,
        role: true,
        createdAt: true,
      },
    });
    if (!user) throw new UnauthorizedException();
    return user;
  }

  private async signToken(userId: string, role: string) {
    return this.jwt.signAsync({ sub: userId, role });
  }
}