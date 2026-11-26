'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { GENERAL_RESOURCES, MODULES, objectivesOf, topicById, topicLinks } from '@/lib/curriculum';
import { useStore } from '@/lib/store';
import { LANGUAGE_IDS, LanguageId, questionForTopic } from '@/lib/questions';
import { markSolved } from '@/lib/progress';

type TestResult = { name: string; passed: boolean; detail: string };
type RunResult = { status: string; tests: TestResult[]; output: string };

const LANG_NAMES: Record<LanguageId, string> = { cpp: 'C++', java: 'Java', ts: 'TypeScript' };

export default function TopicPage() {
  const params = useParams<{ id: string }>();
  const topic = topicById(params.id);
  const question = topic ? questionForTopic(topic.id) : undefined;

  const { state, update } = useStore();
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [language, setLanguage] = useState<LanguageId>('cpp');
  const [codes, setCodes] = useState<Record<LanguageId, string>>({ cpp: '', java: '', ts: '' });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);

  // restore the saved language and drafts after the page loads in the browser
  useEffect(() => {
    if (!question) return;
    const savedLanguage = localStorage.getItem('lld-web-lang') as LanguageId | null;
    if (savedLanguage) setLanguage(savedLanguage);
    const drafts = { ...question.starter };
    for (const lang of LANGUAGE_IDS) {
      const draft = localStorage.getItem('lld-web-draft-' + question.id + '-' + lang.id);
      if (draft) drafts[lang.id] = draft;
    }
    setCodes(drafts);
  }, [question?.id]);

  if (!topic) return <main><Link href="/">{'< Roadmap'}</Link><h1>Topic not found</h1></main>;

  function changeCode(text: string) {
    setCodes({ ...codes, [language]: text });
    localStorage.setItem('lld-web-draft-' + question!.id + '-' + language, text);
  }

  function changeLanguage(next: LanguageId) {
    setLanguage(next);
    setResult(null);
    localStorage.setItem('lld-web-lang', next);
  }

  async function onFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files ? event.target.files[0] : undefined;
    if (!file) return;
    changeCode(await file.text());
    event.target.value = '';
  }

  async function run() {
    setRunning(true);
    setResult(null);
    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId: question!.id, language: language, code: codes[language] }),
      });
      const data: RunResult = await response.json();
      setResult(data);
      const allPassed = data.status === 'ok' && data.tests.length > 0 && data.tests.every(t => t.passed);
      if (allPassed) markSolved(topic!.id, LANG_NAMES[language]);
    } catch (e) {
      setResult({ status: 'runtime_error', tests: [], output: 'Could not reach the runner: ' + (e as Error).message });
    }
    setRunning(false);
  }

  const passedCount = result ? result.tests.filter(t => t.passed).length : 0;
  const allPassed = result !== null && result.status === 'ok' && result.tests.length > 0 && passedCount === result.tests.length;

  return (
    <main>
      <Link href="/">{'< Roadmap'}</Link>
      <h1>{topic.title}</h1>
      <p className="dim">
        {MODULES[topic.module]} - <span className={topic.difficulty}>{topic.difficulty}</span>
      </p>

      <div className="card">
        <div className="label">Study objectives</div>
        <ul>{objectivesOf(topic, state.settings.language).map(o => <li key={o}>{o}</li>)}</ul>
      </div>

      <div className="card">
        <div className="label">Resources ({state.settings.language})</div>
        {[...(state.resources[topic.id] || []), ...topicLinks(topic, state.settings.language), ...GENERAL_RESOURCES].map(r => (
          <div key={r.url}>
            <a href={r.url} target="_blank" rel="noreferrer">{r.title}</a>
            {(state.resources[topic.id] || []).some(x => x.url === r.url) ? (
              <button className="tab" style={{ marginLeft: 8 }} onClick={() => update(st => ({ ...st, resources: { ...st.resources, [topic.id]: (st.resources[topic.id] || []).filter(x => x.url !== r.url) } }))}>remove</button>
            ) : null}
          </div>
        ))}
        <div className="label" style={{ marginTop: 10 }}>Attach YouTube, GitHub or docs link</div>
        <input className="text" placeholder="Title (optional)" value={resTitle} onChange={e => setResTitle(e.target.value)} />
        <input className="text" placeholder="https://..." value={resUrl} onChange={e => setResUrl(e.target.value)} />
        <button
          className="btn"
          disabled={!resUrl.trim().startsWith('http')}
          onClick={() => {
            const entry = { title: resTitle.trim() || resUrl.trim(), url: resUrl.trim() };
            update(st => ({ ...st, resources: { ...st.resources, [topic.id]: [...(st.resources[topic.id] || []), entry] } }));
            setResTitle('');
            setResUrl('');
          }}
        >
          ATTACH
        </button>
      </div>

      {!question ? (
        <div className="card"><p className="dim">The practice question for this topic is not written yet.</p></div>
      ) : (
        <>
          <div className="card">
            <div className="label">Practice</div>
            <h2>{question.title}</h2>
            {question.statement.map(p => <p key={p}>{p}</p>)}
            <div className="label">Rules</div>
            <ul>{question.rules.map(r => <li key={r}>{r}</li>)}</ul>
          </div>

          <div className="tabs">
            {LANGUAGE_IDS.map(l => (
              <button key={l.id} className={'tab' + (language === l.id ? ' on' : '')} onClick={() => changeLanguage(l.id)}>{l.label}</button>
            ))}
          </div>

          <div className="label">Required API ({LANG_NAMES[language]})</div>
          <pre>{question.api[language]}</pre>

          <textarea
            className="code"
            spellCheck={false}
            value={codes[language]}
            onChange={e => changeCode(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Tab') {
                e.preventDefault();
                const el = e.currentTarget;
                const start = el.selectionStart;
                const next = el.value.slice(0, start) + '    ' + el.value.slice(el.selectionEnd);
                changeCode(next);
                requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = start + 4; });
              }
            }}
          />

          <div className="actions">
            <button className="btn" disabled={running || !codes[language].trim()} onClick={run}>{running ? 'RUNNING...' : 'RUN TESTS'}</button>
            <label className="btn ghost" style={{ cursor: 'pointer' }}>
              UPLOAD FILE
              <input type="file" accept=".cpp,.cc,.java,.ts,.txt" onChange={onFile} style={{ display: 'none' }} />
            </label>
            <button className="btn ghost" onClick={() => changeCode(question.starter[language])}>RESET</button>
          </div>

          {result ? (
            <div className="card" style={{ borderColor: allPassed ? 'var(--green)' : undefined }}>
              {result.tests.length > 0 ? (
                <>
                  <div className={'mono ' + (allPassed ? 'pass' : 'fail')}>{passedCount} / {result.tests.length} tests passed</div>
                  {result.tests.map(t => (
                    <div key={t.name} style={{ padding: '4px 0' }}>
                      <span className={t.passed ? 'pass' : 'fail'}>{t.passed ? 'PASS ' : 'FAIL '}</span>{t.name}
                      {t.detail ? <div className="dim mono">{t.detail}</div> : null}
                    </div>
                  ))}
                </>
              ) : null}
              {result.output ? (
                <>
                  <div className="label">{result.status.replace('_', ' ')}</div>
                  <pre>{result.output}</pre>
                </>
              ) : null}
            </div>
          ) : null}

          {allPassed ? (
            <div className="card">
              <div className="label">What interviewers look for</div>
              <ul>{question.lookFor.map(l => <li key={l}>{l}</li>)}</ul>
              <p className="pass">Topic marked solved. Streak updated.</p>
            </div>
          ) : null}
        </>
      )}
    </main>
  );
}
