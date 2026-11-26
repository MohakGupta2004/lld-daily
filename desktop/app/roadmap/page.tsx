'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MODULES, TOPICS } from '@/lib/curriculum';
import { questionForTopic } from '@/lib/questions';
import { loadProgress, Progress } from '@/lib/progress';
import { currentCommitment, debtList, nextTopicId } from '@/lib/logic';
import { useStore } from '@/lib/store';

type Filter = 'All' | 'Todo' | 'Done';

export default function Roadmap() {
  const { state } = useStore();
  const [filter, setFilter] = useState<Filter>('All');
  const [practice, setPractice] = useState<Progress>({ solved: {} });

  useEffect(() => {
    setPractice(loadProgress());
  }, []);

  const next = nextTopicId(state);
  const blocked = debtList(state).length > 0 || currentCommitment(state) !== undefined;

  function statusOf(topicId: string): { text: string; done: boolean } {
    const c = state.commitments.find(x => x.topicId === topicId);
    if (c && c.status === 'completed') return { text: 'DONE', done: true };
    if (c && c.status === 'missed') return { text: 'DEBT', done: false };
    if (c) return { text: 'TODAY', done: false };
    if (topicId === next && !blocked) return { text: 'UNLOCKED', done: false };
    return { text: 'LOCKED', done: false };
  }

  const doneTotal = TOPICS.filter(t => statusOf(t.id).done).length;

  return (
    <main>
      <h1>Roadmap</h1>
      <div className="stats">
        <div className="stat"><span className="label">Studied</span><b>{doneTotal} / {TOPICS.length}</b></div>
        <div className="stat"><span className="label">Practice solved</span><b>{Object.keys(practice.solved).length}</b></div>
      </div>
      <div className="bar"><i style={{ width: (doneTotal / TOPICS.length) * 100 + '%' }} /></div>
      <div className="tabs">
        {(['All', 'Todo', 'Done'] as Filter[]).map(name => (
          <button key={name} className={'tab' + (filter === name ? ' on' : '')} onClick={() => setFilter(name)}>{name}</button>
        ))}
      </div>

      {MODULES.map((name, m) => {
        const topics = TOPICS.filter(t => t.module === m);
        const done = topics.filter(t => statusOf(t.id).done).length;
        const shown = topics.filter(t => (filter === 'Done' ? statusOf(t.id).done : filter === 'Todo' ? !statusOf(t.id).done : true));
        return (
          <details className="card" key={name} open={m === 0}>
            <summary>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <h2>{name}</h2>
                <span className="mono dim">{done}/{topics.length}</span>
              </div>
              <div className="bar"><i style={{ width: (done / topics.length) * 100 + '%' }} /></div>
            </summary>
            {shown.map(t => {
              const status = statusOf(t.id);
              return (
                <Link href={'/topic/' + t.id} className="row" key={t.id}>
                  <span className={'circle' + (status.done ? ' done' : '')} />
                  <span className="grow" style={{ color: status.text === 'LOCKED' ? 'var(--dim)' : undefined }}>{t.title}</span>
                  {practice.solved[t.id] ? <span className="tag green">solved</span> : questionForTopic(t.id) ? <span className="tag">practice</span> : null}
                  {status.text === 'DEBT' || status.text === 'TODAY' || status.text === 'UNLOCKED' ? (
                    <span className={'mono ' + (status.text === 'DEBT' ? 'amber' : '')} style={{ fontSize: 10 }}>{status.text}</span>
                  ) : null}
                  <span className={'mono ' + t.difficulty} style={{ fontSize: 11 }}>{t.difficulty}</span>
                </Link>
              );
            })}
          </details>
        );
      })}
    </main>
  );
}
