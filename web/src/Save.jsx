import { useEffect, useRef, useState } from 'react';
import { ask, problemOf } from './api.js';
import Form, { EMPTY, inWords } from './Form.jsx';
import SignIn from './SignIn.jsx';

const boxesOf = medicine => Object.fromEntries(Object.keys(EMPTY).map(box => [box, medicine[box] ?? '']));
const unknownIn = medicine => Object.keys(EMPTY).filter(box => medicine[box] === null);

// A new medicine, or a correction of a saved one.
// It stays open behind the sign-in page, so what was typed is not lost when a sign-in ends in the middle.
export default function Save({ email, medicine, draft, setDraft, saveNow, onSaved, onSignIn, onSignedOut, getNewest }) {
  const [correction, setCorrection] = useState(() => medicine && boxesOf(medicine));
  const [version, setVersion] = useState(medicine?.version);
  const [unknown, setUnknown] = useState(() => (medicine ? unknownIn(medicine) : [])); // boxes that nobody could read
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState({});
  const requestId = useRef(null);
  const form = medicine ? correction : draft;

  useEffect(() => {
    if (email && saveNow) save(unknown);
  }, [email]);

  function change(next) {
    (medicine ? setCorrection : setDraft)(next);
    setProblem({});
    requestId.current = null;
  }

  async function save(notKnown) {
    // The same details keep the same ID, so tapping Save again after a lost reply can't make a second medicine.
    requestId.current ??= crypto.randomUUID();
    const details = { ...form };
    for (const box of notKnown) if (!details[box].trim()) details[box] = null;

    setUnknown(notKnown);
    setBusy(true);
    setProblem({});
    try {
      const { id } = medicine
        ? await ask(`/medicines/${medicine.id}`, 'PUT', { ...details, version })
        : await ask('/medicines', 'POST', { ...details, requestId: requestId.current });
      return onSaved(id);
    } catch (error) {
      if (error.status === 401) onSignedOut();
      else if (error.status === 409) await showNewest(error.message);
      else if (error.status === 404) setProblem({ message: 'This medicine is no longer in your list.' });
      else setProblem(problemOf(error, 'Not saved. Please try again.'));
    }
    setBusy(false);
  }

  // Another phone was faster, so the correction starts again from what is saved now.
  async function showNewest(message) {
    const newest = await getNewest(medicine.id);
    if (!newest) return setProblem({ message: 'Not saved. Please try again.' });
    setCorrection(boxesOf(newest));
    setVersion(newest.version);
    setUnknown(unknownIn(newest));
    setProblem({ message });
  }

  if (!email) return <SignIn draft={form.name && form} isNew={saveNow} onDone={onSignIn} />;

  const empty = Array.isArray(problem.field) && problem.field;
  return (
    <Form
      title={medicine ? 'Correct this medicine' : 'Add a medicine'}
      text={medicine
        ? 'Change what is wrong, or add what was missing. We check it against the government lists again at once.'
        : 'Type what is printed on the strip. You see its expiry date, and if its batch is on the failed list.'}
      form={form}
      onChange={change}
      onSubmit={() => save(unknown)}
      busy={busy}
      problem={problem}
    >
      {empty && (
        <div className="question" role="alert">
          <p>
            <b>You can't read {inWords(empty)}?</b> Look at the rest of the strip, the box and its QR code, or the bill
            from that purchase, or ask your chemist. You can also add {empty.length > 1 ? 'them' : 'it'} later.
          </p>
          <button type="button" className="quiet" onClick={() => save([...unknown, ...empty])}>
            Save without {empty.length > 1 ? 'them' : 'it'}
          </button>
        </div>
      )}
      <div className="actions">
        <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <a href="#medicines">Back to my medicines</a>
      </div>
    </Form>
  );
}
