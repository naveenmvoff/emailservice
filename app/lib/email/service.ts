import nodemailer from 'nodemailer';
import { EmailMessage } from './types';

export class EmailNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EmailNotConfiguredError';
  }
}

export class EmailDeliveryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EmailDeliveryError';
  }
}

export class GmailSmtpProvider {
  private transporter: nodemailer.Transporter;

  constructor() {
    const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env;

    if (!SMTP_USER || !SMTP_PASSWORD) {
      throw new EmailNotConfiguredError('SMTP user and password are not configured. Please check your environment variables.');
    }

    this.transporter = nodemailer.createTransport({
      host: SMTP_HOST || 'smtp.gmail.com',
      port: Number(SMTP_PORT) || 587,
      secure: Number(SMTP_PORT) === 465, // true for 465, false for other ports
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASSWORD,
      },
    });
  }

  private resolveFromAddress(message: EmailMessage): string {
    if (message.from_address) {
      return message.from_address;
    }
    if (process.env.SMTP_FROM_EMAIL) {
      return process.env.SMTP_FROM_EMAIL;
    }
    if (process.env.SMTP_USER) {
      return process.env.SMTP_USER;
    }
    throw new EmailNotConfiguredError('From address is not configured');
  }

  public async send(message: EmailMessage): Promise<void> {
    const fromAddress = this.resolveFromAddress(message);

    const mailOptions: nodemailer.SendMailOptions = {
      from: fromAddress,
      to: message.to,
      cc: message.cc,
      bcc: message.bcc,
      subject: message.subject,
      text: message.body,
      html: message.html_body,
      replyTo: message.reply_to,
      attachments: message.attachments?.map((att) => ({
        filename: att.filename,
        content: att.content,
        encoding: att.encoding,
      })),
    };

    try {
      await this.transporter.sendMail(mailOptions);
    } catch (error) {
      if (error instanceof Error) {
        throw new EmailDeliveryError(`Email delivery failed: ${error.message}`);
      }
      throw new EmailDeliveryError('Email delivery failed due to unknown error');
    }
  }
}
