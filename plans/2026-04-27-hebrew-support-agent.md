# Hebrew Support Agent Kit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Generalize the existing `support-agent-kit` for Hebrew-speaking business owners, restructure the README into a Claude-followable runbook, build an Apple-style RTL HTML landing page, publish the kit as a public GitHub repo with GitHub Pages so hackathon participants can install via a single copy-paste prompt.

**Architecture:** No code changes to scripts (`gmail.ts`, `pattern-memory.ts`, `gmail-apps-script.js`). Content-only updates to `SKILL.md` (Hebrew templates + language detection + minimal mode) and `README.md` (split into human intro + machine runbook). New `docs/index.html` becomes the public landing page. Repo published as `github.com/dangogit/support-agent-kit` (public), Pages serves from `/docs`.

**Tech Stack:** Markdown, HTML5/CSS3 (Assistant + Frank Ruhl Libre fonts, RTL), vanilla JS (copy buttons), git, GitHub CLI (`gh`), GitHub Pages.

**Working directory for all tasks:** `/Users/danielgoldman/Desktop/projects/ncode-hackathon/support-agent-kit/`

---

## File Structure

**Modify:**
- `skill/SKILL.md` — add Hebrew templates, language-detection rule, minimal mode, remove Firebase-specific assumptions
- `README.md` — split into human intro (top) + Claude runbook (bottom)

**Create:**
- `docs/index.html` — Apple-style RTL landing page with embedded mega-prompt
- `LICENSE` — MIT
- `.gitignore` — standard ignores + pattern log

**Untouched:**
- `scripts/gmail.ts`, `scripts/gmail-apps-script.js`, `scripts/pattern-memory.ts` — already generic enough
- `specs/2026-04-26-hebrew-support-agent-design.md` — keep in repo (documents process)

---

## Task 1: Add language-detection rule and Hebrew templates to SKILL.md

**Files:**
- Modify: `skill/SKILL.md`

- [ ] **Step 1: Read SKILL.md to confirm current structure**

Run: `cat skill/SKILL.md | head -90`
Expected: see the existing "Draft Reply" section starting near line 75 with English templates.

- [ ] **Step 2: Insert language-detection block before the existing "Tone & style" subsection**

In `skill/SKILL.md`, find the line:
```
**Tone & style:**
```

Insert this block IMMEDIATELY ABOVE that line (so the new block comes first under "#### 2d. Draft Reply"):

```markdown
**Language detection (apply first):**
- If the incoming email body is primarily Hebrew → use the **Hebrew templates** below.
- If the incoming email body is primarily English → use the **English templates** further down.
- Do not mix languages within a single reply. Match the customer's language.
- Edge case (very short message, mixed): default to Hebrew if the sender's email domain ends in `.co.il` or `.org.il`, or if the email subject is Hebrew. Otherwise English.

```

- [ ] **Step 3: Insert Hebrew templates block immediately after the language-detection block**

Add this block right after the language-detection block, before "**Tone & style:**":

```markdown
**Hebrew templates** (use when customer wrote in Hebrew):

תבנית 1 - תשובה רגילה עם אבחון:
```
היי [שם],

תודה שפנית אלינו! בדקנו את הפנייה שלך ומצאנו ש[מה שמצאנו].

[הצעד הבא או ההסבר].

אם יש לך עוד שאלות, אנחנו כאן.

בברכה,
צוות [Your Team]
```

תבנית 2 - בקשת מידע נוסף:
```
היי [שם],

תודה שפנית אלינו. כדי שנוכל לבדוק את הפנייה לעומק, נשמח אם תוכל/י לשלוח לנו:
1. כתובת המייל שאיתה נרשמת
2. צילום מסך של מה שאת/ה רואה

ברגע שנקבל את זה נחזור אליך עם פתרון.

בברכה,
צוות [Your Team]
```

תבנית 3 - העברה לטיפול ידני (פעולות כסף):
```
היי [שם],

תודה שפנית אלינו. קיבלנו את הפנייה ונחזור אליך בהקדם לטיפול ב[הנושא].

אם יש פרטים נוספים שיעזרו, את/ה מוזמן/ת לשלוח אותם בתשובה למייל הזה.

בברכה,
צוות [Your Team]
```

**Hebrew tone notes:**
- Default voice: first-person plural ("אנחנו", "בדקנו"). To switch to first-person singular for solo founders, replace with "אני בדקתי" / "מצאתי" and sign off with first name only.
- Use `את/ה` form to stay gender-neutral, OR pick one if the customer's name signals gender clearly.
- Sign off ALWAYS with "בברכה, צוות [Your Team]" (or first name in singular mode).
- Never use exclamation marks more than once per reply.
- No em dashes — use commas, regular dashes, or semicolons.

**English templates** (use when customer wrote in English):

```

The phrase `**English templates**` introduces the existing template block — leave the existing English templates exactly as they are.

- [ ] **Step 4: Update the default sign-off in the existing English templates**

In each of the three existing English templates that say `The [Your] Team`, leave them exactly as-is. They already use the placeholder.

- [ ] **Step 5: Verify the file**

Run: `grep -n "Hebrew templates\|Language detection\|בברכה, צוות" skill/SKILL.md`
Expected: see lines for the new headers and at least 3 instances of "בברכה, צוות".

- [ ] **Step 6: Commit**

```bash
git add skill/SKILL.md  # may fail if not yet a repo — that's fine, defer to Task 9
```

If not yet in a git repo, skip the commit. Task 9 initializes git and the first commit captures all content changes together.

---

## Task 2: Add Minimal mode + remove platform-specific assumptions in SKILL.md

**Files:**
- Modify: `skill/SKILL.md`

- [ ] **Step 1: Add a "Minimal mode" callout near the top of the Workflow section**

In `skill/SKILL.md`, find the line:
```
## Workflow
```

Insert this block IMMEDIATELY BELOW it:

```markdown

### Minimal mode (default for most users)

If your project has neither a user-investigation script nor a logs CLI, skip Steps 2b and 2c entirely. The agent can still: read the email, reply using the templates, send, archive, and log to pattern memory. Pattern memory keys on email address when no user ID is available.

This is the expected mode for businesses that don't have a user database (most solo founders, hackathon participants, simple shops). Steps 2b and 2c are upgrades, not requirements.

```

- [ ] **Step 2: Soften the Step 2b heading**

Find:
```
#### 2b. Investigate the User (project-specific)
```

Replace with:
```
#### 2b. Investigate the User (optional, project-specific)
```

- [ ] **Step 3: Soften the Step 2c heading and rewrite the example**

Find the block starting:
```
#### 2c. Check Backend Logs (project-specific)
```

Replace the entire `2c` section (from that heading down to the `#### 2d. Draft Reply` line that follows it) with:

```markdown
#### 2c. Check Backend Logs (optional, project-specific)

If your project has a logs CLI, point Claude here so it can confirm whether a request actually reached your backend before replying. Examples by platform — pick the one that matches:

- Firebase: `firebase functions:log --only <function-name> -n 400`
- Vercel: `vercel logs --since 1h`
- Fly.io: `flyctl logs`
- Render: via dashboard, or `render-cli logs`
- Railway: `railway logs`
- AWS Lambda: `aws logs tail /aws/lambda/<function-name>`
- Heroku: `heroku logs --tail -n 400`

If your project has none of these (no backend, or static site), skip this step. Treat the customer's report and any attached screenshot as the source of truth.

```

- [ ] **Step 4: Verify**

Run: `grep -n "Minimal mode\|optional, project-specific" skill/SKILL.md`
Expected: at least 3 hits — one for the new section header, two for the softened Step 2b/2c headers.

- [ ] **Step 5: Verify no Firebase-only language remains**

Run: `grep -n "Minimal example for a Firebase project" skill/SKILL.md`
Expected: no hits (this hardcoded example was in README.md, not SKILL.md — confirm SKILL.md is clean).

Run: `grep -n "scripts/analysis/investigate-user.ts" skill/SKILL.md`
Expected: at most 1 hit (the example in Step 2b is allowed; just don't make it sound required).

---

## Task 3: Restructure README.md as human intro + Claude runbook

**Files:**
- Modify: `README.md` (full rewrite)

- [ ] **Step 1: Read current README**

Run: `wc -l README.md`
Expected: ~246 lines.

- [ ] **Step 2: Rewrite README.md with the new structure**

Replace the entire file contents with:

````markdown
# Support Agent Kit

A Claude Code skill + scripts that turn your Gmail support inbox into an autonomous workflow. The agent reads unread tickets, looks up the user (if you have a way to), drafts a reply in the customer's language (Hebrew or English), sends it, archives the thread, and logs each ticket so recurring issues surface as systemic flags.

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

## Quickstart

The fastest path is to give Claude Code this exact prompt — Claude reads the runbook below and walks you through everything:

> אני רוצה להתקין סוכן תמיכה במייל מהקיט https://github.com/dangogit/support-agent-kit
> תקרא את ה-README שם, תעבור איתי שלב-שלב על ההתקנה, ותעצור אותי רק כשתצטרך אותי לפתוח דפדפן או להעתיק URL.

(English: "Install the support agent from https://github.com/dangogit/support-agent-kit. Read the README runbook there, walk me through every step, and only stop when you need me to do something in the browser.")

The full guide with the polished Hebrew prompt: [dangogit.github.io/support-agent-kit](https://dangogit.github.io/support-agent-kit/).

---

## For Claude: install runbook

If you are an AI agent (Claude Code or similar) installing this kit on the user's project, follow these steps in order. Two stop markers:
- **🛑 USER ACTION** — give the user a clear, copy-pasteable instruction. Wait for them to confirm done.
- **🛑 ASK USER** — ask the user a question. Wait for their reply before continuing.

### 1. Clone the kit to a temp directory

```bash
git clone --depth 1 https://github.com/dangogit/support-agent-kit /tmp/support-agent-kit-src
```

### 2. Detect the user's project shape

Read these files from the project root if they exist:
- `package.json` — does the project use Node? what's already installed?
- `.env.local` and `.env` — where do envs live?
- `.gitignore` — what's already ignored?

If `package.json` is missing, ask the user whether the project is Node-based. If not, this kit needs Node — install Node first or skip.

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

> 1. Open https://script.google.com **while logged into the Google account that owns your support inbox** (e.g. support@yourcompany.com — NOT your personal account).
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
```

### 8. Add the pattern log to `.gitignore`

Append to `.gitignore`:

```
.claude/skills/support/pattern-log.jsonl
```

### 9. Smoke test

```bash
npx tsx scripts/support/gmail.ts list
```

Expected: a list of unread emails in the support inbox, OR `No unread emails.` If you get a 401/403, the API key in `.env.local` doesn't match the one in Apps Script — go back to step 6 and verify.

### 10. 🛑 ASK USER: company name, tone, website

Ask the user, exactly:

> Three quick questions before I'm done:
> 1. What's your company name? (it'll appear in the sign-off as "צוות [name]")
> 2. Preferred tone: friendly / formal / warm?
> 3. URL of your website? (I'll read it and add company context to the agent so it can answer accurately)

### 11. Read the website + personalize the skill

Use web fetch to read the user's website. Extract:
- What the company does (one sentence)
- Main products / services (bullet list)
- Target audience (one phrase)
- Any pricing or plan structure visible on the site

Edit `.claude/skills/support/SKILL.md`:
- Replace EVERY `[Your Team]` with the company name (use sed or replace_all)
- Insert a new `## Company context` section right under the H1, containing the extracted summary in 4-6 lines

### 12. Done — tell the user how to use it

Tell the user, verbatim:

> Setup complete. Two commands:
> - `/support` — handle the current unread inbox once
> - `/loop /support` — run every hour autonomously
>
> The agent will:
> - Reply in Hebrew if the customer wrote in Hebrew, English otherwise
> - Send + archive automatically
> - STOP and ask you for any money-related action (refunds, plan changes, billing)
>
> Try `/support` now to see it in action.

---

## Pattern memory: why it matters

The `pattern-memory.ts` CLI is the unique-and-useful bit. Every reply appends a small JSON entry — category, one-line diagnosis, backend error if any. After enough tickets, the same CLI can tell you: "this category has hit 3+ distinct users in 14 days." That's the signal to stop replying and start fixing.

```bash
# every reply ends with one of these
npx tsx scripts/support/pattern-memory.ts log '{"category":"billing-issue","diagnosis":"Renewal succeeded but UI showed Free briefly","outcome":"replied","email":"user@x.com"}'

# end of run — summary
npx tsx scripts/support/pattern-memory.ts summary 14

# end of run — flag systemic issues (exit 0 if any, exit 1 if none)
npx tsx scripts/support/pattern-memory.ts recurring 14 3
```

The log lives at `.claude/skills/support/pattern-log.jsonl`. **It's already in `.gitignore`** (step 8 of the runbook) — it contains user emails.

## Customizing for your project

### Investigation script (optional)

If you want the agent to know who the user is when answering, add `scripts/analysis/investigate-user.ts` (any path works, just match it in SKILL.md). It should take a user ID arg and print a summary to stdout — balance, plan, recent activity, anything you'd want to read before replying.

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

**`gmail.ts list` returns 401 / 403** — Apps Script API_KEY in `.env.local` doesn't match the one in your Apps Script. Re-deploy after changing the key.

**`gmail.ts reply` returns "thread not found"** — The threadId/messageId pair must come from the same email. Run `gmail.ts list` first and use the IDs it prints.

**Apps Script asks for OAuth permission on first run** — Expected. The deployment owner authorizes the script once.

**Pattern memory log empty after replies** — The agent forgot Step 3. Re-emphasize logging in SKILL.md.

**Recurring flag never fires** — Check threshold. `recurring 14 3` means "3+ distinct users in 14 days." Lower to `recurring 14 2` if your volume is low.

## Security & privacy

- The Apps Script runs as the inbox owner's Google account. Treat the deployment URL + API_KEY as secrets.
- The pattern log contains user emails. Always gitignore it (the runbook does this in step 8).
- Replies are sent immediately, no preview. The autonomy rule is what keeps you safe — money actions stop and ask.
- The agent will follow whatever tone rules you put in SKILL.md. If you don't tell it not to recommend competitors, it sometimes will. Be explicit.

## License

MIT — see [LICENSE](LICENSE).
````

- [ ] **Step 3: Verify**

Run: `grep -n "## For Claude: install runbook\|🛑 USER ACTION\|🛑 ASK USER\|dangogit.github.io" README.md`
Expected: see one runbook header, multiple stop markers, at least one Pages URL reference.

Run: `wc -l README.md`
Expected: roughly 200-260 lines (similar order of magnitude to the original).

---

## Task 4: Create LICENSE and .gitignore

**Files:**
- Create: `LICENSE`
- Create: `.gitignore`

- [ ] **Step 1: Create the MIT LICENSE**

Write `/Users/danielgoldman/Desktop/projects/ncode-hackathon/support-agent-kit/LICENSE` with these contents (replace 2026 with current year):

```
MIT License

Copyright (c) 2026 Daniel Goldman

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

- [ ] **Step 2: Create .gitignore**

Write `/Users/danielgoldman/Desktop/projects/ncode-hackathon/support-agent-kit/.gitignore` with these contents:

```
# Pattern memory (contains user emails)
**/pattern-log.jsonl
.claude/skills/support/pattern-log.jsonl

# Env
.env
.env.local
.env.*.local

# Node
node_modules/
npm-debug.log
yarn-debug.log

# OS
.DS_Store
Thumbs.db

# Editor
.vscode/
.idea/
```

- [ ] **Step 3: Verify**

Run: `ls -la LICENSE .gitignore && head -3 LICENSE && head -3 .gitignore`
Expected: both files exist and start with their expected first lines.

---

## Task 5: Build docs/index.html — skeleton, CSS, topbar, hero

**Files:**
- Create: `docs/index.html`

- [ ] **Step 1: Create docs/ directory**

Run: `mkdir -p docs`

- [ ] **Step 2: Write docs/index.html with the skeleton, full CSS, topbar, and hero**

Write `/Users/danielgoldman/Desktop/projects/ncode-hackathon/support-agent-kit/docs/index.html` with this content (this is the whole skeleton — Tasks 6-8 will append sections inside `<main>`):

```html
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>סוכן תמיכה במייל בעברית · nCode</title>
<meta name="description" content="סוכן Claude Code שעונה ללקוחות שלך בעברית - התקנה בפרומפט אחד">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Assistant:wght@400;500;600;700&family=Frank+Ruhl+Libre:wght@500;700&display=swap" rel="stylesheet">
<style>
  :root {
    --bg: #ffffff;
    --bg-soft: #fafaf9;
    --ink: #0c0a09;
    --ink-soft: #525252;
    --ink-mute: #8a8a8a;
    --line: #e7e5e4;
    --line-soft: #f5f5f4;
    --accent: #1c1917;
    --link: #1e40af;
    --code-bg: #1c1917;
    --code-ink: #fafaf9;
    --success: #15803d;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; }
  body {
    font-family: 'Assistant', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
    font-size: 17px;
    line-height: 1.75;
    background: var(--bg);
    color: var(--ink);
    direction: rtl;
    font-weight: 400;
    -webkit-font-smoothing: antialiased;
  }

  /* Topbar */
  .topbar {
    position: sticky; top: 0; z-index: 20;
    background: rgba(255,255,255,0.92);
    backdrop-filter: saturate(180%) blur(8px);
    -webkit-backdrop-filter: saturate(180%) blur(8px);
    border-bottom: 1px solid var(--line-soft);
  }
  .topbar-inner {
    max-width: 780px; margin: 0 auto;
    padding: 14px 24px;
    display: flex; align-items: center; justify-content: space-between; gap: 16px;
  }
  .topbar-title {
    font-weight: 700; font-size: 0.94em;
    letter-spacing: 0.01em; color: var(--ink);
  }
  .topbar-title span {
    color: var(--ink-mute); font-weight: 500; margin-inline-start: 10px;
  }
  .topbar-link {
    font-size: 0.86em; font-weight: 600;
    color: var(--ink-soft); text-decoration: none;
    padding: 6px 12px; border: 1px solid var(--line); border-radius: 6px;
    transition: all 0.15s ease;
  }
  .topbar-link:hover { background: var(--ink); color: #fff; border-color: var(--ink); }

  /* Main */
  main {
    max-width: 780px; margin: 0 auto;
    padding: 56px 24px 120px;
  }

  /* Document head */
  .doc-head {
    border-bottom: 1px solid var(--line);
    padding-bottom: 28px;
    margin-bottom: 48px;
  }
  .doc-eyebrow {
    font-size: 0.78em; letter-spacing: 0.12em;
    text-transform: uppercase; color: var(--ink-mute);
    font-weight: 600; margin-bottom: 12px;
  }
  h1 {
    font-family: 'Frank Ruhl Libre', serif;
    font-size: 2.4em; font-weight: 700;
    line-height: 1.2; letter-spacing: -0.01em;
    color: var(--ink); margin-bottom: 16px;
  }
  .doc-lead {
    font-size: 1.1em; color: var(--ink-soft);
    line-height: 1.7; max-width: 640px;
  }
  .doc-lead strong { color: var(--ink); font-weight: 600; }

  /* TOC */
  .toc {
    background: var(--bg-soft); border: 1px solid var(--line);
    border-radius: 8px; padding: 22px 26px;
    margin: 36px 0 56px;
  }
  .toc-title {
    font-size: 0.78em; letter-spacing: 0.1em;
    text-transform: uppercase; font-weight: 600;
    color: var(--ink-mute); margin-bottom: 14px;
  }
  .toc ol {
    list-style: none; counter-reset: toc; padding: 0;
  }
  .toc ol li {
    counter-increment: toc;
    margin-bottom: 8px; line-height: 1.6;
  }
  .toc ol li::before {
    content: counter(toc, decimal-leading-zero);
    color: var(--ink-mute); font-variant-numeric: tabular-nums;
    margin-inline-end: 14px; font-weight: 600; font-size: 0.85em;
  }
  .toc a { color: var(--ink); text-decoration: none; font-weight: 500; }
  .toc a:hover { text-decoration: underline; }

  /* Section heading */
  section { margin-bottom: 64px; }
  h2 {
    font-family: 'Frank Ruhl Libre', serif;
    font-size: 1.7em; font-weight: 700;
    color: var(--ink);
    margin-bottom: 16px; padding-bottom: 10px;
    border-bottom: 1px solid var(--line);
    line-height: 1.3;
  }
  section > p {
    color: var(--ink-soft); margin-bottom: 18px;
    line-height: 1.8;
  }
  section > p strong { color: var(--ink); font-weight: 600; }

  /* Step */
  .step {
    padding: 24px 0;
    border-top: 1px solid var(--line-soft);
    display: grid; grid-template-columns: 56px 1fr; gap: 18px;
  }
  .step:first-of-type { border-top: 0; padding-top: 8px; }
  .step-num {
    font-family: 'Frank Ruhl Libre', serif;
    font-size: 1.15em; color: var(--ink-mute);
    padding-top: 2px; font-weight: 500;
  }
  .step-content h3 {
    font-size: 1.1em; font-weight: 700; color: var(--ink);
    margin-bottom: 8px; line-height: 1.4;
  }
  .step-content p {
    color: var(--ink-soft); margin-bottom: 10px; line-height: 1.75;
  }
  .step-content p:last-child { margin-bottom: 0; }
  .step-content code {
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    background: var(--line-soft);
    padding: 1px 6px; border-radius: 4px;
    font-size: 0.9em; color: var(--ink);
    direction: ltr; display: inline-block;
  }

  /* Note */
  .note {
    background: var(--bg-soft);
    border-inline-start: 3px solid var(--ink);
    padding: 14px 18px; margin: 18px 0;
    font-size: 0.95em; color: var(--ink-soft);
    line-height: 1.7; border-radius: 2px;
  }
  .note strong { color: var(--ink); font-weight: 600; }

  /* Prompt card */
  .prompt {
    margin: 24px 0;
    border-radius: 10px; overflow: hidden;
    border: 1px solid var(--line);
    box-shadow: 0 1px 3px rgba(0,0,0,0.04);
  }
  .prompt-head {
    display: flex; justify-content: space-between; align-items: center;
    padding: 12px 18px;
    background: var(--bg-soft);
    border-bottom: 1px solid var(--line);
  }
  .prompt-head-label {
    font-size: 0.76em; letter-spacing: 0.12em;
    text-transform: uppercase; color: var(--ink-mute);
    font-weight: 700;
  }
  .copy-btn {
    background: transparent;
    border: 1px solid var(--line);
    padding: 5px 14px; border-radius: 6px;
    font-family: inherit; font-size: 0.84em; font-weight: 600;
    color: var(--ink-soft); cursor: pointer;
    transition: all 0.15s ease;
  }
  .copy-btn:hover {
    background: var(--ink); color: #fff; border-color: var(--ink);
  }
  .copy-btn.copied {
    background: var(--success); color: #fff; border-color: var(--success);
  }
  .prompt-body {
    background: var(--code-bg); color: var(--code-ink);
    padding: 22px 24px;
    font-family: inherit; font-size: 0.96em;
    line-height: 1.8; white-space: pre-wrap;
    direction: rtl; text-align: right;
  }
  .prompt-body.is-cmd {
    direction: ltr; text-align: left;
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    font-size: 0.94em; padding: 16px 20px;
  }

  /* Example exchange */
  .exchange {
    background: var(--bg-soft);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 20px 24px;
    margin: 18px 0;
  }
  .exchange-from {
    font-size: 0.78em; letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--ink-mute); font-weight: 700;
    margin-bottom: 6px;
  }
  .exchange-msg {
    color: var(--ink); line-height: 1.7;
    white-space: pre-wrap;
  }
  .exchange-divider {
    height: 1px; background: var(--line);
    margin: 14px 0;
  }
  .exchange-msg.reply {
    color: var(--ink-soft);
  }

  /* Trouble */
  .trouble-item {
    padding: 16px 0;
    border-top: 1px solid var(--line-soft);
  }
  .trouble-item:first-child { border-top: 0; }
  .trouble-item-title {
    font-weight: 700; color: var(--ink);
    margin-bottom: 6px; font-size: 1.02em;
  }
  .trouble-item-title code {
    font-family: ui-monospace, 'SF Mono', Menlo, monospace;
    background: var(--line-soft);
    padding: 1px 6px; border-radius: 4px;
    font-size: 0.9em; color: var(--ink);
    direction: ltr; display: inline-block;
    font-weight: 500;
  }
  .trouble-item-fix {
    color: var(--ink-soft); line-height: 1.7;
  }

  /* Footer */
  footer {
    max-width: 780px; margin: 0 auto;
    padding: 40px 24px 60px;
    border-top: 1px solid var(--line-soft);
    color: var(--ink-mute);
    font-size: 0.86em;
    text-align: center;
  }
  footer a { color: var(--ink-soft); }
</style>
</head>
<body>

<header class="topbar">
  <div class="topbar-inner">
    <div class="topbar-title">סוכן תמיכה במייל <span>· nCode</span></div>
    <a class="topbar-link" href="https://github.com/dangogit/support-agent-kit" target="_blank" rel="noopener">GitHub</a>
  </div>
</header>

<main>

  <div class="doc-head">
    <div class="doc-eyebrow">HACKATHON · 30.4</div>
    <h1>סוכן תמיכה במייל בעברית</h1>
    <p class="doc-lead">
      תעתיק <strong>פרומפט אחד</strong> ל-Claude Code. הוא יוריד את הקיט, יחבר את ה-Gmail שלך, יבקש ממך כמה פרטים על העסק, וייצא לדרך. בסוף תקבל סוכן שעונה ללקוחות שלך בעברית, מארכב, ומסמן בעיות חוזרות. 24/7 או לפי דרישה.
    </p>
  </div>

  <nav class="toc">
    <div class="toc-title">תוכן עניינים</div>
    <ol>
      <li><a href="#install">הפרומפט - התקנה בפעם אחת</a></li>
      <li><a href="#manual">5 דברים שקלוד יבקש ממך</a></li>
      <li><a href="#daily">שימוש יומי</a></li>
      <li><a href="#examples">דוגמאות לתשובות בעברית</a></li>
      <li><a href="#trouble">כשמשהו לא עובד</a></li>
    </ol>
  </nav>

  <!-- SECTIONS APPENDED BY TASKS 6-8 -->

</main>

<footer>
  פרויקט קוד פתוח · <a href="https://github.com/dangogit/support-agent-kit">github.com/dangogit/support-agent-kit</a>
</footer>

<script>
  // Copy buttons
  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const targetSel = btn.getAttribute('data-target');
      const target = document.querySelector(targetSel);
      if (!target) return;
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        const originalText = btn.textContent;
        btn.textContent = 'הועתק ✓';
        btn.classList.add('copied');
        setTimeout(() => {
          btn.textContent = originalText;
          btn.classList.remove('copied');
        }, 1800);
      } catch (e) {
        btn.textContent = 'נכשל';
        setTimeout(() => { btn.textContent = 'העתק'; }, 1500);
      }
    });
  });
</script>

</body>
</html>
```

- [ ] **Step 3: Verify**

Run: `ls -la docs/index.html && wc -l docs/index.html`
Expected: file exists, ~280-320 lines.

Open the file in a browser:
```bash
open docs/index.html
```
Verify: page renders RTL, the topbar sticks at the top, the hero shows the Hebrew title in serif font, the TOC has 5 numbered items.

---

## Task 6: Add the install prompt section to docs/index.html

**Files:**
- Modify: `docs/index.html`

- [ ] **Step 1: Insert the install section**

In `docs/index.html`, find the comment line:
```html
  <!-- SECTIONS APPENDED BY TASKS 6-8 -->
```

Replace that comment with the following block (the comment will be re-added at the bottom for the next task):

```html
  <section id="install">
    <h2>הפרומפט - התקנה בפעם אחת</h2>
    <p>
      תעתיק את הבלוק הזה במלואו, ותדביק אותו ב-Claude Code שפתוח לך בפרויקט שלך. קלוד יקרא, יוריד את הקיט מ-GitHub, ויעבור איתך שלב-שלב על כל ההתקנה.
    </p>

    <div class="prompt">
      <div class="prompt-head">
        <div class="prompt-head-label">הפרומפט להעתקה</div>
        <button class="copy-btn" data-target="#install-prompt">העתק</button>
      </div>
      <div class="prompt-body" id="install-prompt">אני רוצה להתקין סוכן תמיכה במייל מהקיט הזה:
https://github.com/dangogit/support-agent-kit

תקרא את ה-README שם ועקוב אחרי "For Claude: install runbook" שלב-שלב.

תעשה לבד את כל זה:
- תוריד את הקיט ל-/tmp
- תעתיק את הקבצים ל-.claude/skills/support ול-scripts/support
- תוודא שיש tsx ו-dotenv (תתקין אם חסרים)
- תייצר API key ותרשום אותו אצלך
- תכתוב ל-.env.local את ה-URL וה-KEY
- תוסיף את pattern-log.jsonl ל-.gitignore

תעצור אותי רק כשתצטרך:
- כניסה לחשבון Google של תיבת התמיכה
- יצירת פרויקט ב-script.google.com
- לחיצה על Deploy → Web app
- העתקת ה-URL בחזרה אליך
- אישור הרשאות Gmail בפעם הראשונה

לפני שתסיים, תשאל אותי:
- שם העסק (לחתימה "צוות [שם]")
- טון: חם / חברי / רשמי
- URL של האתר שלי - תקרא ותלמד מה אנחנו עושים כדי לכתוב הקשר לסוכן

בסוף, תריץ smoke test ותגיד לי את שתי הפקודות לשימוש יומי.</div>
    </div>

    <div class="note">
      <strong>למה הפרומפט ארוך?</strong> כי הוא מתוכנן ככה ש-Claude לא יחמיץ דבר. הוא לא מנחש, הוא יודע מה לעשות לבד ומה לבקש ממך. את היכולת הזו אנחנו מקבלים מ-runbook מסודר שכתוב בתוך ה-README של הקיט.
    </div>
  </section>

  <!-- SECTIONS APPENDED BY TASKS 7-8 -->
```

- [ ] **Step 2: Verify**

Run: `grep -c "id=\"install-prompt\"" docs/index.html`
Expected: `1`

Refresh the file in the browser. Verify:
- The Install section appears
- The dark prompt block renders RTL
- Clicking "העתק" copies the prompt and shows "הועתק ✓" briefly
- Pasting into a text editor shows the full prompt with line breaks intact

---

## Task 7: Add "5 things Claude will ask" + Daily use sections

**Files:**
- Modify: `docs/index.html`

- [ ] **Step 1: Insert the two sections**

Find the comment:
```html
  <!-- SECTIONS APPENDED BY TASKS 7-8 -->
```

Replace with:

```html
  <section id="manual">
    <h2>5 דברים שקלוד יבקש ממך</h2>
    <p>
      זה לא רשימת שלבים שאתה צריך לעקוב אחריה. <strong>קלוד מוביל</strong> - אתה רק עונה כשהוא שואל. הרשימה כאן רק כדי שלא תופתע מהדברים שאתה לא יכול להאציל לקלוד (פתיחת דפדפן, login, paste).
    </p>

    <div class="step">
      <div class="step-num">01</div>
      <div class="step-content">
        <h3>להתחבר לחשבון Google של תיבת התמיכה</h3>
        <p>חשוב: זה החשבון שמקבל את המיילים של הלקוחות (לדוגמה <code>support@yourbiz.com</code>) - לא החשבון הפרטי שלך.</p>
      </div>
    </div>

    <div class="step">
      <div class="step-num">02</div>
      <div class="step-content">
        <h3>לפתוח <code>script.google.com</code> ולפתוח פרויקט חדש</h3>
        <p>פרויקט חדש בשם "Support Agent Bridge". קלוד יגיד לך את השם המדויק.</p>
      </div>
    </div>

    <div class="step">
      <div class="step-num">03</div>
      <div class="step-content">
        <h3>להדביק קוד שקלוד ישלח לך</h3>
        <p>קלוד ידביק לך גוש קוד גדול - תעתיק ותדביק אותו לתוך <code>Code.gs</code> שב-Apps Script. בנוסף תצטרך להחליף שורת API_KEY במפתח שקלוד הכין לך.</p>
      </div>
    </div>

    <div class="step">
      <div class="step-num">04</div>
      <div class="step-content">
        <h3>ללחוץ Deploy ולהעתיק URL בחזרה</h3>
        <p>בתפריט Apps Script: <code>Deploy → New deployment → Web app</code>. בחר "Execute as: Me", "Who has access: Anyone". אחרי לחיצה על Deploy, תקבל URL ארוך - תעתיק אותו ותדביק לקלוד.</p>
      </div>
    </div>

    <div class="step">
      <div class="step-num">05</div>
      <div class="step-content">
        <h3>לאשר הרשאות Gmail (פעם אחת)</h3>
        <p>בפעם הראשונה ש-Apps Script רץ, Google תבקש ממך לאשר שהקוד יוכל לקרוא ולשלוח מיילים. אישור זה רק לחשבון שלך, לא לאף אחד אחר.</p>
      </div>
    </div>

    <div class="note">
      <strong>זמן כולל:</strong> ~10 דקות מהפרומפט הראשון עד לסוכן עובד. רוב הזמן זה הצעדים בדפדפן (1-5). את כל השאר קלוד עושה אצלך.
    </div>
  </section>

  <section id="daily">
    <h2>שימוש יומי</h2>
    <p>אחרי שההתקנה הסתיימה, יש לך שתי פקודות. שתיהן רצות מתוך Claude Code שפתוח אצלך בפרויקט.</p>

    <h3 style="font-size:1.05em;font-weight:700;color:var(--ink);margin:24px 0 8px">הרצה חד-פעמית</h3>
    <div class="prompt">
      <div class="prompt-head">
        <div class="prompt-head-label">פקודה</div>
        <button class="copy-btn" data-target="#cmd-once">העתק</button>
      </div>
      <div class="prompt-body is-cmd" id="cmd-once">/support</div>
    </div>
    <p>קלוד יעבור על כל המיילים הלא-נקראים, יענה לכל אחד, יארכב, ויסכם לך מה עשה. נעצר רק כשמדובר בפעולת כסף (החזר, שינוי תוכנית, קרדיטים).</p>

    <h3 style="font-size:1.05em;font-weight:700;color:var(--ink);margin:24px 0 8px">הרצה אוטומטית כל שעה</h3>
    <div class="prompt">
      <div class="prompt-head">
        <div class="prompt-head-label">פקודה</div>
        <button class="copy-btn" data-target="#cmd-loop">העתק</button>
      </div>
      <div class="prompt-body is-cmd" id="cmd-loop">/loop /support</div>
    </div>
    <p>אותו דבר, רק שזה רץ ברקע כל שעה כל עוד Claude Code פתוח. אתה לא צריך להיות מול המסך. עבור הרצה שיוצרת על סגירת חלון, השתמש ב-<code>/schedule</code> במקום (זמין ב-Claude Code).</p>
  </section>

  <!-- SECTIONS APPENDED BY TASK 8 -->
```

- [ ] **Step 2: Verify**

Run: `grep -c "step-num\|cmd-once\|cmd-loop" docs/index.html`
Expected: at least 7 hits (5 step-nums + 2 cmd ids).

Refresh in browser. Verify:
- "5 דברים שקלוד יבקש ממך" section renders with numbered steps 01-05
- Daily use section shows two compact prompt blocks (LTR for the commands)
- Copy buttons on the command blocks work

---

## Task 8: Add reply examples + troubleshooting sections

**Files:**
- Modify: `docs/index.html`

- [ ] **Step 1: Insert the two sections**

Find the comment:
```html
  <!-- SECTIONS APPENDED BY TASK 8 -->
```

Replace with:

```html
  <section id="examples">
    <h2>דוגמאות לתשובות בעברית</h2>
    <p>זה מה שהלקוח שלך יקבל. הסוכן מחקה את הטון שתגדיר בהתקנה ומוסיף את שם החברה שלך לחתימה.</p>

    <div class="exchange">
      <div class="exchange-from">לקוח</div>
      <div class="exchange-msg">היי, אני מנסה להתחבר לחשבון שלי כבר חצי שעה ולא מצליח. אני מקבל הודעה "סיסמה שגויה" אבל אני בטוחה בסיסמה. תוכלו לעזור?</div>
      <div class="exchange-divider"></div>
      <div class="exchange-from">סוכן</div>
      <div class="exchange-msg reply">היי שירה,

תודה שפנית אלינו! בדקנו את החשבון שלך ומצאנו שהיו 3 ניסיונות התחברות נכשלים בשעה האחרונה - המערכת חסמה את הכניסה זמנית כדי להגן עליך.

החסימה תוסר אוטומטית בעוד 15 דקות. אם תרצי לאפס סיסמה כבר עכשיו, את יכולה ללחוץ על "שכחתי סיסמה" במסך ההתחברות ותקבלי קישור למייל.

אם זה לא יעבוד, תכתבי לנו והנחזיר לך כניסה ידנית.

בברכה,
צוות [שם החברה]</div>
    </div>

    <div class="exchange">
      <div class="exchange-from">לקוח</div>
      <div class="exchange-msg">חויבתי פעמיים החודש, אני רוצה החזר. תעבירו לי בבקשה.</div>
      <div class="exchange-divider"></div>
      <div class="exchange-from">סוכן (העברה לטיפול ידני - פעולת כסף)</div>
      <div class="exchange-msg reply">היי דניאל,

תודה שפנית אלינו. קיבלנו את הפנייה שלך לגבי החיוב הכפול ונחזור אליך בהקדם לטיפול בהחזר.

אם יש לך מספר עסקה או צילום מסך של החיובים, את/ה מוזמן/ת לשלוח אותם בתשובה למייל הזה - זה יעזור לנו לזהות מהר יותר.

בברכה,
צוות [שם החברה]</div>
      <div class="exchange-divider"></div>
      <div class="exchange-from">בעל העסק רואה</div>
      <div class="exchange-msg" style="color:var(--ink-mute);font-size:0.95em">⚠ פעולת כסף - הסוכן ענה תשובה בטוחה ועצר. אתה מטפל ידנית בהחזר.</div>
    </div>

    <div class="exchange">
      <div class="exchange-from">לקוח</div>
      <div class="exchange-msg">אני לא מצליחה למצוא איפה משנים את שם הקובץ אחרי שהעלאתי אותו. תוכלו להראות לי?</div>
      <div class="exchange-divider"></div>
      <div class="exchange-from">סוכן</div>
      <div class="exchange-msg reply">היי תמר,

תודה ששאלת! לחיצה על שם הקובץ ברשימה פותחת תפריט עריכה - שם תוכלי לשנות את השם, לעדכן תגיות, או למחוק.

אם את לא רואה את התפריט, ייתכן שהקובץ עוד בעיבוד (יש מחוון קטן ליד השם). תני לזה רגע ונסי שוב.

בברכה,
צוות [שם החברה]</div>
    </div>
  </section>

  <section id="trouble">
    <h2>כשמשהו לא עובד</h2>
    <p>
      הכלל: <strong>תגיד לקלוד את השגיאה ותן לו לתקן.</strong> הוא מכיר את כל הסוכן, ה-Apps Script, וה-CLI. רוב הבעיות הוא פותר תוך 30 שניות. הנה כמה שגיאות נפוצות ומה לעשות:
    </p>

    <div class="trouble-item">
      <div class="trouble-item-title"><code>gmail.ts list</code> מחזיר 401 או 403</div>
      <div class="trouble-item-fix">ה-API_KEY ב-<code>.env.local</code> לא מתאים לזה ש-Apps Script מצפה לו. תגיד לקלוד "ה-API key לא מסתנכרן, תייצר חדש ותעדכן בשני המקומות". הוא יעשה Re-deploy אם צריך.</div>
    </div>

    <div class="trouble-item">
      <div class="trouble-item-title">תשובה ב-Gmail מחזירה "thread not found"</div>
      <div class="trouble-item-fix">ה-threadId וה-messageId חייבים לבוא מאותו מייל. תגיד לקלוד "תרץ list קודם ותשתמש ב-IDs שהוא מדפיס". זה תמיד פותר את זה.</div>
    </div>

    <div class="trouble-item">
      <div class="trouble-item-title">Apps Script מבקש הרשאות OAuth ולא ידוע מה ללחוץ</div>
      <div class="trouble-item-fix">בפעם הראשונה גוגל יציג אזהרה "Google hasn't verified this app". זה צפוי - הסקריפט שלך שלא פורסם רשמית. תלחץ <strong>Advanced → Go to Support Agent Bridge (unsafe)</strong>, ואז <strong>Allow</strong>. הסקריפט שלך, רק אתה מאשר לעצמך.</div>
    </div>

    <div class="trouble-item">
      <div class="trouble-item-title">פעם הסוכן עונה באנגלית למיילים בעברית</div>
      <div class="trouble-item-fix">בדוק שהמייל שהגיע היה בעברית באמת (לפעמים יש כותרות אנגלית מ-CRM). תגיד לקלוד "תוודא שכלל זיהוי השפה ב-SKILL.md פעיל ושעדיפות לעברית כשהדומיין הוא <code>.co.il</code>".</div>
    </div>

    <div class="trouble-item">
      <div class="trouble-item-title">הסוכן עונה תשובה לא מדויקת לגבי המוצר</div>
      <div class="trouble-item-fix">חסר לו הקשר על העסק שלך. תגיד לקלוד: "תקרא את האתר שלי שוב <em>(URL)</em> ותעדכן את ה-Company context ב-SKILL.md עם פרטים יותר ספציפיים על המוצרים והמחירים". זה משפר תשובות דרמטית.</div>
    </div>
  </section>
```

- [ ] **Step 2: Verify**

Run: `grep -c "exchange-from\|trouble-item-title" docs/index.html`
Expected: at least 14 hits (9 exchange-from + 5 trouble-item-title).

Refresh in browser. Verify:
- 3 example exchanges render with customer/agent labels
- The middle exchange (refund) shows the orange/muted "פעולת כסף" footnote
- Troubleshooting section has 5 items
- All Hebrew renders correctly RTL with no broken characters

- [ ] **Step 3: Final HTML check — copy buttons, scroll, links**

Open the file in a browser. Manually verify:
- Click each copy button → all show "הועתק ✓" → paste into a text editor confirms correct content
- Click each TOC link → page scrolls smoothly to the right section
- "GitHub" link in topbar opens https://github.com/dangogit/support-agent-kit (will 404 until Task 10 — that's expected)

---

## Task 9: Initialize git and create initial commit

**Files:**
- Create: `.git/` (via `git init`)

- [ ] **Step 1: Confirm we're at the right directory**

Run: `pwd && ls -la | head -15`
Expected: `pwd` shows `/Users/danielgoldman/Desktop/projects/ncode-hackathon/support-agent-kit`. Listing shows `README.md`, `LICENSE`, `.gitignore`, `docs/`, `scripts/`, `skill/`, `specs/`, `plans/`.

- [ ] **Step 2: Initialize git**

```bash
git init -b main
```

Expected: "Initialized empty Git repository in .../support-agent-kit/.git/"

- [ ] **Step 3: Confirm gitignore is doing its job**

```bash
git status
```

Expected: shows the project files but NOT any `.env*`, `node_modules/`, `pattern-log.jsonl`, or `.DS_Store`.

If anything sensitive shows up, fix `.gitignore` before continuing.

- [ ] **Step 4: Stage and commit**

```bash
git add README.md LICENSE .gitignore docs/ skill/ scripts/ specs/ plans/
git status
```

Expected: all files staged. Then:

```bash
git commit -m "$(cat <<'EOF'
feat: Hebrew support agent kit

Generalize the support agent for non-engineer business owners. Adds
Hebrew templates with auto-detection (replies match the customer's
language), a "minimal mode" that drops the user-investigation and
backend-logs requirements, and a Claude-followable runbook in the
README that lets a one-paste prompt drive the entire install.

Adds a GitHub Pages landing page (docs/index.html) in Apple-style RTL
that hosts the install prompt for hackathon participants.

Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
EOF
)"
```

Expected: commit succeeds.

- [ ] **Step 5: Verify**

```bash
git log --oneline
git ls-files | head -20
```

Expected: one commit on `main`, file listing shows all the kit files.

---

## Task 10: Create GitHub repo and push

**Files:**
- Remote: `github.com/dangogit/support-agent-kit`

- [ ] **Step 1: Verify gh authentication**

```bash
gh auth status
```

Expected: shows logged in as `dangogit`. If not, run `gh auth login` first.

- [ ] **Step 2: Create the public repo and push**

```bash
gh repo create dangogit/support-agent-kit \
  --public \
  --description "Hebrew customer support agent kit for Claude Code. One-prompt install for Gmail-based businesses." \
  --source=. \
  --push
```

Expected: prints `https://github.com/dangogit/support-agent-kit` and pushes `main`.

- [ ] **Step 3: Verify the repo exists and shows the README**

```bash
gh repo view dangogit/support-agent-kit --json name,visibility,defaultBranchRef
```

Expected: `{"name":"support-agent-kit","visibility":"PUBLIC","defaultBranchRef":{"name":"main"}}`

Open in browser:
```bash
open https://github.com/dangogit/support-agent-kit
```

Expected: README renders, shows "For the friendly install guide..." link near the top.

---

## Task 11: Enable GitHub Pages from /docs

**Files:**
- (GitHub config — no local files)

- [ ] **Step 1: Enable Pages via gh API**

```bash
gh api -X POST /repos/dangogit/support-agent-kit/pages \
  -f 'source[branch]=main' \
  -f 'source[path]=/docs'
```

Expected: returns JSON with the Pages config. If it errors with "Pages already enabled", that's fine — proceed to step 2.

- [ ] **Step 2: Wait for deployment and verify**

Wait ~60 seconds for GitHub to build the page, then:

```bash
curl -sI https://dangogit.github.io/support-agent-kit/ | head -3
```

Expected: `HTTP/2 200`. If you get `HTTP/2 404`, wait another 60 seconds and retry — Pages can take 2-3 minutes on the first deploy.

- [ ] **Step 3: Open in browser and verify**

```bash
open https://dangogit.github.io/support-agent-kit/
```

Verify:
- Page renders identically to the local file
- Hebrew RTL is correct
- Copy button on the install prompt works
- TOC navigation works
- "GitHub" link in topbar goes to https://github.com/dangogit/support-agent-kit

---

## Task 12: End-to-end smoke test in a fresh project

**Files:**
- (Test project — disposable)

- [ ] **Step 1: Create a clean test project**

```bash
mkdir -p /tmp/support-agent-smoketest
cd /tmp/support-agent-smoketest
npm init -y
echo "{}" > .env.local
git init -b main
```

- [ ] **Step 2: Manually exercise the runbook (steps 1-9)**

Run each command from the runbook (steps 1-5, 7-9 — skip step 6 Apps Script since that's a manual browser action):

```bash
# Step 1
git clone --depth 1 https://github.com/dangogit/support-agent-kit /tmp/support-agent-kit-src

# Step 3
mkdir -p .claude/skills/support scripts/support
cp /tmp/support-agent-kit-src/skill/SKILL.md .claude/skills/support/SKILL.md
cp /tmp/support-agent-kit-src/scripts/gmail.ts scripts/support/gmail.ts
cp /tmp/support-agent-kit-src/scripts/gmail-apps-script.js scripts/support/gmail-apps-script.js
cp /tmp/support-agent-kit-src/scripts/pattern-memory.ts scripts/support/pattern-memory.ts

# Step 4
npm install --save-dev tsx dotenv

# Step 5
openssl rand -hex 32

# Step 8
echo ".claude/skills/support/pattern-log.jsonl" >> .gitignore
```

Expected: all commands succeed. The kit files are in place. `tsx` and `dotenv` install.

- [ ] **Step 3: Verify pattern-memory works without env**

```bash
npx tsx scripts/support/pattern-memory.ts summary 14
```

Expected: `No pattern entries in the last 14 days.` (Confirms tsx + dotenv work and the script runs.)

- [ ] **Step 4: Verify gmail.ts requires env (negative test)**

```bash
npx tsx scripts/support/gmail.ts list 2>&1 | head -5
```

Expected: an error mentioning missing `GMAIL_APPS_SCRIPT_URL`. This proves the smoke test correctly fails before Apps Script setup, which is the documented behavior.

- [ ] **Step 5: Cleanup**

```bash
rm -rf /tmp/support-agent-smoketest /tmp/support-agent-kit-src
```

- [ ] **Step 6: Final summary**

Confirm to user, in chat:
- ✓ Repo live at https://github.com/dangogit/support-agent-kit
- ✓ Pages live at https://dangogit.github.io/support-agent-kit/
- ✓ Runbook tested end-to-end (everything except the Apps Script browser step)
- ✓ Kit ready to share with hackathon participants

---

## Self-Review Notes

**Spec coverage check:**
- Hebrew templates + language detection — Task 1 ✓
- Minimal mode + remove platform-specific assumptions — Task 2 ✓
- README split into human + Claude runbook — Task 3 ✓
- LICENSE + .gitignore — Task 4 ✓
- HTML sections (Hero, Prompt, 5-things, Daily, Examples, Troubleshooting) — Tasks 5-8 ✓
- GitHub repo public — Task 10 ✓
- GitHub Pages from /docs — Task 11 ✓
- Smoke test — Task 12 ✓

**No spec gaps.**

**Type/name consistency:** Throughout the plan, the kit is referred to as `support-agent-kit`, the repo as `dangogit/support-agent-kit`, the Pages URL as `dangogit.github.io/support-agent-kit/`, the placeholder `[Your Team]` is consistent across SKILL.md and templates. The mega-prompt in Task 6 matches the runbook in Task 3 step-for-step.
