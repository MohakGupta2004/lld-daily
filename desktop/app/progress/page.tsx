'use client';

import { useStore } from '@/lib/store';
import { topicById } from '@/lib/curriculum';
import {
  completedCommitments, consistency, currentStreak, lastDays, longestStreak, missedEver, revisionStats, totalHours,
} from '@/lib/logic';

export default function Progress() {
  const { state } = useStore();
  const completed = completedCommitments(state);
  const missed = missedEver(state);
  const revisions = revisionStats(state);
  const recordings = completed.filter(c => c.recordingUri).length;

  return (
    <main>
      <h1>Progress</h1>
      <div className="stats">
        <div className="stat"><span className="label">Last 7 days</span><b>{consistency(state, 7)}/7</b></div>
        <div className="stat"><span className="label">Last 30 days</span><b>{consistency(state, 30)}/30</b></div>
        <div className="stat"><span className="label">Streak</span><b className="green">{currentStreak(state)}</b></div>
        <div className="stat"><span className="label">Longest</span><b>{longestStreak(state)}</b></div>
      </div>
      <div className="stats">
        <div className="stat"><span className="label">Hours</span><b>{totalHours(state).toFixed(1)}</b></div>
        <div className="stat"><span className="label">Completed</span><b className="green">{completed.length}</b></div>
        <div className="stat"><span className="label">Missed</span><b className={missed.length ? 'red' : ''}>{missed.length}</b></div>
        <div className="stat"><span className="label">Revisions</span><b>{revisions.done}/{revisions.due}</b></div>
        <div className="stat"><span className="label">Recordings</span><b>{recordings}</b></div>
      </div>
      <div className="card">
        <div className="label">Last 30 days</div>
        <div className="cal" style={{ flexWrap: 'wrap' }}>
          {lastDays(state, 30).map(d => <div key={d.key}><i className={d.status === 'done' ? 'done' : d.status === 'missed' ? 'missed' : ''} style={{ width: 22, height: 22 }} /></div>)}
        </div>
      </div>
      <div className="card">
        <div className="label">Study debt history</div>
        {missed.length === 0 ? <p className="dim">No missed commitments.</p> : null}
        {missed.map(c => (
          <div key={c.id}>{c.missedAt}: {topicById(c.topicId)?.title} <span className="dim">- {c.status === 'completed' ? 'cleared ' + c.completedDate : 'still owed'}</span></div>
        ))}
      </div>
    </main>
  );
}
