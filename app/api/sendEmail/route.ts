import { NextRequest, NextResponse } from 'next/server';
import { GmailSmtpProvider, EmailNotConfiguredError, EmailDeliveryError } from '@/app/lib/email/service';
import { EmailMessage } from '@/app/lib/email/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Basic validation
    if (!body.to || (!Array.isArray(body.to) && typeof body.to !== 'string')) {
      return NextResponse.json(
        { error: 'Missing or invalid "to" address(es)' },
        { status: 400 }
      );
    }

    if (!body.subject) {
      return NextResponse.json(
        { error: 'Missing "subject"' },
        { status: 400 }
      );
    }

    if (!body.body && !body.html_body && !body.payload) {
      return NextResponse.json(
        { error: 'Missing "body", "html_body", or "payload"' },
        { status: 400 }
      );
    }

    // Ensure to is always an array
    const toArray = Array.isArray(body.to) ? body.to : [body.to];

    // Map the user request fields flexibly to our interface
    const emailMessage: EmailMessage = {
      to: toArray,
      cc: body.cc ? (Array.isArray(body.cc) ? body.cc : [body.cc]) : undefined,
      bcc: body.bcc ? (Array.isArray(body.bcc) ? body.bcc : [body.bcc]) : undefined,
      subject: body.subject,
      body: body.body || body.payload || '',
      html_body: body.html_body,
      from_address: body.from_address || body.from || body.from_email,
      reply_to: body.reply_to,
      attachments: body.attachments,
    };

    const emailProvider = new GmailSmtpProvider();
    await emailProvider.send(emailMessage);

    return NextResponse.json({ message: 'Email sent successfully' }, { status: 200 });

  } catch (error) {
    console.error('Email API Error:', error);
    if (error instanceof EmailNotConfiguredError) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    if (error instanceof EmailDeliveryError) {
      return NextResponse.json(
        { error: error.message },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error while sending email' },
      { status: 500 }
    );
  }
}
