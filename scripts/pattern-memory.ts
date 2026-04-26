/**
 * Support Pattern Memory
 *
 * Append-only JSONL log of handled support tickets so the loop can spot
 * recurring issues across runs. Stored at
 * .claude/skills/support/pattern-log.jsonl so it travels with the skill.
 *
 * Usage:
 *   npx tsx scripts/support/pattern-memory.ts log '<json>'
 *     Append a new entry. Fields: userId, email, category, diagnosis,
 *     backendError (optional), outcome, replyType (optional).
 *
 *   npx tsx scripts/support/pattern-memory.ts summary [days]
 *     Print a summary of the last N days (default 14), grouped by category
 *     and backendError. Flags any pattern hit by 3+ distinct users.
 *
 *   npx tsx scripts/support/pattern-memory.ts recurring [days] [threshold]
 *     Exit 0 and print lines for each pattern with >= threshold (default 3)
 *     distinct users in the window. Exit 1 if none.
 */

import { appendFileSync, existsSync, readFileSync, mkdirSync } from 'fs';
import { dirname, resolve } from 'path';

const LOG_PATH = resolve(
  process.cwd(),
  '.claude/skills/support/pattern-log.jsonl'
);

type Entry = {
  timestamp: string;
  userId?: string;
  email?: string;
  category: string;
  diagnosis: string;
  backendError?: string;
  outcome: 'replied' | 'escalated' | 'archived-noop';
  replyType?: string;
};

function ensureLogDir() {
  const dir = dirname(LOG_PATH);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function readEntries(): Entry[] {
  if (!existsSync(LOG_PATH)) return [];
  const raw = readFileSync(LOG_PATH, 'utf8');
  return raw
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => {
      try {
        return JSON.parse(l) as Entry;
      } catch {
        return null;
      }
    })
    .filter((e): e is Entry => e !== null);
}

function withinWindow(entry: Entry, days: number): boolean {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return new Date(entry.timestamp).getTime() >= cutoff;
}

function cmdLog(jsonArg: string) {
  const parsed = JSON.parse(jsonArg) as Partial<Entry>;
  if (!parsed.category || !parsed.diagnosis || !parsed.outcome) {
    console.error(
      'Missing required field. Needs category, diagnosis, outcome.'
    );
    process.exit(1);
  }
  const entry: Entry = {
    timestamp: new Date().toISOString(),
    userId: parsed.userId,
    email: parsed.email,
    category: parsed.category,
    diagnosis: parsed.diagnosis,
    backendError: parsed.backendError,
    outcome: parsed.outcome as Entry['outcome'],
    replyType: parsed.replyType,
  };
  ensureLogDir();
  appendFileSync(LOG_PATH, JSON.stringify(entry) + '\n');
  console.log('Logged pattern entry.');
}

function cmdSummary(days: number) {
  const entries = readEntries().filter((e) => withinWindow(e, days));
  if (entries.length === 0) {
    console.log(`No pattern entries in the last ${days} days.`);
    return;
  }
  console.log(`Pattern summary, last ${days} days (${entries.length} tickets):`);

  const byCategory = new Map<string, Set<string>>();
  const byError = new Map<string, Set<string>>();
  for (const e of entries) {
    const uid = e.userId || e.email || 'unknown';
    if (!byCategory.has(e.category)) byCategory.set(e.category, new Set());
    byCategory.get(e.category)!.add(uid);
    if (e.backendError) {
      if (!byError.has(e.backendError)) byError.set(e.backendError, new Set());
      byError.get(e.backendError)!.add(uid);
    }
  }

  console.log('\nBy category (distinct users):');
  for (const [cat, users] of [...byCategory.entries()].sort(
    (a, b) => b[1].size - a[1].size
  )) {
    const flag = users.size >= 3 ? ' [RECURRING]' : '';
    console.log(`  ${cat}: ${users.size}${flag}`);
  }

  if (byError.size > 0) {
    console.log('\nBy backend error (distinct users):');
    for (const [err, users] of [...byError.entries()].sort(
      (a, b) => b[1].size - a[1].size
    )) {
      const flag = users.size >= 3 ? ' [RECURRING]' : '';
      console.log(`  ${err}: ${users.size}${flag}`);
    }
  }
}

function cmdRecurring(days: number, threshold: number) {
  const entries = readEntries().filter((e) => withinWindow(e, days));
  const byCategory = new Map<string, Set<string>>();
  const byError = new Map<string, Set<string>>();
  for (const e of entries) {
    const uid = e.userId || e.email || 'unknown';
    if (!byCategory.has(e.category)) byCategory.set(e.category, new Set());
    byCategory.get(e.category)!.add(uid);
    if (e.backendError) {
      if (!byError.has(e.backendError)) byError.set(e.backendError, new Set());
      byError.get(e.backendError)!.add(uid);
    }
  }

  const hits: string[] = [];
  for (const [cat, users] of byCategory) {
    if (users.size >= threshold)
      hits.push(`category:${cat} users:${users.size}`);
  }
  for (const [err, users] of byError) {
    if (users.size >= threshold)
      hits.push(`backendError:${err} users:${users.size}`);
  }

  if (hits.length === 0) {
    console.log(
      `No patterns at or above ${threshold} users in the last ${days} days.`
    );
    process.exit(1);
  }
  for (const h of hits) console.log(h);
}

const [, , cmd, ...args] = process.argv;

switch (cmd) {
  case 'log':
    cmdLog(args[0] || '{}');
    break;
  case 'summary':
    cmdSummary(Number(args[0]) || 14);
    break;
  case 'recurring':
    cmdRecurring(Number(args[0]) || 14, Number(args[1]) || 3);
    break;
  default:
    console.error(
      'Usage: pattern-memory.ts <log|summary|recurring> [args...]'
    );
    process.exit(1);
}
