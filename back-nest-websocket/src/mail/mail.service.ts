import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private transporter: nodemailer.Transporter;

  constructor(private config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: config.getOrThrow<string>('MAIL_HOST'),
      port: config.get<number>('MAIL_PORT', 1025),
      secure: false,
      ignoreTLS: true,
      auth: false,
    } as any);
  }

  async sendVerificationEmail(to: string, token: string) {
    const url = `${this.config.getOrThrow('APP_URL')}/verify-email?token=${token}`;
    await this.transporter.sendMail({
      from: 'verification@chat.local',
      to,
      subject: 'Vérification de votre email',
      html: `<p>Cliquez ici pour vérifier votre email : <a href="${url}">${url}</a></p>`,
    });
  }
  
  async sendTwoFactorCode(to: string, code: string) {
    await this.transporter.sendMail({
      from: 'comfirm@chat.local',
      to,
      subject: 'Code de connexion',
      html: `<p>Votre code de connexion : <strong>${code}</strong> (valable 10 minutes)</p>`,
    });
  }
}