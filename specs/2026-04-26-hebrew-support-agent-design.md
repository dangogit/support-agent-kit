# Hebrew Support Agent Kit — Design Spec

**Date:** 2026-04-26
**Audience:** nCode hackathon participants (12+ Israeli business owners, mostly non-technical "vibe coders" using Claude Code)
**Goal:** Generalize the existing `support-agent-kit` so it (a) works for any SaaS/business stack, (b) replies to customers in Hebrew by default, and (c) installs from a one-paste prompt that hands the rest to Claude Code.

---

## Problem

The current kit assumes:
- A specific project structure (`scripts/support/`, `scripts/analysis/investigate-user.ts`)
- Firebase/Vercel for backend logs
- English replies to customers
- That the user reads the full README and follows 5 manual setup steps

Hackathon participants don't fit any of those. They have varying stacks (Next.js + Supabase, WordPress, no backend at all), they answer in Hebrew, and they want to ship fast. They are comfortable with Claude Code but not with running `npx tsx` and editing config files manually.

## Goal

A version of the kit where:
1. The audience is **business owners**, not engineers.
2. The agent answers in **Hebrew** by default (with auto-detection so English customers still get English).
3. Installation is **one prompt**. Claude Code does the rest, stopping only for things only the user can do (browser login, paste from Google).
4. The kit is **distributed via GitHub** (clone-on-demand) with a **GitHub Pages landing page** as the public entry point.
5. The kit stays **stack-agnostic** — no investigation script required, no specific log platform required. Both are optional.

## Audience

Hackathon participants are vibe coders. From the participant CSV:
- ~80% want some flavor of customer-touchpoint automation (DMs, WhatsApp, email)
- All Hebrew-speaking, all serving Hebrew-speaking customers
- Mixed stacks; many don't have a "user DB" in the traditional sense
- Comfortable copy-pasting prompts into Claude Code, not comfortable editing TypeScript

The kit must serve them without forcing them to understand the underlying tooling.

---

## Architecture

### Repo structure

```
github.com/dangogit/support-agent-kit            (PUBLIC repo)
├── README.md              ← Claude-friendly runbook + human-readable intro
├── docs/
│   └── index.html         ← GitHub Pages landing page (THE prompt source)
├── skill/
│   └── SKILL.md           ← English instructions + Hebrew templates
├── scripts/
│   ├── gmail.ts
│   ├── gmail-apps-script.js
│   └── pattern-memory.ts
└── specs/
    └── 2026-04-26-hebrew-support-agent-design.md  ← this file
```

### Two front doors

- `github.com/dangogit/support-agent-kit` — README-first, for engineers who want to understand
- `dangogit.github.io/support-agent-kit/` — pretty Apple-style RTL HTML, for hackathon participants who just want to install

### Distribution model

Claude clones (or shallow-fetches) the kit from GitHub during installation. The user never has the kit on their disk before running the prompt. This means:
- Updates propagate automatically — the next clone gets the latest.
- One source of truth — no risk of drift between a local copy and the public version.
- Setup is trivial — `git clone https://github.com/dangogit/support-agent-kit /tmp/...`.

---

## Components

### 1. SKILL.md (English with Hebrew templates)

Stays English so the agent reasons better. Adds:

**Language-detection rule** at the top of "Draft Reply":
> Reply in the same language the customer wrote in. If the incoming email is in Hebrew, use the Hebrew templates below. If in English, use the English templates. Never mix.

**Hebrew templates** (3 templates):
- ack/diagnosis: friendly opener, what we found, next step
- ask-for-info: when we need more details from the customer
- escalation: gentle "we'll get back to you" for money actions

Default tone: **first-person plural ("אנחנו")**, sign-off **"בברכה, צוות [שם החברה]"**. Note in the SKILL describing how to switch to first-person singular ("אני") for solo founders.

**"Minimal mode"** — explicit subsection saying:
> If your project has no investigation script and no backend logs, skip steps 2b and 2c entirely. The agent can still reply, archive, and log to pattern memory using only the email content.

This is the path 80% of participants will take. It must be a first-class supported flow, not a footnote.

**Removed assumptions:**
- Firebase/Vercel-specific log examples (replaced with: "if your platform has a logs CLI, point Claude here")
- Hard requirement on `scripts/analysis/investigate-user.ts` (now explicitly optional)

### 2. README.md (Claude-friendly runbook + human intro)

Two-mode README:

**Top half — for humans:**
- One-paragraph "what this is"
- Link to the GitHub Pages guide ("for the friendly version, click here")
- Link to SKILL.md
- License/contributing

**Bottom half — for Claude (the runbook):**
- Numbered steps an agent can follow end-to-end
- Each step explicit about what Claude does vs. what it asks the user
- Stop points clearly marked: "🛑 ASK USER:" (for prompts the user must answer) and "🛑 USER ACTION:" (for browser actions)
- Smoke test command at the end with expected output

The runbook is the heart of the install experience. Without a clear runbook, the mega-prompt can't deliver the "Claude does everything" promise.

### 3. The mega-prompt (lives in `docs/index.html`)

One prompt block, copy-button. The prompt:

1. Tells Claude where the kit lives (`https://github.com/dangogit/support-agent-kit`).
2. Tells Claude to read the README runbook.
3. Lists what Claude does autonomously (clone, copy, install deps, generate API key, write `.env.local`, gitignore the pattern log).
4. Lists what Claude pauses for (Google login, Apps Script create, Deploy → Web app, copy URL back, OAuth approval).
5. Lists what Claude asks the user before finishing (company name, tone, website URL for context).
6. Ends with smoke test + tells user the two daily-use commands (`/support`, `/loop /support`).

The prompt is in **Hebrew** (because the user is Hebrew-speaking) but the instructions inside it tell Claude what to do in English/code. Claude reads Hebrew prompts fine.

### 4. The HTML guide (`docs/index.html`)

Apple-style RTL, matching `ncode-hackathon-setup.html`'s DNA exactly: same color tokens, same fonts (Assistant + Frank Ruhl Libre), same `.step` blocks, same `.prompt` cards with copy buttons, same `.note` boxes.

**Sections (in order):**

1. **Hero** — what this is, in 2 lines
2. **The prompt** — one big block with copy button. The star of the page.
3. **5 things Claude will ask you to do** — parallel reference, not steps. So the user isn't surprised when Claude pauses for browser actions.
4. **Daily use** — `/support` and `/loop /support` with one-line explanations
5. **Reply examples** — 3 Hebrew exchanges (login issue, refund request → escalation, product question)
6. **When something breaks** — 3-4 common errors, mostly "tell Claude the error and it'll fix it"

No installation steps, no manual file copying, no `.env` editing instructions. All of that lives in the README runbook that Claude reads on the user's behalf.

### 5. Pattern memory + Gmail Apps Script

**No changes.** They're already generic and stack-independent.

---

## Sequence: hackathon participant's first hour

1. Participant opens `dangogit.github.io/support-agent-kit/` (link given to them at the hackathon).
2. Reads 2-line hero, sees "תעתיק את הפרומפט", scrolls down.
3. Clicks copy button on the big prompt block.
4. Opens Claude Code in their project, pastes prompt, hits enter.
5. Claude clones the kit to a temp dir, copies files into the project, installs `tsx` and `dotenv` if missing, generates an API key, writes `.env.local`, adds the pattern log to `.gitignore`. Reports back: "Done with the local stuff. Now I need you to do 5 things in the browser."
6. Claude walks the user through Apps Script (paste code → set API key → Deploy → copy URL back). Each step is one chat turn; the user does the action and pastes the result back.
7. Claude writes the URL into `.env.local`, runs the smoke test, reports inbox count.
8. Claude asks the 3 questions: company name, tone, website URL.
9. Claude reads the website (web fetch), updates SKILL.md with company-specific context, sets the sign-off.
10. Claude tells the user: "Try `/support` to handle real tickets, or `/loop /support` for hourly automation."

Total user-facing time: ~10 minutes of which ~3 minutes is browser action (Apps Script setup).

---

## Out of scope (not doing now)

- WhatsApp / Instagram DM channels (some participants want this; out of scope for the email kit)
- Multi-language beyond Hebrew + English auto-detection
- Pre-canned responses generated from `recurring` flags (in the kit's "Extending" section already; not a v1 priority)
- Slack/Discord notification on money escalations (also "Extending")
- Replacing Apps Script with Gmail API + OAuth (would simplify some flows but adds OAuth setup complexity; deferred)
- A "minimal mode" CLI flag in the scripts (not needed; it's a workflow choice in SKILL.md, not a code change)

---

## Decisions locked

| Decision | Choice | Why |
|---|---|---|
| Audience | nCode hackathon participants (Hebrew business owners) | Per user |
| Genericness path | "Minimal mode" — investigation script optional | Most participants don't have user DBs |
| Reply language | Auto-detect (Hebrew default, English when customer wrote English) | Most pro/flexible |
| SKILL.md language | English | Claude reasons better in English |
| Tone | "אנחנו" plural, "בברכה, צוות [שם]" | Hackable to "אני" via note in SKILL |
| HTML style | Apple-clean RTL, single-file, mirrors `ncode-hackathon-setup.html` | Matches existing nCode brand |
| Distribution | Public GitHub repo + GitHub Pages | One source of truth, free hosting, easy clone |
| GitHub repo | `dangogit/support-agent-kit` (public) | Username confirmed; name is descriptive |
| Pages URL | `dangogit.github.io/support-agent-kit/` | Default Pages URL; no custom domain needed |
| Install model | Claude clones from GitHub during install | Avoids local-copy drift |

---

## Success criteria

A hackathon participant who has Claude Code installed and a Gmail support inbox can:

1. Open the Pages URL.
2. Copy one prompt.
3. Paste into Claude Code.
4. Within ~10 minutes, see the agent reply in Hebrew to a real unread email in their inbox.
5. Run `/loop /support` and walk away.

If any of those 5 steps requires reading documentation beyond the HTML page, we've failed the audience.
