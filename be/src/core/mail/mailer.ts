import { Inject, Injectable, Logger } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/env.js';

export type MailMessage = {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  tags?: Record<string, string>;
};

export type MailResult = { id: string | null; delivered: boolean; error?: string };

/**
 * Sends transactional email through Resend's HTTP API. Without RESEND_API_KEY
 * (local development) the message is written to the log instead, so flows
 * that send links (verification, reset, invitations) remain testable.
 */
@Injectable()
export class Mailer {
  private readonly logger = new Logger(Mailer.name);

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  get isConfigured(): boolean {
    return Boolean(this.config.RESEND_API_KEY);
  }

  async send(msg: MailMessage): Promise<MailResult> {
    if (!this.config.RESEND_API_KEY) {
      this.logger.warn(`[mail:dev] to=${msg.to} subject="${msg.subject}"\n${msg.text ?? stripHtml(msg.html)}`);
      return { id: null, delivered: false, error: 'mail provider not configured' };
    }
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.config.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: this.config.MAIL_FROM,
          to: [msg.to],
          subject: msg.subject,
          html: msg.html,
          text: msg.text,
          reply_to: msg.replyTo,
          tags: msg.tags ? Object.entries(msg.tags).map(([name, value]) => ({ name, value })) : undefined,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      const body = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!res.ok) {
        this.logger.error(`resend rejected mail to ${msg.to}: ${res.status} ${body.message ?? ''}`);
        return { id: null, delivered: false, error: body.message ?? `HTTP ${res.status}` };
      }
      return { id: body.id ?? null, delivered: true };
    } catch (e) {
      this.logger.error(`mail to ${msg.to} failed: ${(e as Error).message}`);
      return { id: null, delivered: false, error: (e as Error).message };
    }
  }
}

function stripHtml(html: string): string {
  return html.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
}

/** Minimal, brand-consistent HTML email layout. All values must be pre-escaped. */
export function emailLayout(opts: { title: string; body: string; cta?: { label: string; url: string }; footer?: string }): string {
  const cta = opts.cta
    ? `<p style="margin:32px 0"><a href="${opts.cta.url}" style="background:#1d1a16;color:#f6f1e7;padding:14px 26px;border-radius:999px;text-decoration:none;font-family:Georgia,serif;letter-spacing:.04em">${opts.cta.label}</a></p>`
    : '';
  return `<!doctype html><html><body style="margin:0;background:#f6f1e7;padding:40px 16px;font-family:-apple-system,Segoe UI,Roboto,sans-serif;color:#1d1a16">
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#fffdf8;border:1px solid #e6dccb;border-radius:4px"><tr><td style="padding:44px 40px">
<p style="font-family:Georgia,serif;letter-spacing:.3em;font-size:11px;text-transform:uppercase;color:#8c7b6b;margin:0 0 28px">Thiệp Mời · Atelier</p>
<h1 style="font-family:Georgia,serif;font-weight:400;font-size:28px;line-height:1.25;margin:0 0 20px">${opts.title}</h1>
<div style="font-size:15px;line-height:1.7;color:#3a342c">${opts.body}</div>${cta}
<p style="font-size:12px;color:#8c7b6b;margin-top:36px;border-top:1px solid #eee4d3;padding-top:20px">${opts.footer ?? 'Bạn nhận được email này vì đã sử dụng dịch vụ của Thiệp Mời.'}</p>
</td></tr></table></body></html>`;
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
