import React, { useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MODULES, TOPICS } from '../src/curriculum';
import { Checklist as ChecklistType, dateKey, emptyChecklist, loadChecklist, saveChecklist, streakOf } from '../src/storage';
import { scheduleDailyReminder } from '../src/reminder';

const colors = { bg: '#0d1117', card: '#161b22', border: '#30363d', text: '#e6edf3', dim: '#8b949e', green: '#3fb950', amber: '#d29922', red: '#f85149' };
const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });
const DIFFICULTY_COLOR = { Easy: colors.green, Medium: colors.amber, Hard: colors.red };

function shiftTime(hm: string, delta: number): string {
  const parts = hm.split(':');
  const total = (((Number(parts[0]) * 60 + Number(parts[1]) + delta) % 1440) + 1440) % 1440;
  const two = (n: number) => (n < 10 ? '0' + n : '' + n);
  return two(Math.floor(total / 60)) + ':' + two(total % 60);
}

export default function Home() {
  const [list, setList] = useState<ChecklistType | null>(null);
  const [open, setOpen] = useState<Record<number, boolean>>({ 0: true });

  useEffect(() => {
    async function start() {
      const loaded = await loadChecklist();
      setList(loaded);
      scheduleDailyReminder(loaded);
    }
    start();
  }, []);

  if (!list) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  function change(next: ChecklistType) {
    setList(next);
    saveChecklist(next);
    scheduleDailyReminder(next);
  }

  function toggle(topicId: string) {
    const done = { ...list!.done };
    if (done[topicId]) {
      delete done[topicId];
    } else {
      done[topicId] = dateKey(new Date());
    }
    change({ ...list!, done: done });
  }

  const doneCount = TOPICS.filter(t => list.done[t.id]).length;
  const percent = Math.round((doneCount / TOPICS.length) * 100);
  const next = TOPICS.find(t => !list.done[t.id]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 48 }}>
        <Text style={{ color: colors.text, fontSize: 24, fontWeight: '700' }}>LLD Daily</Text>
        <Text style={{ color: colors.dim, marginBottom: 14 }}>Checklist and daily reminder.</Text>

        <View style={{ backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 10, padding: 14, marginBottom: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.text, fontFamily: mono, fontSize: 26, fontWeight: '700' }}>{doneCount} / {TOPICS.length}</Text>
            <Text style={{ color: colors.green, fontFamily: mono, fontSize: 26, fontWeight: '700' }}>{streakOf(list)}d</Text>
          </View>
          <View style={{ height: 6, backgroundColor: colors.border, borderRadius: 3, marginVertical: 8 }}>
            <View style={{ height: 6, width: percent + '%', backgroundColor: colors.green, borderRadius: 3 }} />
          </View>
          <Text style={{ color: colors.dim, fontSize: 13 }}>
            {next ? 'Next up: ' + next.title : 'Everything is checked off.'}
          </Text>
        </View>

        <View style={{ backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 10, padding: 14, marginBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <Text style={{ color: colors.dim, fontFamily: mono, fontSize: 11, letterSpacing: 1 }}>DAILY REMINDER</Text>
            <Text style={{ color: colors.text, fontFamily: mono, fontSize: 18, marginTop: 4 }}>{list.reminder}</Text>
          </View>
          <View style={{ flexDirection: 'row' }}>
            <Pressable onPress={() => change({ ...list, reminder: shiftTime(list.reminder, -15) })} style={{ padding: 12 }}>
              <Text style={{ color: colors.text, fontSize: 20 }}>-</Text>
            </Pressable>
            <Pressable onPress={() => change({ ...list, reminder: shiftTime(list.reminder, 15) })} style={{ padding: 12 }}>
              <Text style={{ color: colors.text, fontSize: 20 }}>+</Text>
            </Pressable>
          </View>
        </View>

        {MODULES.map((name, m) => {
          const topics = TOPICS.filter(t => t.module === m);
          const done = topics.filter(t => list.done[t.id]).length;
          const expanded = open[m] === true;
          return (
            <View key={name} style={{ backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 10, padding: 14, marginBottom: 12 }}>
              <Pressable onPress={() => setOpen({ ...open, [m]: !expanded })}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{name}</Text>
                  <Text style={{ color: done === topics.length ? colors.green : colors.dim, fontFamily: mono }}>{done}/{topics.length}</Text>
                </View>
                <View style={{ height: 4, backgroundColor: colors.border, borderRadius: 2, marginTop: 8 }}>
                  <View style={{ height: 4, width: (done / topics.length) * 100 + '%', backgroundColor: colors.green, borderRadius: 2 }} />
                </View>
              </Pressable>
              {expanded ? topics.map(t => (
                <Pressable key={t.id} onPress={() => toggle(t.id)} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10 }}>
                  <View style={{
                    width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, marginRight: 10,
                    borderColor: list.done[t.id] ? colors.green : colors.border,
                    backgroundColor: list.done[t.id] ? colors.green : 'transparent',
                  }} />
                  <Text style={{ color: list.done[t.id] ? colors.dim : colors.text, flex: 1, textDecorationLine: list.done[t.id] ? 'line-through' : 'none' }}>{t.title}</Text>
                  <Text style={{ color: DIFFICULTY_COLOR[t.difficulty], fontFamily: mono, fontSize: 11 }}>{t.difficulty}</Text>
                </Pressable>
              )) : null}
            </View>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}
