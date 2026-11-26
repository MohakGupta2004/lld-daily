'use client';

import { useStore } from '@/lib/store';
import { topicById } from '@/lib/curriculum';
import { completedCommitments } from '@/lib/logic';

export default function History() {
  const { state } = useStore();
  const list = completedCommitments(state);
  return (
    <main>
      <h1>Study history</h1>
      {list.length === 0 ? <p className="dim">No completed commitments yet.</p> : null}
      {list.map(c => (
        <div className="card" key={c.id}>
          <div className="label">{c.completedDate}{c.missedAt ? '  (cleared debt)' : ''}</div>
          <b>{topicById(c.topicId)?.title}</b>
          <div className="dim">{Math.floor((c.studiedMs || 0) / 60000)} min studied, {c.recordingSec || 0}s recording</div>
          {c.recordingUri ? <audio controls preload="none" src={c.recordingUri} style={{ width: '100%', marginTop: 8 }} /> : null}
        </div>
      ))}
    </main>
  );
}
