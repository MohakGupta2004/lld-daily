'use client';

import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';
import { GENERAL_RESOURCES, objectivesOf, topicById, topicLinks } from '@/lib/curriculum';
import {
  addNextCommitment, completeCommitment, completedToday, consistency, currentCommitment, currentStreak,
  debtList, dueRevisions, elapsedMs, lastDays, longestStreak, nextTopicId, pauseSession, requiredMs,
  resumeSession, setCommitmentResource, startSession, totalHours,
} from '@/lib/logic';
import TeachBack from '@/components/TeachBack';
import Link from 'next/link';

function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const two = (n: number) => (n < 10 ? '0' + n : '' + n);
  return two(Math.floor(total / 60)) + ':' + two(total % 60);
}

export default function Today() {
  const { state, update } = useStore();
  const [now, setNow] = useState(Date.now());
  const [chosen, setChosen] = useState('');

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const debt = debtList(state);
  const current = currentCommitment(state);
  const topic = current ? topicById(current.topicId) : undefined;
  const nextId = nextTopicId(state);
  const nextTopic = nextId ? topicById(nextId) : undefined;
  const revisions = dueRevisions(state);
  const debtMinutes = debt.reduce((sum, c) => sum + c.requiredMin, 0);
  const session = state.session;
  const running = session !== null && current !== undefined && session.commitmentId === current.id;
  const elapsed = running && session ? elapsedMs(session, now) : 0;
  const needed = current ? requiredMs(current) : 0;
  const finished = running && elapsed >= needed;
  const paused = running && session !== null && session.runningSince === null;
  const language = state.settings.language;

  const options = topic ? [...(state.resources[topic.id] || []), ...topicLinks(topic, language), ...GENERAL_RESOURCES] : [];
  const resourceUrl = current ? (current.resourceUrl || chosen || (options[0] ? options[0].url : '')) : '';

  return (
    <main>
      <h1>Today</h1>

      {debt.length > 0 ? (
        <div className="card debt">
          <div className="label amber">Overdue commitments</div>
          {debt.map((c, i) => <div key={c.id}>{i + 1}. {topicById(c.topicId)?.title} - {c.requiredMin} minutes <span className="dim">(missed {c.missedAt})</span></div>)}
          <p className="mono amber">Total pending study time: {debtMinutes} minutes.</p>
          <p className="dim">New topics are locked until this is cleared. It can only be cleared by studying and recording a teach-back.</p>
        </div>
      ) : null}

      {current && topic ? (
        <div className="card">
          <div className="label">{debt.length > 0 ? 'Assignment (clearing debt)' : "Today's assignment"}</div>
          <h2>{topic.title}</h2>
          <ul>{objectivesOf(topic, language).map(o => <li key={o}>{o}</li>)}</ul>
          <p className="dim">Required: {current.requiredMin} minutes. Deadline {state.settings.deadline}.</p>

          {!running ? (
            <>
              <div className="label">Learning resource</div>
              {options.map(r => (
                <label className="radio" key={r.url}>
                  <input type="radio" name="resource" checked={resourceUrl === r.url} onChange={() => setChosen(r.url)} /> {r.title}
                </label>
              ))}
              <p className="dim">Add your own YouTube or doc link on the <Link href={'/topic/' + topic.id}>topic page</Link>.</p>
              <button
                className="btn"
                disabled={session !== null}
                onClick={() => update((s, t) => startSession(setCommitmentResource(s, current.id, resourceUrl), current.id, t))}
              >
                START MY COMMITMENT
              </button>
            </>
          ) : (
            <>
              <div className={'big ' + (finished ? 'green' : '')}>{finished ? '00:00' : clock(needed - elapsed)}</div>
              <p className="dim">
                {finished ? 'Time is up. Record your teach-back to complete.' : paused ? 'Paused. Paused time does not count.' : 'Running. The timer keeps counting while you use other apps.'}
              </p>
              <div className="actions">
                {current.resourceUrl ? <a className="btn ghost" href={current.resourceUrl} target="_blank" rel="noreferrer">OPEN LEARNING RESOURCE</a> : null}
                {!finished ? (
                  <button className="btn ghost" onClick={() => update((s, t) => (paused ? resumeSession(s, t) : pauseSession(s, t)))}>
                    {paused ? 'RESUME' : 'PAUSE'}
                  </button>
                ) : null}
              </div>
            </>
          )}
        </div>
      ) : null}

      {finished && current ? (
        <TeachBack
          commitmentId={current.id}
          minSeconds={state.settings.teachBackSec}
          onSaved={seconds => update((s, t) => completeCommitment(s, current.id, '/api/recordings?id=' + current.id, seconds, t))}
        />
      ) : null}

      {!current && completedToday(state) ? (
        <div className="card ok">
          <div className="label green">Commitment fulfilled</div>
          <p>{nextTopic ? 'Unlocked: ' + nextTopic.title : 'Roadmap complete.'}</p>
          {nextTopic ? <button className="btn ghost" onClick={() => update(s => addNextCommitment(s))}>STUDY NEXT TOPIC NOW</button> : null}
        </div>
      ) : null}

      {revisions.length > 0 ? (
        <div className="card">
          <div className="label">Revision due</div>
          {revisions.slice(0, 3).map(r => <div key={r.id}>{topicById(r.topicId)?.title} <span className="dim">day {r.interval}</span></div>)}
          <Link href="/revision">Open revision schedule</Link>
        </div>
      ) : null}

      <div className="stats">
        <div className="stat"><span className="label">Streak</span><b className="green">{currentStreak(state)}</b></div>
        <div className="stat"><span className="label">Longest</span><b>{longestStreak(state)}</b></div>
        <div className="stat"><span className="label">Hours</span><b>{totalHours(state).toFixed(1)}</b></div>
        <div className="stat"><span className="label">Week</span><b>{consistency(state, 7)}/7</b></div>
        <div className="stat"><span className="label">Debt</span><b className={debt.length ? 'amber' : ''}>{debt.length}</b></div>
      </div>

      <div className="card">
        <div className="label">Last 7 days</div>
        <div className="cal">
          {lastDays(state, 7).map(d => (
            <div key={d.key}><i className={d.status === 'done' ? 'done' : d.status === 'missed' ? 'missed' : ''} />{d.key.slice(8)}</div>
          ))}
        </div>
      </div>
    </main>
  );
}
