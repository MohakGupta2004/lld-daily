// Builds the list of desktop reminders from the current state. Pure function.
import { TOPICS, topicById } from './curriculum';
import {
  AppState, addDays, completedToday, currentCommitment, currentStreak, debtList, minutesOfDay, timeAt, todayKey,
} from './logic';

export type Reminder = { at: number; title: string; body: string };

const DAYS_AHEAD = 7;
const MORNING_MINUTES = 9 * 60;

function upcomingTitles(state: AppState): string[] {
  const titles: string[] = [];
  for (const c of debtList(state)) titles.push(topicById(c.topicId)?.title || c.topicId);
  const pending = currentCommitment(state);
  if (pending && pending.status === 'pending') titles.push(topicById(pending.topicId)?.title || pending.topicId);
  const used: Record<string, boolean> = {};
  for (const c of state.commitments) used[c.topicId] = true;
  for (const topic of TOPICS) {
    if (!used[topic.id]) titles.push(topic.title);
  }
  return titles;
}

export function buildReminders(state: AppState): Reminder[] {
  const s = state.settings;
  const reminder = minutesOfDay(s.reminder);
  const deadline = minutesOfDay(s.deadline);
  const halfway = reminder + Math.floor((deadline - reminder) / 2);
  const final = deadline - s.finalWarnMin;
  const today = todayKey();
  const skipToday = completedToday(state) || state.session !== null;
  const streak = currentStreak(state);
  const streakText = streak > 0 ? ' Protect your ' + streak + '-day streak.' : '';
  const titles = upcomingTitles(state);
  const debt = debtList(state);
  const list: Reminder[] = [];

  function add(key: string, minutes: number, title: string, body: string) {
    list.push({ at: timeAt(key, minutes).getTime(), title: title, body: body });
  }

  for (let i = 0; i < DAYS_AHEAD; i++) {
    const key = addDays(today, i);
    if (!(i === 0 && skipToday)) {
      const topic = titles[skipToday ? i - 1 : i] || 'your next topic';
      add(key, reminder, 'Today: ' + topic, s.minutes + ' minutes of ' + s.language + ' LLD.' + streakText);
      add(key, reminder + s.followUpMin, 'Not started yet', topic + ' is still waiting.' + streakText);
      add(key, halfway, 'Half the evening is gone', 'Start ' + topic + ' now. Deadline ' + s.deadline + '.');
      add(key, final, 'Final reminder', s.finalWarnMin + ' minutes left. Miss it and ' + topic + ' becomes study debt.');
    }
    if (debt.length > 0) {
      add(key, MORNING_MINUTES, 'Study debt', debt.length + ' overdue commitment(s). Clear them before new topics unlock.');
    }
  }

  for (const r of state.revisions) {
    if (r.done) continue;
    const when = r.due < today ? today : r.due;
    add(when, MORNING_MINUTES + 30, 'Revision', 'Revisit: ' + (topicById(r.topicId)?.title || r.topicId) + ' (day ' + r.interval + ').');
  }
  return list.filter(r => r.at > Date.now());
}
