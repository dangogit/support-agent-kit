/**
 * Gmail Support API - Google Apps Script
 *
 * Deploy this as a web app from the Google account that owns your support inbox.
 * It exposes a REST API for reading and replying to support emails.
 *
 * SETUP:
 * 1. Go to https://script.google.com
 * 2. Create a new project, paste this code
 * 3. Set the API_KEY below to a random secret string
 * 4. Deploy → New deployment → Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the deployment URL
 * 6. Save the URL + API key in your .env.local
 */

// ============================================================
// CONFIGURATION - Change this to a random secret string
// ============================================================
const API_KEY = 'YOUR_SECRET_KEY_HERE'; // Replace with: openssl rand -hex 32

// ============================================================
// REQUEST HANDLERS
// ============================================================

function doGet(e) {
  return handleRequest(e);
}

function doPost(e) {
  return handleRequest(e);
}

function handleRequest(e) {
  const params = e.parameter;

  // Auth check
  if (params.key !== API_KEY) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  const action = params.action;

  try {
    switch (action) {
      case 'list':
        return jsonResponse(listUnreadEmails(params.maxResults || 20, params.query));
      case 'read':
        return jsonResponse(readEmail(params.id));
      case 'reply':
        return jsonResponse(replyToEmail(params.threadId, params.messageId, params.body));
      case 'markRead':
        return jsonResponse(markAsRead(params.id));
      case 'archive':
        return jsonResponse(archiveEmail(params.id));
      case 'search':
        return jsonResponse(searchEmails(params.query, params.maxResults || 20));
      default:
        return jsonResponse({ error: 'Unknown action. Use: list, read, reply, markRead, archive, search' }, 400);
    }
  } catch (err) {
    return jsonResponse({ error: err.message }, 500);
  }
}

// ============================================================
// GMAIL OPERATIONS
// ============================================================

/**
 * List unread emails in inbox
 */
function listUnreadEmails(maxResults, extraQuery) {
  const query = extraQuery ? `is:unread ${extraQuery}` : 'is:unread in:inbox';
  return searchEmails(query, maxResults);
}

/**
 * Search emails with Gmail query syntax
 */
function searchEmails(query, maxResults) {
  const threads = GmailApp.search(query, 0, parseInt(maxResults));
  const results = [];

  for (const thread of threads) {
    const messages = thread.getMessages();
    const lastMessage = messages[messages.length - 1];

    results.push({
      threadId: thread.getId(),
      messageId: lastMessage.getId(),
      from: lastMessage.getFrom(),
      to: lastMessage.getTo(),
      subject: lastMessage.getSubject(),
      date: lastMessage.getDate().toISOString(),
      snippet: lastMessage.getPlainBody().substring(0, 200),
      isUnread: lastMessage.isUnread(),
      messageCount: messages.length,
      labels: thread.getLabels().map(l => l.getName()),
    });
  }

  return { emails: results, count: results.length, query: query };
}

/**
 * Read full email by message ID
 */
function readEmail(messageId) {
  if (!messageId) return { error: 'Missing id parameter' };

  const message = GmailApp.getMessageById(messageId);
  if (!message) return { error: 'Message not found' };

  const thread = message.getThread();
  const messages = thread.getMessages();

  // Return all messages in the thread for context
  const threadMessages = messages.map(msg => ({
    messageId: msg.getId(),
    from: msg.getFrom(),
    to: msg.getTo(),
    cc: msg.getCc(),
    subject: msg.getSubject(),
    date: msg.getDate().toISOString(),
    body: msg.getPlainBody(),
    isUnread: msg.isUnread(),
    attachments: msg.getAttachments().map(a => ({
      name: a.getName(),
      size: a.getSize(),
      contentType: a.getContentType(),
    })),
  }));

  return {
    threadId: thread.getId(),
    subject: message.getSubject(),
    messages: threadMessages,
    labels: thread.getLabels().map(l => l.getName()),
  };
}

/**
 * Reply to an email thread
 */
function replyToEmail(threadId, messageId, body) {
  if (!threadId) return { error: 'Missing threadId parameter' };
  if (!body) return { error: 'Missing body parameter' };

  // Decode body (it may be URL-encoded or base64)
  let decodedBody = body;
  try {
    if (body.match(/^[A-Za-z0-9+/=]+$/)) {
      decodedBody = Utilities.newBlob(Utilities.base64Decode(body)).getDataAsString();
    }
  } catch (e) {
    // Not base64, use as-is
  }

  const thread = GmailApp.getThreadById(threadId);
  if (!thread) return { error: 'Thread not found' };

  // Get the last message to reply to
  const messages = thread.getMessages();
  const lastMessage = messages[messages.length - 1];

  // Reply to the thread
  lastMessage.reply(decodedBody);

  return {
    success: true,
    threadId: threadId,
    repliedTo: lastMessage.getFrom(),
    subject: lastMessage.getSubject(),
  };
}

/**
 * Mark email as read
 */
function markAsRead(messageId) {
  if (!messageId) return { error: 'Missing id parameter' };

  const message = GmailApp.getMessageById(messageId);
  if (!message) return { error: 'Message not found' };

  message.markRead();

  return { success: true, messageId: messageId };
}

/**
 * Archive email (mark read + move to archive)
 */
function archiveEmail(messageId) {
  if (!messageId) return { error: 'Missing id parameter' };

  const message = GmailApp.getMessageById(messageId);
  if (!message) return { error: 'Message not found' };

  const thread = message.getThread();
  thread.markRead();
  thread.moveToArchive();

  return { success: true, threadId: thread.getId() };
}

// ============================================================
// HELPERS
// ============================================================

function jsonResponse(data, statusCode) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ============================================================
// TEST FUNCTION (run manually in Apps Script editor)
// ============================================================

function testListEmails() {
  const result = listUnreadEmails(5);
  Logger.log(JSON.stringify(result, null, 2));
}
