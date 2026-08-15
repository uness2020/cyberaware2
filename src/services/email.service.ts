import nodemailer from "nodemailer";
import type { Transporter } from "nodemailer";

let _transporter: Transporter | null = null;

function getTransporter(): Transporter | null {
  if (!process.env.SMTP_USER || !process.env.SMTP_HOST) return null;
  if (!_transporter) {
    _transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS || "",
      },
    });
  }
  return _transporter;
}

export class EmailService {
  async sendPasswordResetEmail(
    to: string,
    resetToken: string,
    baseUrl: string
  ): Promise<void> {
    const transporter = getTransporter();
    if (!transporter) return;
    const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`;
    
    await transporter.sendMail({
      from: process.env.SMTP_FROM || "noreply@cyberaware.com",
      to,
      subject: "Reset Your Password - CyberAware",
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f4f7fa;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f7fa;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#1e40af,#3b82f6);padding:32px 40px;text-align:center;">
              <div style="display:inline-block;background:#ffffff;border-radius:8px;padding:8px 12px;margin-bottom:12px;">
                <span style="font-size:24px;font-weight:800;color:#1e40af;">CA</span>
              </div>
              <br>
              <h1 style="color:#ffffff;font-size:24px;margin:0;font-weight:600;">CyberAware</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <h2 style="color:#1e293b;font-size:20px;margin:0 0 16px;">Reset Your Password</h2>
              <p style="color:#475569;font-size:15px;line-height:1.6;margin:0 0 24px;">We received a request to reset your password. Click the button below to create a new password. This link will expire in 1 hour.</p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:8px 0 24px;">
                    <a href="${resetUrl}" style="display:inline-block;background:#1e40af;color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:8px;font-size:15px;font-weight:600;">Reset Password</a>
                  </td>
                </tr>
              </table>
              <p style="color:#94a3b8;font-size:13px;line-height:1.5;margin:0;">If you didn't request this, you can safely ignore this email. Your password will remain unchanged.</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:24px 40px;text-align:center;border-top:1px solid #e2e8f0;">
              <p style="color:#94a3b8;font-size:12px;margin:0;">CyberAware - Cybersecurity Training Platform</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    });
  }

  async sendEnrollmentEmail(
    to: string,
    courseName: string,
    enrollUrl: string
  ): Promise<void> {
    const transporter = getTransporter();
    if (!transporter) return;
    await transporter.sendMail({
      from: process.env.SMTP_FROM || "noreply@cyberaware.com",
      to,
      subject: `You've been enrolled in "${courseName}" - CyberAware`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f4f7fa;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f7fa;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#1e40af,#3b82f6);padding:32px 40px;text-align:center;">
              <div style="display:inline-block;background:#ffffff;border-radius:8px;padding:8px 12px;margin-bottom:12px;">
                <span style="font-size:24px;font-weight:800;color:#1e40af;">CA</span>
              </div>
              <br>
              <h1 style="color:#ffffff;font-size:24px;margin:0;font-weight:600;">CyberAware</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <h2 style="color:#1e293b;font-size:20px;margin:0 0 16px;">Course Enrollment</h2>
              <p style="color:#475569;font-size:15px;line-height:1.6;margin:0 0 8px;">You have been enrolled in a new course:</p>
              <p style="color:#1e40af;font-size:17px;font-weight:600;margin:0 0 24px;">${courseName}</p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:8px 0 24px;">
                    <a href="${enrollUrl}" style="display:inline-block;background:#1e40af;color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:8px;font-size:15px;font-weight:600;">Start Learning</a>
                  </td>
                </tr>
              </table>
              <p style="color:#94a3b8;font-size:13px;line-height:1.5;margin:0;">Complete the course at your own pace. Good luck!</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:24px 40px;text-align:center;border-top:1px solid #e2e8f0;">
              <p style="color:#94a3b8;font-size:12px;margin:0;">CyberAware - Cybersecurity Training Platform</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    });
  }

  async sendQuizResultEmail(
    to: string,
    quizTitle: string,
    score: number,
    totalPoints: number,
    passed: boolean
  ): Promise<void> {
    const transporter = getTransporter();
    if (!transporter) return;
    await transporter.sendMail({
      from: process.env.SMTP_FROM || "noreply@cyberaware.com",
      to,
      subject: `Quiz ${passed ? "Passed" : "Result"}: "${quizTitle}" - CyberAware`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f4f7fa;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f7fa;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#1e40af,#3b82f6);padding:32px 40px;text-align:center;">
              <div style="display:inline-block;background:#ffffff;border-radius:8px;padding:8px 12px;margin-bottom:12px;">
                <span style="font-size:24px;font-weight:800;color:#1e40af;">CA</span>
              </div>
              <br>
              <h1 style="color:#ffffff;font-size:24px;margin:0;font-weight:600;">CyberAware</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <h2 style="color:#1e293b;font-size:20px;margin:0 0 16px;">Quiz ${passed ? "Passed!" : "Results"}</h2>
              <p style="color:#475569;font-size:15px;line-height:1.6;margin:0 0 8px;">You completed the quiz:</p>
              <p style="color:#1e40af;font-size:17px;font-weight:600;margin:0 0 20px;">${quizTitle}</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f8fafc;border-radius:8px;padding:20px;">
                <tr>
                  <td style="padding:0 20px;">
                    <p style="color:#64748b;font-size:13px;margin:0 0 4px;">Your Score</p>
                    <p style="color:#1e293b;font-size:24px;font-weight:700;margin:0 0 12px;">${score} / ${totalPoints}</p>
                    <div style="background-color:#e2e8f0;border-radius:999px;height:8px;margin:0 0 12px;">
                      <div style="background-color:${passed ? "#22c55e" : "#ef4444"};border-radius:999px;height:8px;width:${totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0}%;"></div>
                    </div>
                    <p style="color:${passed ? "#16a34a" : "#dc2626"};font-size:14px;font-weight:600;margin:0;">${passed ? "Congratulations! You passed." : "Keep practicing — you'll get it next time."}</p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:24px 40px;text-align:center;border-top:1px solid #e2e8f0;">
              <p style="color:#94a3b8;font-size:12px;margin:0;">CyberAware - Cybersecurity Training Platform</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    });
  }

  async sendDeadlineReminderEmail(
    to: string,
    courseName: string,
    deadlineDays: number,
    courseUrl: string
  ): Promise<void> {
    const transporter = getTransporter();
    if (!transporter) return;
    await transporter.sendMail({
      from: process.env.SMTP_FROM || "noreply@cyberaware.com",
      to,
      subject: `Reminder: "${courseName}" due in ${deadlineDays} days - CyberAware`,
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin:0;padding:0;background-color:#f4f7fa;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f7fa;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:linear-gradient(135deg,#1e40af,#3b82f6);padding:32px 40px;text-align:center;">
              <div style="display:inline-block;background:#ffffff;border-radius:8px;padding:8px 12px;margin-bottom:12px;">
                <span style="font-size:24px;font-weight:800;color:#1e40af;">CA</span>
              </div>
              <br>
              <h1 style="color:#ffffff;font-size:24px;margin:0;font-weight:600;">CyberAware</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:40px;">
              <h2 style="color:#1e293b;font-size:20px;margin:0 0 16px;">Deadline Reminder</h2>
              <p style="color:#475569;font-size:15px;line-height:1.6;margin:0 0 8px;">The following course is due soon:</p>
              <p style="color:#1e40af;font-size:17px;font-weight:600;margin:0 0 8px;">${courseName}</p>
              <p style="color:#dc2626;font-size:15px;font-weight:600;margin:0 0 24px;">${deadlineDays} day${deadlineDays !== 1 ? "s" : ""} remaining</p>
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center" style="padding:8px 0 24px;">
                    <a href="${courseUrl}" style="display:inline-block;background:#1e40af;color:#ffffff;text-decoration:none;padding:14px 32px;border-radius:8px;font-size:15px;font-weight:600;">Complete Now</a>
                  </td>
                </tr>
              </table>
              <p style="color:#94a3b8;font-size:13px;line-height:1.5;margin:0;">Don't forget to complete your training before the deadline.</p>
            </td>
          </tr>
          <tr>
            <td style="background-color:#f8fafc;padding:24px 40px;text-align:center;border-top:1px solid #e2e8f0;">
              <p style="color:#94a3b8;font-size:12px;margin:0;">CyberAware - Cybersecurity Training Platform</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    });
  }
}

export const emailService = new EmailService();
