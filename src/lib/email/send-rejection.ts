import nodemailer from "nodemailer";

interface SendRejectionEmailInput {
  to: string;
  username: string;
  reason: string;
  reapplyDate: Date;
  siteUrl: string;
}

function getGmailConfig() {
  const user = process.env.GMAIL_USER?.trim().toLowerCase();
  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (!user || !appPassword) return null;
  return { user, appPassword };
}

export async function sendRejectionEmail({
  to,
  username,
  reason,
  reapplyDate,
  siteUrl,
}: SendRejectionEmailInput) {
  const gmail = getGmailConfig();

  if (!gmail) {
    throw new Error(
      "Gmail is not configured. Add GMAIL_USER and GMAIL_APP_PASSWORD to .env.local.",
    );
  }

  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: gmail.user,
      pass: gmail.appPassword,
    },
  });

  const dateStr = reapplyDate.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const info = await transporter.sendMail({
    from: `"FB Collector" <${gmail.user}>`,
    to,
    subject: "Your FB Collector membership application",
    html: `
      <p>Hi @${username},</p>
      <p>Your FB Collector membership application wasn't approved at this time.</p>
      <p><strong>Reason:</strong> ${reason}</p>
      <p>You're welcome to update your profile and reapply after <strong>${dateStr}</strong>.</p>
      <p>Log in at <a href="${siteUrl}/onboarding">${siteUrl}/onboarding</a> to make changes and resubmit when you're ready.</p>
      <p>— FB Collector</p>
    `,
  });

  if (!info.messageId) {
    throw new Error("Gmail accepted the request but did not return a message ID.");
  }

  return { sent: true as const };
}
