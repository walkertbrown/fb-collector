import { ImapFlow } from "imapflow";

export interface ParsedDonation {
  messageId: string;
  amount: number;
  donorName: string | null;
  note: string | null;
  anonymous: boolean;
}

function parseSubject(subject: string): { amount: number | null; donorName: string | null } {
  // "[Name] paid you $X.XX"
  const paidYou = subject.match(/^(.+?)\s+paid you \$(\d+(?:\.\d{2})?)/i);
  if (paidYou) {
    return { donorName: paidYou[1].trim(), amount: parseFloat(paidYou[2]) };
  }
  // "You received $X.XX from [Name]"
  const received = subject.match(/you received \$(\d+(?:\.\d{2})?) from (.+)/i);
  if (received) {
    return { donorName: received[2].trim(), amount: parseFloat(received[1]) };
  }
  // Fallback: any dollar amount
  const anyAmount = subject.match(/\$(\d+(?:\.\d{2})?)/);
  return { donorName: null, amount: anyAmount ? parseFloat(anyAmount[1]) : null };
}

function extractNote(rawSource: string): string | null {
  // "paid you $X for [note]"
  const forNote = rawSource.match(/paid you \$[\d.]+\s+for\s+(.+?)(?:\r?\n|$)/i);
  if (forNote) return forNote[1].trim().slice(0, 200);
  return null;
}

export async function fetchVenmoEmails(
  seenMessageIds: Set<string>
): Promise<ParsedDonation[]> {
  const user = process.env.GMAIL_USER?.trim().toLowerCase();
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");

  if (!user || !pass) {
    throw new Error("GMAIL_USER and GMAIL_APP_PASSWORD must be set in .env.local");
  }

  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user, pass },
    logger: false,
  });

  await client.connect();
  const results: ParsedDonation[] = [];

  try {
    const lock = await client.getMailboxLock("INBOX");
    try {
      const searchResult = await client.search({ from: "venmo@venmo.com" });
      const uids = Array.isArray(searchResult) ? searchResult : [];
      if (!uids.length) return results;

      for await (const msg of client.fetch(uids, { envelope: true, source: true })) {
        const rawId = msg.envelope?.messageId ?? String(msg.uid);
        const messageId = rawId.replace(/[<>\s]/g, "");

        if (seenMessageIds.has(messageId)) continue;

        const subject = msg.envelope?.subject ?? "";
        const { amount, donorName } = parseSubject(subject);
        if (!amount) continue;

        const sourceText = msg.source ? msg.source.toString("utf8") : "";
        const note = extractNote(sourceText + "\n" + subject);
        const anonymous =
          /\banonymous\b/i.test(sourceText) || /\banonymous\b/i.test(note ?? "");

        results.push({
          messageId,
          amount,
          donorName: anonymous ? null : donorName,
          note,
          anonymous,
        });
      }
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }

  return results;
}
