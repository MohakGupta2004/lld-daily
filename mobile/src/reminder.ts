import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { TOPICS } from './curriculum';
import { Checklist } from './storage';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function askPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

// One repeating daily reminder. Rebuilt whenever the checklist or time changes,
// so the text always names the next unchecked topic.
export async function scheduleDailyReminder(list: Checklist): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!(await askPermission())) return;
    const next = TOPICS.find(t => !list.done[t.id]);
    if (!next) return;
    const doneCount = Object.keys(list.done).length;
    const parts = list.reminder.split(':');
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Time for LLD',
        body: 'Next up: ' + next.title + '. ' + doneCount + '/' + TOPICS.length + ' done.',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: Number(parts[0]),
        minute: Number(parts[1]),
      },
    });
  } catch (e) {
    // reminders are best effort
  }
}
