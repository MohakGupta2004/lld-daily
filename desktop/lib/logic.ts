import { TOPICS } from './curriculum';
import type { Resource } from './curriculum';

export type Settings = {
  language: string;
  minutes: number;
  reminder: string; // HH:MM
  deadline: string; // HH:MM
  followUpMin: number; // second reminder after the first one
  finalWarnMin: number; // final reminder this many minutes before the deadline
  teachBackSec: number; // minimum recording length
};

export type Commitment = {
  id: string;
  topicId: string;
  date: string;
  status: 'pending' | 'missed' | 'completed';
  requiredMin: number;
  missedAt?: string;
  completedDate?: string;
  completedAt?: number;
  studiedMs?: number;
  resourceUrl?: string;
  recordingUri?: string;
  recordingSec?: number;
};

export type Session = {
  commitmentId: string;
  startedAt: number;
  accumulatedMs: number;
  runningSince: number | null;
};

export type Revision = {
  id: string;
  topicId: string;
  due: string;
  interval: number;
  done: boolean;
  doneDate?: string;
};

export type AppState = {
  settings: Settings;
  commitments: Commitment[];
  session: Session | null;
  revisions: Revision[];
  resources: Record<string, Resource[]>;
  lastSync: string;
};

export const REVISION_DAYS = [1, 3, 7, 14];
const MAX_BACKFILL_DAYS = 30;

export function newState(): AppState {
  return {
    settings: {
      language: 'C++',
      minutes: 45,
      reminder: '20:00',
      deadline: '23:00',
      followUpMin: 15,
      finalWarnMin: 15,
      teachBackSec: 30,
    },
    commitments: [],
    session: null,
    revisions: [],
    resources: {},
    lastSync: todayKey(),
  };
}

// ---------- dates ----------
function pad(n: number): string {
  return n < 10 ? '0' + n : '' + n;
}

export function dateKey(date: Date): string {
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

export function todayKey(): string {
  return dateKey(new Date());
}

function dateFromKey(key: string): Date {
  const parts = key.split('-');
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

export function addDays(key: string, count: number): string {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + count);
  return dateKey(date);
}

export function minutesOfDay(hm: string): number {
  const parts = hm.split(':');
  return Number(parts[0]) * 60 + Number(parts[1]);
}

export function timeAt(key: string, minutes: number): Date {
  const date = dateFromKey(key);
  date.setMinutes(minutes);
  return date;
}

// ---------- session timer (timestamps only) ----------
export function elapsedMs(session: Session, now: number): number {
  if (session.runningSince === null) return session.accumulatedMs;
  return session.accumulatedMs + (now - session.runningSince);
}

export function startSession(state: AppState, commitmentId: string, now: number): AppState {
  if (state.session) return state;
  const session: Session = { commitmentId: commitmentId, startedAt: now, accumulatedMs: 0, runningSince: now };
  return { ...state, session: session };
}

export function pauseSession(state: AppState, now: number): AppState {
  const session = state.session;
  if (!session || session.runningSince === null) return state;
  return { ...state, session: { ...session, accumulatedMs: elapsedMs(session, now), runningSince: null } };
}

export function resumeSession(state: AppState, now: number): AppState {
  const session = state.session;
  if (!session || session.runningSince !== null) return state;
  return { ...state, session: { ...session, runningSince: now } };
}

// ---------- commitments ----------
export function nextTopicId(state: AppState): string | null {
  const used: Record<string, boolean> = {};
  for (const c of state.commitments) {
    used[c.topicId] = true;
  }
  for (const topic of TOPICS) {
    if (!used[topic.id]) return topic.id;
  }
  return null;
}

function makeCommitment(state: AppState, topicId: string, date: string, status: 'pending' | 'missed'): Commitment {
  const commitment: Commitment = {
    id: 'c' + state.commitments.length + '-' + date,
    topicId: topicId,
    date: date,
    status: status,
    requiredMin: state.settings.minutes,
  };
  if (status === 'missed') commitment.missedAt = date;
  return commitment;
}

export function debtList(state: AppState): Commitment[] {
  const debt = state.commitments.filter(c => c.status === 'missed');
  debt.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return debt;
}

export function pendingToday(state: AppState): Commitment | undefined {
  return state.commitments.find(c => c.status === 'pending');
}

// The commitment to work on now: oldest debt first, then the pending one.
export function currentCommitment(state: AppState): Commitment | undefined {
  const debt = debtList(state);
  if (debt.length > 0) return debt[0];
  return pendingToday(state);
}

export function completedToday(state: AppState): boolean {
  const today = todayKey();
  return state.commitments.some(c => c.completedDate === today);
}

export function commitmentById(state: AppState, id: string): Commitment | undefined {
  return state.commitments.find(c => c.id === id);
}

// Marks missed commitments and creates today's assignment.
// Safe to call as often as needed.
export function syncDay(state: AppState, nowMs: number): AppState {
  const next: AppState = { ...state, commitments: state.commitments.map(c => ({ ...c })) };
  const today = todayKey();
  const nowDate = new Date(nowMs);
  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
  const deadline = minutesOfDay(next.settings.deadline);

  // days the app was never opened count as missed
  let day = addDays(next.lastSync, 1);
  let backfilled = 0;
  while (day < today && backfilled < MAX_BACKFILL_DAYS) {
    const hasOne = next.commitments.some(c => c.date === day);
    const topicId = nextTopicId(next);
    if (!hasOne && topicId) next.commitments.push(makeCommitment(next, topicId, day, 'missed'));
    day = addDays(day, 1);
    backfilled++;
  }

  for (const c of next.commitments) {
    if (c.status !== 'pending') continue;
    const running = next.session !== null && next.session.commitmentId === c.id && c.date === today;
    if (running) continue;
    const late = c.date < today || (c.date === today && nowMinutes >= deadline);
    if (late) {
      c.status = 'missed';
      c.missedAt = c.date;
    }
  }

  const noDebt = debtList(next).length === 0;
  const noPending = !pendingToday(next);
  const topicId = nextTopicId(next);
  if (noDebt && noPending && !completedToday(next) && topicId) {
    const created = makeCommitment(next, topicId, today, 'pending');
    next.commitments.push(created);
    // opened after the deadline: missed straight away
    if (nowMinutes >= deadline) {
      created.status = 'missed';
      created.missedAt = today;
    }
  }

  next.lastSync = today;
  return next;
}

// Extra topic after today's commitment is done. No streak credit beyond today.
export function addNextCommitment(state: AppState): AppState {
  const topicId = nextTopicId(state);
  if (!topicId) return state;
  if (debtList(state).length > 0 || pendingToday(state)) return state;
  const created = makeCommitment(state, topicId, todayKey(), 'pending');
  return { ...state, commitments: [...state.commitments, created] };
}

export function setCommitmentResource(state: AppState, id: string, url: string): AppState {
  const commitments = state.commitments.map(c => (c.id === id ? { ...c, resourceUrl: url } : c));
  return { ...state, commitments: commitments };
}

export function requiredMs(c: Commitment): number {
  return c.requiredMin * 60000;
}

export function completeCommitment(
  state: AppState,
  id: string,
  uri: string,
  seconds: number,
  now: number,
): AppState {
  const today = todayKey();
  const target = commitmentById(state, id);
  if (!target) return state;
  const studied = state.session && state.session.commitmentId === id ? elapsedMs(state.session, now) : requiredMs(target);

  const commitments = state.commitments.map(c => {
    if (c.id !== id) return c;
    return {
      ...c,
      status: 'completed' as const,
      completedDate: today,
      completedAt: now,
      studiedMs: studied,
      recordingUri: uri,
      recordingSec: seconds,
    };
  });

  const revisions = state.revisions.slice();
  const hasRevisions = revisions.some(r => r.topicId === target.topicId);
  if (!hasRevisions) {
    for (const days of REVISION_DAYS) {
      revisions.push({ id: 'r-' + target.topicId + '-' + days, topicId: target.topicId, due: addDays(today, days), interval: days, done: false });
    }
  }
  return { ...state, commitments: commitments, revisions: revisions, session: null };
}

// ---------- revisions ----------
export function dueRevisions(state: AppState): Revision[] {
  const today = todayKey();
  return state.revisions.filter(r => !r.done && r.due <= today);
}

export function upcomingRevisions(state: AppState): Revision[] {
  const today = todayKey();
  const list = state.revisions.filter(r => !r.done && r.due > today);
  list.sort((a, b) => (a.due < b.due ? -1 : 1));
  return list;
}

export function markRevisionDone(state: AppState, id: string): AppState {
  const today = todayKey();
  const revisions = state.revisions.map(r => (r.id === id ? { ...r, done: true, doneDate: today } : r));
  return { ...state, revisions: revisions };
}

// ---------- streaks and stats ----------
function completedDates(state: AppState): Record<string, boolean> {
  const dates: Record<string, boolean> = {};
  for (const c of state.commitments) {
    if (c.completedDate) dates[c.completedDate] = true;
  }
  return dates;
}

export function currentStreak(state: AppState): number {
  const dates = completedDates(state);
  const today = todayKey();
  let day = dates[today] ? today : addDays(today, -1);
  let streak = 0;
  while (dates[day]) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

export function longestStreak(state: AppState): number {
  const keys = Object.keys(completedDates(state)).sort();
  let best = 0;
  let run = 0;
  for (let i = 0; i < keys.length; i++) {
    if (i > 0 && addDays(keys[i - 1], 1) === keys[i]) {
      run++;
    } else {
      run = 1;
    }
    if (run > best) best = run;
  }
  return best;
}

export type DayStatus = 'done' | 'missed' | 'none';

export function dayStatus(state: AppState, key: string): DayStatus {
  const dates = completedDates(state);
  if (dates[key]) return 'done';
  if (state.commitments.some(c => c.missedAt === key)) return 'missed';
  return 'none';
}

export function lastDays(state: AppState, count: number): { key: string; status: DayStatus }[] {
  const today = todayKey();
  const list = [];
  for (let i = count - 1; i >= 0; i--) {
    const key = addDays(today, -i);
    list.push({ key: key, status: dayStatus(state, key) });
  }
  return list;
}

export function totalHours(state: AppState): number {
  let ms = 0;
  for (const c of state.commitments) {
    if (c.studiedMs) ms += c.studiedMs;
  }
  return ms / 3600000;
}

export function completedCommitments(state: AppState): Commitment[] {
  const list = state.commitments.filter(c => c.status === 'completed');
  list.sort((a, b) => (b.completedAt || 0) - (a.completedAt || 0));
  return list;
}

export function missedEver(state: AppState): Commitment[] {
  return state.commitments.filter(c => c.missedAt !== undefined);
}

export function consistency(state: AppState, days: number): number {
  const list = lastDays(state, days);
  let done = 0;
  for (const day of list) {
    if (day.status === 'done') done++;
  }
  return done;
}

export function revisionStats(state: AppState): { done: number; due: number } {
  const today = todayKey();
  let done = 0;
  let due = 0;
  for (const r of state.revisions) {
    if (r.done) done++;
    if (r.done || r.due <= today) due++;
  }
  return { done: done, due: due };
}

// ---------- backup ----------
export function exportJson(state: AppState): string {
  return JSON.stringify(state, null, 2);
}

export function importJson(text: string): AppState {
  const data = JSON.parse(text);
  if (!data.commitments || !data.settings) throw new Error('Not a valid backup file');
  const base = newState();
  return { ...base, ...data, settings: { ...base.settings, ...data.settings }, session: null };
}
