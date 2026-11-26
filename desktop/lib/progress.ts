// Progress lives in the browser (localStorage). No database, no account.
const KEY = 'lld-web-progress';

export type Progress = { solved: Record<string, { date: string; language: string }> };

export function todayKey(): string {
  const d = new Date();
  const two = (n: number) => (n < 10 ? '0' + n : '' + n);
  return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
}

function addDays(key: string, count: number): string {
  const parts = key.split('-');
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + count);
  const two = (n: number) => (n < 10 ? '0' + n : '' + n);
  return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
}

export function loadProgress(): Progress {
  try {
    const text = localStorage.getItem(KEY);
    if (text) return JSON.parse(text);
  } catch (e) {
    // fall through to empty progress
  }
  return { solved: {} };
}

export function markSolved(topicId: string, language: string): Progress {
  const progress = loadProgress();
  if (!progress.solved[topicId]) progress.solved[topicId] = { date: todayKey(), language: language };
  localStorage.setItem(KEY, JSON.stringify(progress));
  return progress;
}

export function streakOf(progress: Progress): number {
  const days: Record<string, boolean> = {};
  for (const id of Object.keys(progress.solved)) days[progress.solved[id].date] = true;
  const today = todayKey();
  let day = days[today] ? today : addDays(today, -1);
  let streak = 0;
  while (days[day]) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}
