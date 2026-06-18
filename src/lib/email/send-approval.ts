import nodemailer from "nodemailer";

interface SendApprovalEmailInput {
  to: string;
  username: string;
  siteUrl: string;
}

function getGmailConfig() {
  const user = process.env.GMAIL_USER?.trim().toLowerCase();
  const appPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");

  if (!user || !appPassword) {
    return null;
  }

  return { user, appPassword };
}

export async function sendApprovalEmail({
  to,
  username,
  siteUrl,
}: SendApprovalEmailInput) {
  const gmail = getGmailConfig();

  if (!gmail) {
    throw new Error(
      "Gmail is not configured. Add GMAIL_USER and GMAIL_APP_PASSWORD to .env.local and restart the dev server.",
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

  const info = await transporter.sendMail({
    from: `"FB Collector" <${gmail.user}>`,
    to,
    subject: "You're in — FB Collector membership approved",
    html: `
      <p>Your FB Collector membership has been approved.</p>
      <p>You can log in and start posting, selling, and joining waffles at
      <a href="${siteUrl}">${siteUrl}</a>.</p>
      <p>Your profile: <a href="${siteUrl}/profile/${username}">@${username}</a></p>
    `,
  });

  if (!info.messageId) {
    throw new Error("Gmail accepted the request but did not return a message ID.");
  }

  return { sent: true as const, messageId: info.messageId };
}
