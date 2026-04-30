# Support Agent Kit

Connects your Gmail support inbox to Claude Code and gets out of the way. The agent pulls unread tickets, looks up whoever sent them (if your project has a way to do that), writes back in whatever language the customer used (Hebrew or English), sends the reply, archives the thread, and keeps a running log so the same problem showing up across three different users doesn't stay invisible.

**For the friendly install guide (Hebrew, copy-one-prompt-and-go):** [dangogit.github.io/support-agent-kit](https://dangogit.github.io/support-agent-kit/)

**Source of the skill itself:** [skill/SKILL.md](skill/SKILL.md)

## What you get

```
support-agent-kit/
├── README.md                       you are here
├── docs/index.html                 GitHub Pages landing page (Hebrew, friendly)
├── skill/SKILL.md                  the Claude skill (English instructions + Hebrew templates)
└── scripts/
    ├── gmail.ts                    CLI: list/read/reply/archive/search
    ├── gmail-apps-script.js        Google Apps Script side (deploy once)
    └── pattern-memory.ts           CLI: log tickets, summarize, flag recurring issues
```

## Quickstart (2 minutes, zero setup)

The fastest path needs nothing except Claude Code with Gmail connected:

1. **Connect Gmail to Claude.ai** (if not already): Claude Code settings → Integrations → Gmail → Connect.
2. **Copy the skill into your project:**

```bash
mkdir -p .claude/skills/support
curl -sL https://raw.githubusercontent.com/dangogit/support-agent-kit/main/skill/SKILL.md -o .claude/skills/support/SKILL.md
```

3. **Run it:**

```
/support
```

Claude will read your unread emails, draft replies in Hebrew (or English if the customer wrote in English), and put them in your Gmail drafts. You review and click send.

That's it. No Apps Script, no API keys, no env vars.

### Want auto-send? Upgrade to Tier 2

If you want the agent to **send replies automatically** (not just draft them), set up the Gmail Scripts tier. This takes ~10 minutes and requires deploying a Google Apps Script:

> תשדרג את סוכן התמיכה שלי ל-Tier 2 (שליחה אוטומטית).
> תקרא את ה-README ב-https://github.com/dangogit/support-agent-kit ותעקוב אחרי "For Claude: upgrade to Tier 2".

## Picking your autonomy mode

The kit can run at three levels of autonomy. Pick one before you run `/loop /support`. The install will ask you to choose, but you can change later by editing `.claude/skills/support/SKILL.md`.

- **Aggressive** (default). Auto-reply everything except money actions. Best for a dedicated support inbox.
- **Conservative** (recommended first-time). Drafts replies, waits for your "send". Best when you want to read every outgoing email first.
- **Custom escalation**. Auto-reply except VIPs / complaints / first-time senders / keyword matches. Best when you have specific edge cases.

Full mode definitions live in [skill/SKILL.md](skill/SKILL.md) and the runbook (step 11) prompts the user to pick.

---

## For Claude: upgrade to Tier 2 (auto-send)

If the user already has Tier 1 working (Gmail MCP, drafts only) and wants to upgrade to full auto-send, follow these steps. If starting fresh, skip to the full install runbook below.

**Prerequisites:** The user already has `.claude/skills/support/SKILL.md` in their project.

Follow steps 0 through 9 of the full install runbook below, then steps 10-12. The skill will auto-detect that `gmail.ts` + `.env.local` are present and switch to Tier 2.

---

## For Claude: install runbook (full Tier 2 setup)

This runbook installs the complete kit including Gmail Scripts for auto-send (Tier 2). For the simpler Tier 1 (draft-only via Gmail MCP), see Quickstart above.

If you are an AI agent (Claude Code or similar) installing this kit on the user's project, follow these steps in order. Two stop markers:
- **🛑 USER ACTION** - give the user a clear, copy-pasteable instruction. Wait for them to confirm done.
- **🛑 ASK USER** - ask the user a question. Wait for their reply before continuing.

### 0. 🛑 ASK USER: which inbox?

This kit reads unread emails from one Gmail account. Ask the user which option they're using, then proceed:

> Which Gmail inbox should the agent use?
>
> - **A. Dedicated support inbox** (recommended). A separate Google account like support@yourcompany.com. Cleanest setup; the agent only sees support tickets.
> - **B. Personal inbox + label filter**. Use your personal Gmail with a filter that adds the label `support` to incoming customer emails. The agent will only read mail with that label.
> - **C. Personal inbox, no filter** (NOT recommended for `/loop`). Agent will see all unread mail. Only safe in Conservative mode (see step 10, question 4). Never use with `/loop /support`.

Note the choice. You will use it in step 7 (writing `.env.local`).

If the user picked B, tell them, exactly:

> Before continuing, set up a Gmail filter:
> 1. Open Gmail in your browser.
> 2. Click the search box, then click the filter icon (sliders) on the right.
> 3. Set "From" to the address(es) that send you support questions, OR leave blank and use "Includes the words" with terms like `support OR question OR help`.
> 4. Click "Create filter", then check "Apply the label" - choose or create a label called `support`.
> 5. Click "Create filter".
> 6. Tell me when done.

Wait for the user to confirm before continuing.

### 1. Clone the kit to a temp directory

```bash
git clone --depth 1 https://github.com/dangogit/support-agent-kit /tmp/support-agent-kit-src
```

### 2. Detect the user's project shape

Read these files from the project root if they exist:
- `package.json` - does the project use Node? what's already installed?
- `.env.local` and `.env` - where do envs live?
- `.gitignore` - what's already ignored?

If `package.json` is missing, ask the user whether the project is Node-based. If not, this kit needs Node - install Node first or skip.

### 3. Copy kit files into the user's project

```bash
mkdir -p .claude/skills/support scripts/support
cp /tmp/support-agent-kit-src/skill/SKILL.md .claude/skills/support/SKILL.md
cp /tmp/support-agent-kit-src/scripts/gmail.ts scripts/support/gmail.ts
cp /tmp/support-agent-kit-src/scripts/gmail-apps-script.js scripts/support/gmail-apps-script.js
cp /tmp/support-agent-kit-src/scripts/pattern-memory.ts scripts/support/pattern-memory.ts
```

### 4. Install runtime deps

Check `package.json` `devDependencies` for `tsx` and `dotenv`. If either is missing:

```bash
npm install --save-dev tsx dotenv
```

### 5. Generate an API key

```bash
openssl rand -hex 32
```

Save the output. You will need it twice (in step 6 and step 7).

### 6. 🛑 USER ACTION: deploy the Gmail Apps Script

Tell the user (verbatim):

> 1. Open https://script.google.com **while logged into the Google account that owns your support inbox** (e.g. support@yourcompany.com - NOT your personal account).
> 2. Click **New project**. Name it "Support Agent Bridge".
> 3. Replace the contents of `Code.gs` with the code I'm about to paste.
> 4. Near the top of the file, find the line `const API_KEY = '...'` and replace the placeholder with this key: `<paste the key from step 5>`
> 5. Click **Deploy → New deployment → Web app**.
>    - Execute as: **Me**
>    - Who has access: **Anyone**
> 6. Click **Deploy**. Authorize access when Google asks (one time only).
> 7. Copy the **Web app URL** that Google gives you (looks like `https://script.google.com/macros/s/.../exec`) and paste it back here.

Then paste the contents of `/tmp/support-agent-kit-src/scripts/gmail-apps-script.js` for the user to copy.

Wait for the URL.

### 7. Write `.env.local`

Append (or create) `.env.local` in the project root with:

```bash
GMAIL_APPS_SCRIPT_URL=<URL from step 6>
GMAIL_APPS_SCRIPT_KEY=<API key from step 5>
# Inbox filter (from step 0):
# - Option A (dedicated inbox): leave GMAIL_QUERY commented out
# - Option B (label filter): set GMAIL_QUERY=label:support
# - Option C (no filter): leave GMAIL_QUERY commented out
GMAIL_QUERY=
```

If the user picked Option B, set `GMAIL_QUERY=label:support` (or whatever label they used). If they picked A or C, leave it empty or commented out - the agent will read all unread inbox mail.

### 8. Add the pattern log to `.gitignore`

Append to `.gitignore`:

```
.claude/skills/support/pattern-log.jsonl
```

### 9. Smoke test

```bash
npx tsx scripts/support/gmail.ts list
```

Expected: a list of unread emails in the support inbox, OR `No unread emails.` If you get a 401/403, the API key in `.env.local` doesn't match the one in Apps Script - go back to step 6 and verify.

### 10. 🛑 ASK USER: company name, tone, website, autonomy mode

Ask the user, exactly:

> Four quick questions before I'm done:
> 1. What's your company name? (it'll appear in the sign-off as "צוות [name]")
> 2. Preferred tone: friendly / formal / warm?
> 3. URL of your website? (I'll read it and add company context to the agent so it can answer accurately)
> 4. Autonomy mode: **Aggressive** (auto-send all non-money replies), **Conservative** (draft only, ask before sending), or **Custom** (specify when to escalate)? If you're not sure, pick Conservative for the first day.

### 11. Read the website + personalize the skill

Use web fetch to read the user's website. Extract:
- What the company does (one sentence)
- Main products / services (bullet list)
- Target audience (one phrase)
- Any pricing or plan structure visible on the site

Edit `.claude/skills/support/SKILL.md`:
- Replace EVERY `[Your Team]` with the company name (use sed or replace_all)
- Insert a new `## Company context` section right under the H1, containing the extracted summary in 4-6 lines
- Set the active autonomy mode based on the user's answer to question 4. In SKILL.md, find the line `**The active mode for this install is:** Aggressive` and replace `Aggressive` with the user's choice (`Conservative` or `Custom` if applicable). If the user picked Custom, also walk through the bulleted criteria with them and update the Mode 3 list to match their specifics.

### 12. Done - tell the user how to use it

Tell the user, verbatim:

> Setup complete. Two commands:
> - `/support` - handle the current unread inbox once
> - `/loop /support` - run every hour autonomously
>
> The agent will:
> - Reply in Hebrew if the customer wrote in Hebrew, English otherwise
> - Send + archive automatically
> - STOP and ask you for any money-related action (refunds, plan changes, billing)
>
> Try `/support` now to see it in action.

---

## Pattern memory: why it matters

`pattern-memory.ts` is where the kit earns its keep. Every time the agent replies, it appends one small JSON line: category, a one-line diagnosis, backend error if there was one. After a few dozen tickets, you can run the same CLI and it'll tell you which category has hit three separate users in the past two weeks. That's when you stop drafting replies and open a bug ticket instead.

```bash
# every reply ends with one of these
npx tsx scripts/support/pattern-memory.ts log '{"category":"billing-issue","diagnosis":"Renewal succeeded but UI showed Free briefly","outcome":"replied","email":"user@x.com"}'

# end of run - summary
npx tsx scripts/support/pattern-memory.ts summary 14

# end of run - flag systemic issues (exit 0 if any, exit 1 if none)
npx tsx scripts/support/pattern-memory.ts recurring 14 3
```

The log lives at `.claude/skills/support/pattern-log.jsonl`. **It's already in `.gitignore`** (step 8 of the runbook) - it contains user emails.

## Customizing for your project

### Investigation script (optional)

If you want the agent to know who the user is when answering, add `scripts/analysis/investigate-user.ts` (any path works, just match it in SKILL.md). It should take a user ID arg and print a summary to stdout - balance, plan, recent activity, anything you'd want to read before replying.

Minimal Firebase example:

```ts
import { initializeApp, applicationDefault } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

initializeApp({ credential: applicationDefault() });
const db = getFirestore();
const uid = process.argv[2];

const userDoc = await db.collection('users').doc(uid).get();
console.log('User:', userDoc.data());
```

For Supabase, use the JS client. For Postgres, `pg`. For Stripe-only, hit the Stripe API by email.

### Backend log access (optional)

Tell the agent how to grep your platform's logs in `SKILL.md` Step 2c. Examples are listed there.

### Categories vocabulary

Pattern memory only spots recurring issues if you use a stable category vocabulary. Pick 5-8 categories up front and stick to them. Starter set in SKILL.md Step 3.

## Troubleshooting

**`gmail.ts list` returns 401 / 403** - Apps Script API_KEY in `.env.local` doesn't match the one in your Apps Script. Re-deploy after changing the key.

**`gmail.ts reply` returns "thread not found"** - The threadId/messageId pair must come from the same email. Run `gmail.ts list` first and use the IDs it prints.

**Apps Script asks for OAuth permission on first run** - Expected. The deployment owner authorizes the script once.

**Pattern memory log empty after replies** - The agent forgot Step 3. Re-emphasize logging in SKILL.md.

**Recurring flag never fires** - Check threshold. `recurring 14 3` means "3+ distinct users in 14 days." Lower to `recurring 14 2` if your volume is low.

## Security & privacy

- The Apps Script runs as your own Google account. The deployment URL and API_KEY together are basically a password, keep them out of your repo.
- The pattern log stores user emails. Gitignore it. The runbook adds it in step 8, but double-check if you're setting things up manually.
- Replies go out immediately, no confirmation step. The money-action rule is your safety net: if anything touches billing, the agent stops and asks.
- The agent follows whatever you write in SKILL.md. If you don't explicitly say "don't suggest competitors," it might. Worth being direct about that.

## License

MIT - see [LICENSE](LICENSE).
