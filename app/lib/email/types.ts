export interface EmailAttachment {
  filename: string;
  content: string | Buffer;
  encoding?: string;
}

export interface EmailMessage {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  html_body?: string;
  from_address?: string;
  reply_to?: string;
  attachments?: EmailAttachment[];
}
