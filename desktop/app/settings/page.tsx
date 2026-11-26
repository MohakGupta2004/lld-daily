'use client';

import { useState } from 'react';
import { useStore } from '@/lib/store';
import { LANGUAGES } from '@/lib/curriculum';
import { Settings, exportJson, importJson, minutesOfDay } from '@/lib/logic';

function shiftTime(hm: string, delta: number): string {
  const two = (n: number) => (n < 10 ? '0' + n : '' + n);
  const total = (((minutesOfDay(hm) + delta) % 1440) + 1440) % 1440;
  return two(Math.floor(total / 60)) + ':' + two(total % 60);
}

function Stepper({ label, value, onMinus, onPlus }: { label: string; value: string; onMinus: () => void; onPlus: () => void }) {
  return (
    <div className="row" style={{ justifyContent: 'space-between' }}>
      <span className="label">{label}</span>
      <span>
        <button className="tab" onClick={onMinus}>-</button>
        <span className="mono" style={{ display: 'inline-block', width: 70, textAlign: 'center' }}>{value}</span>
        <button className="tab" onClick={onPlus}>+</button>
      </span>
    </div>
  );
}

export default function SettingsPage() {
  const { state, update, replace } = useStore();
  const [backup, setBackup] = useState('');
  const [message, setMessage] = useState('');
  const s = state.settings;

  function set(change: Partial<Settings>) {
    update(old => ({ ...old, settings: { ...old.settings, ...change } }));
  }

  function download() {
    const url = URL.createObjectURL(new Blob([exportJson(state)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'lld-daily-backup.json';
    link.click();
    URL.revokeObjectURL(url);
  }

  function doImport() {
    try {
      replace(importJson(backup));
      setBackup('');
      setMessage('Imported. Voice recordings are not part of the backup.');
    } catch (e) {
      setMessage('Import failed: ' + (e as Error).message);
    }
  }

  return (
    <main>
      <h1>Settings</h1>
      <div className="card">
        <div className="label">Language</div>
        <div className="chips">
          {LANGUAGES.map(name => <button key={name} className={'tab' + (s.language === name ? ' on' : '')} onClick={() => set({ language: name })}>{name}</button>)}
        </div>
        <Stepper label="Daily minutes" value={'' + s.minutes} onMinus={() => set({ minutes: Math.max(15, s.minutes - 5) })} onPlus={() => set({ minutes: Math.min(180, s.minutes + 5) })} />
        <Stepper label="Reminder" value={s.reminder} onMinus={() => set({ reminder: shiftTime(s.reminder, -15) })} onPlus={() => set({ reminder: shiftTime(s.reminder, 15) })} />
        <Stepper label="Deadline" value={s.deadline} onMinus={() => set({ deadline: shiftTime(s.deadline, -15) })} onPlus={() => set({ deadline: shiftTime(s.deadline, 15) })} />
        <Stepper label="Follow-up (min)" value={'' + s.followUpMin} onMinus={() => set({ followUpMin: Math.max(5, s.followUpMin - 5) })} onPlus={() => set({ followUpMin: Math.min(60, s.followUpMin + 5) })} />
        <Stepper label="Final warning (min)" value={'' + s.finalWarnMin} onMinus={() => set({ finalWarnMin: Math.max(5, s.finalWarnMin - 5) })} onPlus={() => set({ finalWarnMin: Math.min(60, s.finalWarnMin + 5) })} />
        <Stepper label="Teach-back (s)" value={'' + s.teachBackSec} onMinus={() => set({ teachBackSec: Math.max(30, s.teachBackSec - 5) })} onPlus={() => set({ teachBackSec: Math.min(60, s.teachBackSec + 5) })} />
        <p className="dim">New minutes apply to future commitments. Reminders reschedule automatically.</p>
      </div>
      <div className="card">
        <div className="label">Desktop reminders</div>
        <p className="dim">Reminders fire while the app is running. Closing the window keeps it running on macOS.</p>
        <label className="radio">
          <input type="checkbox" onChange={e => window.lld?.setLaunchAtLogin(e.target.checked)} /> Launch LLD Daily when I log in
        </label>
      </div>
      <div className="card">
        <div className="label">Backup</div>
        <div className="actions"><button className="btn" onClick={download}>EXPORT PROGRESS (JSON)</button></div>
        <textarea className="code" style={{ minHeight: 100 }} placeholder="Paste backup JSON here" value={backup} onChange={e => setBackup(e.target.value)} />
        <div className="actions"><button className="btn" disabled={backup.length < 10} onClick={doImport}>IMPORT PROGRESS</button></div>
        {message ? <p className="dim">{message}</p> : null}
      </div>
    </main>
  );
}
