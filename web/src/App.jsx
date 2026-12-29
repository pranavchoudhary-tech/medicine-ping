import { useEffect, useRef, useState } from 'react';
import Answer from './Answer.jsx';
import Strip from './Strip.jsx';

const FIELDS = [
  { id: 'name', label: 'Medicine name', hint: 'The big name on the strip' },
  { id: 'ingredient', label: 'Main ingredient', hint: 'In the small print, like Paracetamol' },
  { id: 'maker', label: 'Made by', hint: 'After "Mfd. by", not "Marketed by"' },
  { id: 'batch', label: 'Batch number', hint: 'After "B.No." or "Batch"' },
  { id: 'expiry', label: 'Expiry', hint: 'Month and year, like 03/2027' },
];
const EMPTY = { name: '', ingredient: '', maker: '', batch: '', expiry: '' };
const SAMPLE = { name: 'Demo Tablet 40', ingredient: 'Demozole', maker: 'Sample Pharma', batch: 'DEMO123', expiry: '12/2027' };

async function getJson(path, options) {
  const response = await fetch(path, { signal: AbortSignal.timeout(15000), ...options });
  return { ok: response.ok, ...(await response.json()) };
}

function ListsLoaded() {
  const [text, setText] = useState('Looking up the government lists…');
  useEffect(() => {
    getJson('/api/lists')
      .then(({ ok, checked }) => {
        if (!ok) throw new Error();
        setText(checked ? `Government lists from ${checked}` : 'No government list is loaded yet');
      })
      .catch(() => setText('We could not look up the government lists'));
  }, []);
  return <p className="lists">{text}</p>;
}

export default function App() {
  const [form, setForm] = useState(EMPTY);
  const [active, setActive] = useState('');
  const [checking, setChecking] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [problem, setProblem] = useState({});
  const titleRef = useRef(null);
  const formRef = useRef(null);

  // Bring the answer into view, also for a screen reader.
  useEffect(() => {
    if (!answer) return;
    titleRef.current.closest('section').scrollIntoView();
    titleRef.current.focus({ preventScroll: true });
  }, [answer]);

  // An old answer must never stand next to new details.
  function change(next) {
    setForm(next);
    setAnswer(null);
    setProblem({});
  }

  // Words like "NA" get selected, so typing replaces them.
  function goTo(field) {
    const box = formRef.current.elements[field];
    box.closest('.field').scrollIntoView({ block: 'center' });
    box.focus({ preventScroll: true });
    box.select();
  }

  function showProblem(message, field) {
    setProblem({ message, field });
    if (field) formRef.current.elements[field].focus();
  }

  async function check(event) {
    event.preventDefault();
    if (!form.name.trim()) return showProblem('Please write the name of the medicine.', 'name');
    setChecking(true);
    setAnswer(null);
    setProblem({});
    try {
      const result = await getJson('/api/check', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (result.ok) setAnswer({ ...result, form });
      else showProblem(result.message, result.field);
    } catch {
      showProblem('We could not check this. Please see if the app is still running, and try again.');
    }
    setChecking(false);
  }

  return (
    <>
      <div className="top">
        <header className="wide">
          <p className="brand"><img src="/favicon.svg" alt="" width="40" height="40" /> Medicine Ping</p>
          <ListsLoaded />
        </header>
        <div className="wide intro">
          <div>
            <h1>Is this batch on the failed list?</h1>
            <p>Every month the government names the medicine batches that failed its tests. Type what is printed on your strip, and we look for it.</p>
          </div>
          <Strip form={form} active={active} />
        </div>
      </div>

      <main className="wide">
        <form ref={formRef} onSubmit={check} noValidate>
          {FIELDS.map(({ id, label, hint }) => (
            <div className={`field ${id}`} key={id}>
              <label htmlFor={id}>{label}</label>
              <p className="hint" id={`${id}-hint`}>{hint}</p>
              <input
                id={id}
                name={id}
                value={form[id]}
                onChange={event => change({ ...form, [id]: event.target.value })}
                onFocus={() => setActive(id)}
                onBlur={() => setActive('')}
                readOnly={checking}
                maxLength={200}
                autoComplete="off"
                spellCheck={false}
                aria-describedby={`${id}-hint ${id}-problem`}
                aria-invalid={problem.field === id}
              />
              <p className="problem" id={`${id}-problem`}>{problem.field === id && problem.message}</p>
            </div>
          ))}
          <div className="actions">
            <button type="submit" disabled={checking}>{checking ? 'Checking…' : 'Check this batch'}</button>
            <button type="button" className="quiet" onClick={() => change(SAMPLE)}>Fill in the sample</button>
            <p className="hint">Can't read something? Leave that box empty. We tell you if we need it.</p>
          </div>
          <p className="problem" role="alert">{!problem.field && problem.message}</p>
        </form>

        {answer && <Answer answer={answer} titleRef={titleRef} onAdd={goTo} />}
      </main>

      <footer className="wide">
        <p>The lists come from the public page of CDSCO, India's central drug office. Medicine Ping is a student project, not a government service. Nothing you type here is saved.</p>
      </footer>
    </>
  );
}
