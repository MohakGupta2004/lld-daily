import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'lld-checklist';

export type Checklist = {
  done: Record<string, string>; // topicId -> date it was checked
  reminder: string; // HH:MM
};

export function emptyChecklist(): Checklist {
  return { done: {}, reminder: '20:00' };
}

export async function loadChecklist(): Promise<Checklist> {
  try {
    const text = await AsyncStorage.getItem(KEY);
    if (!text) return emptyChecklist();
    return { ...emptyChecklist(), ...JSON.parse(text) };
  } catch (e) {
    return emptyChecklist();
  }
}

export async function saveChecklist(list: Checklist): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
}

function pad(n: number): string {
  return n < 10 ? '0' + n : '' + n;
}

export function dateKey(date: Date): string {
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

function previousDay(key: string): string {
  const parts = key.split('-');
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) - 1);
  return dateKey(date);
}

// Days in a row (ending today or yesterday) on which you checked at least one topic.
export function streakOf(list: Checklist): number {
  const days: Record<string, boolean> = {};
  for (const id of Object.keys(list.done)) days[list.done[id]] = true;
  const today = dateKey(new Date());
  let day = days[today] ? today : previousDay(today);
  let streak = 0;
  while (days[day]) {
    streak++;
    day = previousDay(day);
  }
  return streak;
}
