import { useEffect, useRef, useState } from 'react';
import Answer from './Answer.jsx';
import { ask, problemOf } from './api.js';
import Form, { goTo } from './Form.jsx';

const SAMPLE = { name: 'Demo Tablet 40', ingredient: 'Demozole', maker: 'Sample Pharma', batch: 'DEMO123', expiry: '12/2027' };

function ListsLoaded() {
  const [text, setText] = useState('Looking up the government lists…');
  useEffect(() => {
    ask('/lists')
      .then(({ checked }) => setText(checked ? `Government lists from ${checked}` : 'No government list is loaded yet'))
      .catch(() => setText('We could not look up the government lists'));
  }, []);
  return <span className="lists">{text}</span>;
}

// Checks a batch without saving anything. It works without an account.
export default function Check({ form, setForm, onSave }) {
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [problem, setProblem] = useState({});
  const titleRef = useRef(null);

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

  async function check() {
    setBusy(true);
    setAnswer(null);
    setProblem({});
    try {
      setAnswer({ ...(await ask('/check', 'POST', form)), form });
    } catch (error) {
      setProblem(problemOf(error, 'We could not check this. Please try again in a minute.'));
    }
    setBusy(false);
  }

  return (
    <>
      <Form
        title="Is this batch on the failed list?"
        text={<>Every month the government names the medicine batches that failed its tests. Type what is printed on your strip, and we look for it. <ListsLoaded /></>}
        form={form}
        onChange={change}
        onSubmit={check}
        busy={busy}
        problem={problem}
      >
        <div className="actions">
          <button type="submit" disabled={busy}>{busy ? 'Checking…' : 'Check this batch'}</button>
          <button type="button" className="quiet" onClick={() => change(SAMPLE)}>Fill in the sample</button>
          <p className="hint">Can't read something? Leave that box empty. We tell you if we need it.</p>
        </div>
      </Form>
      {answer && (
        <Answer answer={answer} titleRef={titleRef} onAdd={goTo}>
          <div className="keep">
            <p>Save it once, and you see its expiry date and the newest list result each time you open Medicine Ping.</p>
            <button type="button" onClick={onSave}>Save to my medicines</button>
          </div>
        </Answer>
      )}
    </>
  );
}
