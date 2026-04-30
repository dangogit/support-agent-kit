/**
 * Gmail Support CLI
 *
 * Calls the Google Apps Script web app to manage support emails.
 *
 * Usage:
 *   npx tsx scripts/support/gmail.ts list              # List unread emails
 *   npx tsx scripts/support/gmail.ts list 10            # List 10 unread emails
 *   npx tsx scripts/support/gmail.ts read <messageId>   # Read full email thread
 *   npx tsx scripts/support/gmail.ts reply <threadId> <messageId> "reply text"  # Reply to thread
 *   npx tsx scripts/support/gmail.ts mark-read <messageId>  # Mark as read
 *   npx tsx scripts/support/gmail.ts archive <messageId>   # Archive thread (mark read + remove from inbox)
 *   npx tsx scripts/support/gmail.ts search "query"     # Search with Gmail query
 *
 * Requires GMAIL_APPS_SCRIPT_URL and GMAIL_APPS_SCRIPT_KEY in .env.local
 */

import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load .env.local
config({ path: resolve(__dirname, '../../.env.local') });

const API_URL = process.env.GMAIL_APPS_SCRIPT_URL;
const API_KEY = process.env.GMAIL_APPS_SCRIPT_KEY;

if (!API_URL || !API_KEY) {
  console.error(
    'Missing GMAIL_APPS_SCRIPT_URL or GMAIL_APPS_SCRIPT_KEY in .env.local'
  );
  console.error('');
  console.error('Add these to your .env.local:');
  console.error(
    '  GMAIL_APPS_SCRIPT_URL=https://script.google.com/macros/s/.../exec'
  );
  console.error('  GMAIL_APPS_SCRIPT_KEY=your-secret-key');
  process.exit(1);
}

interface Email {
  threadId: string;
  messageId: string;
  from: string;
  to: string;
  subject: string;
  date: string;
  snippet: string;
  isUnread: boolean;
  messageCount: number;
  labels: string[];
}

interface ThreadMessage {
  messageId: string;
  from: string;
  to: string;
  cc: string;
  subject: string;
  date: string;
  body: string;
  isUnread: boolean;
  attachments: { name: string; size: number; contentType: string }[];
}

async function callApi(
  params: Record<string, string>
): Promise<Record<string, unknown>> {
  const url = new URL(API_URL!);
  url.searchParams.set('key', API_KEY!);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url.toString(), { redirect: 'follow' });

  if (!response.ok) {
    throw new Error(`API error: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<Record<string, unknown>>;
}

async function listEmails(maxResults: string = '20') {
  const customQuery = process.env.GMAIL_QUERY?.trim();
  const params: Record<string, string> = { action: 'list', maxResults };
  if (customQuery) params.query = customQuery;
  const result = await callApi(params);
  const emails = (result.emails as Email[]) || [];

  if (emails.length === 0) {
    console.log('No unread emails.');
    return;
  }

  console.log(`\n📬 ${emails.length} unread email(s):\n`);
  console.log(
    '─'.repeat(100)
  );

  for (let i = 0; i < emails.length; i++) {
    const e = emails[i];
    const date = new Date(e.date).toLocaleString();
    console.log(
      `  ${i + 1}. [${date}] From: ${e.from}`
    );
    console.log(`     Subject: ${e.subject}`);
    console.log(
      `     Preview: ${e.snippet.replace(/\n/g, ' ').substring(0, 120)}...`
    );
    console.log(`     ID: ${e.messageId} | Thread: ${e.threadId}`);
    if (e.messageCount > 1) {
      console.log(`     (${e.messageCount} messages in thread)`);
    }
    console.log('─'.repeat(100));
  }
}

async function readEmail(messageId: string) {
  const result = await callApi({ action: 'read', id: messageId });

  if (result.error) {
    console.error(`Error: ${result.error}`);
    return;
  }

  const messages = (result.messages as ThreadMessage[]) || [];
  console.log(`\n📧 Thread: ${result.subject}`);
  console.log(`   Thread ID: ${result.threadId}`);
  console.log(`   Labels: ${(result.labels as string[])?.join(', ') || 'none'}`);
  console.log('═'.repeat(100));

  for (const msg of messages) {
    const date = new Date(msg.date).toLocaleString();
    console.log(`\n  From: ${msg.from}`);
    console.log(`  To: ${msg.to}`);
    if (msg.cc) console.log(`  CC: ${msg.cc}`);
    console.log(`  Date: ${date}`);
    if (msg.attachments?.length) {
      console.log(
        `  Attachments: ${msg.attachments.map((a) => `${a.name} (${(a.size / 1024).toFixed(1)}KB)`).join(', ')}`
      );
    }
    console.log('─'.repeat(80));
    console.log(msg.body);
    console.log('─'.repeat(80));
  }
}

async function replyToEmail(
  threadId: string,
  messageId: string,
  body: string
) {
  // Base64-encode the body to avoid URL encoding issues
  const encodedBody = Buffer.from(body).toString('base64');
  const result = await callApi({
    action: 'reply',
    threadId,
    messageId,
    body: encodedBody,
  });

  if (result.error) {
    console.error(`Error: ${result.error}`);
    return;
  }

  console.log(`Replied to: ${result.repliedTo}`);
  console.log(`Subject: ${result.subject}`);
}

async function markRead(messageId: string) {
  const result = await callApi({ action: 'markRead', id: messageId });

  if (result.error) {
    console.error(`Error: ${result.error}`);
    return;
  }

  console.log(`Marked as read: ${messageId}`);
}

async function archiveEmail(messageId: string) {
  const result = await callApi({ action: 'archive', id: messageId });

  if (result.error) {
    console.error(`Error: ${result.error}`);
    return;
  }

  console.log(`Archived thread: ${result.threadId}`);
}

async function searchEmails(query: string, maxResults: string = '20') {
  const result = await callApi({ action: 'search', query, maxResults });
  const emails = (result.emails as Email[]) || [];

  if (emails.length === 0) {
    console.log(`No emails matching: ${query}`);
    return;
  }

  console.log(`\n🔍 ${emails.length} result(s) for "${query}":\n`);
  console.log('─'.repeat(100));

  for (let i = 0; i < emails.length; i++) {
    const e = emails[i];
    const date = new Date(e.date).toLocaleString();
    console.log(`  ${i + 1}. [${date}] From: ${e.from}`);
    console.log(`     Subject: ${e.subject}`);
    console.log(
      `     Preview: ${e.snippet.replace(/\n/g, ' ').substring(0, 120)}...`
    );
    console.log(`     ID: ${e.messageId} | Thread: ${e.threadId}`);
    console.log('─'.repeat(100));
  }
}

// ============================================================
// CLI
// ============================================================

async function main() {
  const [command, ...args] = process.argv.slice(2);

  switch (command) {
    case 'list':
      await listEmails(args[0]);
      break;
    case 'read':
      if (!args[0]) {
        console.error('Usage: gmail.ts read <messageId>');
        process.exit(1);
      }
      await readEmail(args[0]);
      break;
    case 'reply':
      if (args.length < 3) {
        console.error(
          'Usage: gmail.ts reply <threadId> <messageId> "reply body"'
        );
        process.exit(1);
      }
      await replyToEmail(args[0], args[1], args.slice(2).join(' '));
      break;
    case 'mark-read':
      if (!args[0]) {
        console.error('Usage: gmail.ts mark-read <messageId>');
        process.exit(1);
      }
      await markRead(args[0]);
      break;
    case 'archive':
      if (!args[0]) {
        console.error('Usage: gmail.ts archive <messageId>');
        process.exit(1);
      }
      await archiveEmail(args[0]);
      break;
    case 'search':
      if (!args[0]) {
        console.error('Usage: gmail.ts search "query"');
        process.exit(1);
      }
      await searchEmails(args[0], args[1]);
      break;
    default:
      console.log('Gmail Support CLI');
      console.log('');
      console.log('Commands:');
      console.log('  list [max]                            List unread emails');
      console.log(
        '  read <messageId>                      Read full email thread'
      );
      console.log(
        '  reply <threadId> <messageId> "text"    Reply to email thread'
      );
      console.log(
        '  mark-read <messageId>                 Mark email as read'
      );
      console.log(
        '  archive <messageId>                   Archive thread'
      );
      console.log(
        '  search "query" [max]                  Search emails'
      );
      process.exit(0);
  }
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
