---
name: support
description: Handle customer support tickets from your Gmail support inbox. Fetches unread emails, investigates user accounts, diagnoses issues, drafts and sends replies autonomously, and logs each ticket to pattern memory so recurring issues surface as systemic flags.
---

# Customer Support Ticket Handler

Orchestrates the full support workflow: Gmail inbox → user investigation → diagnosis → reply → archive → log to pattern memory.

## Tools - two tiers

This skill works in two tiers depending on what's available. Check once at the start of every run:

### Tier 1 - Gmail MCP (zero setup, draft-only)
If Gmail MCP tools are available in your environment (search_threads, get_thread, create_draft, label_thread, unlabel_thread), use them directly. No scripts needed. The agent creates drafts instead of sending - the user reviews and sends from Gmail.

Tools to use:
- **List unread:** search_threads with query `is:unread in:inbox` (or `is:unread label:support` if the user set up a label filter)
- **Read thread:** get_thread with the thread ID
- **Reply:** create_draft in the relevant thread with the reply text
- **Archive:** unlabel_thread to remove the INBOX label
- **Label:** label_thread / unlabel_thread for organizing

In this tier, the autonomy mode is effectively Conservative: you draft, the user sends.

### Tier 2 - Gmail Scripts (requires setup, full auto-send)
If `scripts/support/gmail.ts` exists in the project AND `.env.local` contains `GMAIL_APPS_SCRIPT_URL`, use the CLI tools instead:

- **List unread:** `npx tsx scripts/support/gmail.ts list`
- **Read:** `npx tsx scripts/support/gmail.ts read <messageId>`
- **Reply + send:** `npx tsx scripts/support/gmail.ts reply <threadId> <messageId> "reply text"`
- **Archive:** `npx tsx scripts/support/gmail.ts archive <messageId>`

In this tier, all three autonomy modes (Aggressive, Conservative, Custom) are available.

### How to detect
At the start of each run:
1. Check if Gmail MCP tools are available (try listing tools or check environment).
2. Check if `scripts/support/gmail.ts` exists AND `.env.local` has `GMAIL_APPS_SCRIPT_URL`.
3. If both are available, prefer Tier 2 (it can send). If only MCP, use Tier 1. If neither, tell the user to set up one of them.

### Pattern memory
Pattern memory (`scripts/support/pattern-memory.ts`) works the same in both tiers. If the scripts are not installed (Tier 1 only), skip the pattern-memory logging steps - the agent can still track categories in conversation context and summarize at the end.

**Autonomy mode (configurable):** This kit ships in **Aggressive mode** by default. Three modes are supported. Pick one and edit this section to lock it in.

### Mode 1 - Aggressive (default)
Send replies and archive without asking. Only stop and escalate for money actions: refunds, subscription changes, credit/balance adjustments, billing portal actions.
Use when: dedicated support inbox, you trust the templates.

### Mode 2 - Conservative (recommended for first-time users)
Draft replies only. Never send without explicit user approval. After drafting, show the reply text to the user and wait for them to type "send" before calling `gmail.ts reply`. If the user says "skip" or edits the text, follow that instead.
Use when: mixed inbox, you want to read every reply first.

### Mode 3 - Custom escalation
Auto-reply except in these cases (always escalate to user):
- VIP customers (whitelist by email or domain)
- Negative sentiment / complaints (anger, frustration, threats to leave)
- Press / media / job inquiries
- First-time senders (no prior thread with this address)
- Any of these keywords in the subject or body: refund, lawyer, legal, GDPR, cancel, downgrade
Use when: you have specific edge cases that need human judgment.

**The active mode for this install is:** Aggressive

## Prerequisites

- **Gmail Apps Script** deployed (URL + key in `.env.local`) - see the kit's README for setup
- **Gmail CLI** at `scripts/support/gmail.ts`
- **Pattern Memory CLI** at `scripts/support/pattern-memory.ts`
- *(Optional)* a project-specific user-investigation script (e.g. `scripts/analysis/investigate-user.ts`) that takes a user ID and prints account state - see the README for how to plug yours in
- *(Optional)* backend logs available via your platform's CLI (e.g. `firebase functions:log`, `vercel logs`, etc.)

## Workflow

### Minimal mode (default for most users)

If your project has neither a user-investigation script nor a logs CLI, skip Steps 2b and 2c entirely. The agent can still: read the email, reply using the templates, send, archive, and log to pattern memory. Pattern memory keys on email address when no user ID is available.

This is the expected mode for businesses that don't have a user database (most solo founders, hackathon participants, simple shops). Steps 2b and 2c are upgrades, not requirements.

### Step 0: Load Pattern Memory

Before processing any tickets, load the pattern memory so you can spot recurring issues and cite prior context:

```bash
npx tsx scripts/support/pattern-memory.ts summary 14
```

Prints last 14 days of tickets grouped by category and backend error, with `[RECURRING]` flags for any pattern hit by 3+ distinct users. If a current ticket matches a recurring pattern, surface it in the final summary so the owner knows it's systemic, not a one-off.

### Step 1: Fetch Unread Support Emails

**Tier 1 (MCP):** Use the Gmail search_threads tool with query `is:unread in:inbox`. If the user configured a label filter, use `is:unread label:<label>` instead.

**Tier 2 (Scripts):**
```bash
npx tsx scripts/support/gmail.ts list
```

### Step 2: Process Each Ticket

#### 2a. Read the Full Email

**Tier 1 (MCP):** Use the Gmail get_thread tool with the thread ID from Step 1.

**Tier 2 (Scripts):**
```bash
npx tsx scripts/support/gmail.ts read <messageId>
```

Extract any user IDs, account IDs, or email addresses mentioned. Note the issue and any attachments.

#### 2b. Investigate the User (optional, project-specific)

If your project ships an investigation script, run it:

```bash
npx tsx scripts/analysis/investigate-user.ts <userId>
```

A good investigation script returns:
- The user's account state (balance, plan, status, customer-portal IDs)
- Recent activity (orders, predictions, errors)
- Any flags or anomalies relevant to support

If no user ID is in the email (e.g., they replied to a payment-provider notification), look them up by email or by external IDs visible in the email. Always try to find the user before asking them for their ID.

#### 2c. Check Backend Logs (optional, project-specific)

If your project has a logs CLI, point Claude here so it can confirm whether a request actually reached your backend before replying. Examples by platform - pick the one that matches:

- Firebase: `firebase functions:log --only <function-name> -n 400`
- Vercel: `vercel logs --since 1h`
- Fly.io: `flyctl logs`
- Render: via dashboard, or `render-cli logs`
- Railway: `railway logs`
- AWS Lambda: `aws logs tail /aws/lambda/<function-name>`
- Heroku: `heroku logs --tail -n 400`

If your project has none of these (no backend, or static site), skip this step. Treat the customer's report and any attached screenshot as the source of truth.

#### 2d. Draft Reply

**Language detection (apply first):**
- If the incoming email body is primarily Hebrew - use the **Hebrew templates** below.
- If the incoming email body is primarily English - use the **English templates** further down.
- Do not mix languages within a single reply. Match the customer's language.
- Edge case (very short message, mixed): default to Hebrew if the sender's email domain ends in `.co.il` or `.org.il`, or if the email subject is Hebrew. Otherwise English.

**Hebrew templates** (use when customer wrote in Hebrew):

תבנית 1 - תשובה רגילה עם אבחון:
```
היי [שם],

קיבלנו את הפנייה שלך, בדקנו ומצאנו ש[מה שמצאנו].

[הצעד הבא או ההסבר].

אם משהו לא ברור, כתוב/י לנו.

בברכה,
צוות [Your Team]
```

תבנית 2 - בקשת מידע נוסף:
```
היי [שם],

בשביל לבדוק מה קורה, נצטרך שתשלח/י:
1. את כתובת המייל שאיתה נרשמת
2. צילום מסך של מה שאת/ה רואה

ברגע שיגיע נחזור אליך.

בברכה,
צוות [Your Team]
```

תבנית 3 - העברה לטיפול ידני (פעולות כסף):
```
היי [שם],

קיבלנו את הפנייה. מישהו מהצוות יחזור אליך בקרוב בנוגע ל[הנושא].

אם יש עוד פרטים שרלוונטיים, אפשר לצרף אותם כאן בתשובה.

בברכה,
צוות [Your Team]
```

**Hebrew tone notes:**
- Default voice: first-person plural ("אנחנו", "בדקנו"). To switch to first-person singular for solo founders, replace with "אני בדקתי" / "מצאתי" and sign off with first name only.
- Use `את/ה` form to stay gender-neutral, OR pick one if the customer's name signals gender clearly.
- Sign off ALWAYS with "בברכה, צוות [Your Team]" (or first name in singular mode).
- Never use exclamation marks more than once per reply.
- No em dashes - use commas, regular dashes, or semicolons.

**English templates** (use when customer wrote in English):

**Tone & style:**
- Friendly, concise, solution-focused
- Never blame the user
- No em dashes - use commas, regular dashes, or semicolons
- Don't recommend competitors / third-party workarounds; only suggest things within your own product
- Sign off as your team's name (e.g., "The Acme Team")

**Reply structure:**
1. Acknowledge their issue (1 sentence)
2. What you found / diagnosis (1–2 sentences)
3. Solution or next steps (actionable)
4. Offer to help further

**Templates** - adapt to your product:

```
Hi [Name],

Thanks for reaching out! I checked your account and [what you found].

[Concrete next step or explanation].

Let me know if you need anything else!

Best,
The [Your] Team
```

```
Hi [Name],

Thanks for writing in. I looked into your account and found that [diagnosis].

[Explanation + what to try].

Please try again and let us know if the issue persists!

Best,
The [Your] Team
```

```
Hi [Name],

Thanks for contacting us! To help investigate, could you please share:
1. The email address you used to sign up
2. A screenshot of the issue you're seeing

This will help us resolve it quickly.

Best,
The [Your] Team
```

### Step 3: Send, Archive, Log

For each ticket (autonomy rule: do not ask for approval unless it's a money action):

1. Send the reply:

   **Tier 1 (MCP):** Use create_draft in the thread. Tell the user: "I've drafted a reply to [sender] - check your Gmail drafts to review and send."

   **Tier 2 (Scripts):**
   ```bash
   npx tsx scripts/support/gmail.ts reply <threadId> <messageId> "reply text"
   ```

2. Archive the thread:

   **Tier 1 (MCP):** Use unlabel_thread to remove the INBOX label from the thread.

   **Tier 2 (Scripts):**
   ```bash
   npx tsx scripts/support/gmail.ts archive <messageId>
   ```

3. Log to pattern memory so future runs can spot recurrences:
   (Tier 2 only. If running Tier 1 without scripts installed, skip this step and summarize categories at the end of the run instead.)
   ```bash
   npx tsx scripts/support/pattern-memory.ts log '{
     "userId": "<uid or empty>",
     "email": "<user email>",
     "category": "<short stable category - pick a vocab and stick to it>",
     "diagnosis": "<one-line root cause>",
     "backendError": "<exact error string if any, else empty>",
     "outcome": "replied",
     "replyType": "<short label for which template you used>"
   }'
   ```
   For money escalations (you did NOT send a reply), use `"outcome": "escalated"` and still log so escalation patterns are visible too.

   **Pick a category vocabulary up front and stick to it.** Suggested starter set you can adapt:
   - `account-access` (login, password, signup issues)
   - `billing-issue` (charge missing, double charge, plan confusion)
   - `refund-request`
   - `feature-not-working` (something is broken or unclear)
   - `expectation-gap` (it works but the user wanted something else)
   - `data-missing` (their data/output isn't where they expect)
   - `other`

### Step 4: Summary

After processing all tickets, show a summary:
- Total tickets processed
- Replies sent / escalations raised
- Tickets needing follow-up
- Recurring patterns. Always run this check and include its output:
  ```bash
  npx tsx scripts/support/pattern-memory.ts recurring 14 3
  ```
  If it prints any lines, flag each as a systemic issue worth investigating - not just an individual ticket.

## Quick Commands

Common phrasings users will invoke this skill with:
- "check support tickets" - full workflow
- "any new tickets?" - full workflow
- "reply to this ticket: [content]" - skip to drafting from pasted content
- "investigate user [userId]" - skip to Step 2b only

## Invoice / Receipt Verification Rule

If a user attaches a PDF invoice claiming a charge, verify it is actually from your business before responding (check the merchant name and domain on the invoice, not just the user's claim).
