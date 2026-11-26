'use client';

import { useRef, useState } from 'react';

const PROMPTS = [
  'What did you study today?',
  'What problem does this concept solve?',
  'Explain the core idea in your own words.',
  'What part do you still find confusing?',
];

// Records audio, enforces the minimum length with timestamps, and saves it to disk.
export default function TeachBack({ commitmentId, minSeconds, onSaved }: {
  commitmentId: string;
  minSeconds: number;
  onSaved: (seconds: number) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const live = recording ? Math.floor((Date.now() - startedRef.current) / 1000) : seconds;
  const canStop = recording && live >= minSeconds;

  async function start() {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = e => chunksRef.current.push(e.data);
      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        setBlob(new Blob(chunksRef.current, { type: 'audio/webm' }));
      };
      recorder.start();
      recorderRef.current = recorder;
      startedRef.current = Date.now();
      setBlob(null);
      setRecording(true);
      timerRef.current = setInterval(() => setTick(t => t + 1), 500);
    } catch (e) {
      setError('Microphone not available: ' + (e as Error).message);
    }
  }

  function stop() {
    setSeconds(Math.floor((Date.now() - startedRef.current) / 1000));
    recorderRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    setRecording(false);
  }

  async function save() {
    if (!blob) return;
    const response = await fetch('/api/recordings?id=' + commitmentId, { method: 'POST', body: blob });
    if (!response.ok) {
      setError('Could not save the recording.');
      return;
    }
    onSaved(seconds);
  }

  return (
    <div className={'card' + (recording ? ' rec' : '')}>
      <div className="label">Voice teach-back</div>
      <ul>{PROMPTS.map(p => <li key={p}>{p}</li>)}</ul>
      <p className="mono">{live}s / minimum {minSeconds}s <span className="dim">{tick >= 0 ? '' : ''}</span></p>
      <p className="dim">Saved on this computer only. Not transcribed, not evaluated.</p>
      {error ? <p className="red">{error}</p> : null}
      <div className="actions">
        {!recording && !blob ? <button className="btn" onClick={start}>START RECORDING</button> : null}
        {recording ? <button className="btn" style={{ background: canStop ? 'var(--red)' : undefined }} disabled={!canStop} onClick={stop}>{canStop ? 'STOP' : 'KEEP TALKING...'}</button> : null}
        {!recording && blob ? <button className="btn" onClick={save}>SAVE AND COMPLETE COMMITMENT</button> : null}
        {!recording && blob ? <button className="btn ghost" onClick={start}>RE-RECORD</button> : null}
      </div>
    </div>
  );
}
