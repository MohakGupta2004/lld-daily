'use client';

import { useStore } from '@/lib/store';
import { GENERAL_RESOURCES, topicById, topicLinks } from '@/lib/curriculum';
import { dueRevisions, markRevisionDone, upcomingRevisions } from '@/lib/logic';

export default function Revision() {
  const { state, update } = useStore();
  const due = dueRevisions(state);
  const upcoming = upcomingRevisions(state);

  function linkFor(topicId: string): string {
    const own = state.resources[topicId] || [];
    if (own.length > 0) return own[0].url;
    const topic = topicById(topicId);
    return topic ? topicLinks(topic, state.settings.language)[0].url : GENERAL_RESOURCES[0].url;
  }

  return (
    <main>
      <h1>Revision schedule</h1>
      <p className="dim">Reminders after 1, 3, 7 and 14 days. These are study reminders, not assessments.</p>
      <div className="label">Due now</div>
      {due.length === 0 ? <p className="dim">Nothing due.</p> : null}
      {due.map(r => (
        <div className="card" key={r.id}>
          <b>{topicById(r.topicId)?.title}</b>
          <div className="dim">Day {r.interval} revision, due {r.due}</div>
          <div className="actions">
            <a className="btn ghost" href={linkFor(r.topicId)} target="_blank" rel="noreferrer">OPEN RESOURCE</a>
            <button className="btn" onClick={() => update(s => markRevisionDone(s, r.id))}>I REVISED THIS</button>
          </div>
        </div>
      ))}
      <div className="label">Upcoming</div>
      {upcoming.length === 0 ? <p className="dim">Complete a topic to schedule revisions.</p> : null}
      {upcoming.map(r => <div key={r.id}>{r.due}: {topicById(r.topicId)?.title} <span className="dim">(day {r.interval})</span></div>)}
    </main>
  );
}
