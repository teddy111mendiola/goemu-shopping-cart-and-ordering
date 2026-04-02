/**
 * Email Service
 *
 * Handles transactional email via Nodemailer (SMTP).
 * All sends are best-effort — failures are logged but do NOT
 * propagate errors to callers.
 *
 * If SMTP is not configured, all methods silently no-op with a warning.
 */

import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

// ============================================================================
// Email Service
// ============================================================================

class EmailService {
  private transporter: Transporter | null = null;

  private getTransporter(): Transporter | null {
    if (this.transporter) return this.transporter;

    if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
      return null;
    }

    this.transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort ?? 587,
      secure: (env.smtpPort ?? 587) === 465,
      auth: {
        user: env.smtpUser,
        pass: env.smtpPass,
      },
    });

    return this.transporter;
  }

  /**
   * Send welcome email to a newly signed-up customer.
   *
   * Contains their auto-generated Splynx login credentials and order number.
   * Best-effort — logs warning and returns if SMTP not configured or send fails.
   */
  async sendWelcomeEmail(params: {
    to: string;
    name: string;
    login: string;
    password: string;
    orderNumber: string;
  }): Promise<void> {
    const transporter = this.getTransporter();

    if (!transporter) {
      logger.warn(`[Email Service] SMTP not configured — skipping welcome email for: ${params.to}`);
      return;
    }

    const from = env.smtpFrom ?? env.smtpUser ?? 'noreply@goemu.com.au';

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <style>
    body { font-family: 'DM Sans', Arial, sans-serif; background: #F5F1EB; margin: 0; padding: 32px 16px; }
    .card { background: #fff; border-radius: 16px; padding: 40px 36px; max-width: 520px; margin: 0 auto; }
    h1 { font-family: Georgia, serif; color: #2C2C2C; font-size: 28px; margin: 0 0 8px; }
    p { color: #5A5A5A; font-size: 15px; line-height: 1.6; margin: 0 0 16px; }
    .creds { background: #F5F1EB; border-radius: 10px; padding: 20px 24px; margin: 24px 0; }
    .creds p { margin: 6px 0; font-size: 14px; }
    .label { font-weight: 700; color: #2C2C2C; }
    .order { background: #EEF6F1; border-radius: 10px; padding: 16px 24px; margin: 24px 0; }
    .order p { color: #2C2C2C; font-size: 15px; margin: 0; }
    .btn { display: inline-block; background: #C4652E; color: #fff; text-decoration: none;
           padding: 14px 28px; border-radius: 8px; font-weight: 700; font-size: 15px; margin-top: 8px; }
    .footer { text-align: center; font-size: 12px; color: #9A9A9A; margin-top: 32px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Welcome to GoEmu, ${params.name.split(' ')[0]}!</h1>
    <p>Your EmuTel account has been created and your order is confirmed. Here are your login credentials:</p>

    <div class="creds">
      <p><span class="label">Login:</span> ${params.login}</p>
      <p><span class="label">Password:</span> ${params.password}</p>
    </div>

    <p>Please save these credentials — your password won't be shown again. You can change it after signing in.</p>

    <div class="order">
      <p>Order confirmed: <strong>${params.orderNumber}</strong></p>
    </div>

    <a href="https://goemu.com.au/login" class="btn">Sign in to your account →</a>

    <div class="footer">
      <p>GoEmu · EmuTel Pty Ltd · Australia</p>
      <p>If you didn't create this account, please contact support immediately.</p>
    </div>
  </div>
</body>
</html>`;

    try {
      await transporter.sendMail({
        from,
        to: params.to,
        subject: `Welcome to GoEmu — your login details & order ${params.orderNumber}`,
        html,
      });
      logger.info(`[Email Service] Welcome email sent to: ${params.to}`);
    } catch (error: unknown) {
      logger.warn({ err: error }, '[Email Service] Failed to send welcome email');
      // Best-effort — do not re-throw
    }
  }
}

export const emailService = new EmailService();
