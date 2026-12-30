import { useEffect, useState } from 'react';
import Intro from './Intro.jsx';
import Strip from './Strip.jsx';

const BOXES = [
  { id: 'name', label: 'Medicine name', hint: 'The big name on the strip' },
  { id: 'ingredient', label: 'Main ingredient', hint: 'In the small print, like Paracetamol' },
  { id: 'maker', label: 'Made by', hint: 'After "Mfd. by", not "Marketed by"' },
  { id: 'batch', label: 'Batch number', hint: 'After "B.No." or "Batch"' },
  { id: 'expiry', label: 'Expiry', hint: 'Month and year, like 03/2027' },
];
export const EMPTY = { name: '', ingredient: '', maker: '', batch: '', expiry: '' };

const NAMES = { ingredient: 'main ingredient', maker: 'maker', batch: 'batch number', expiry: 'expiry date' };
export const inWords = boxes => new Intl.ListFormat('en-GB').format(boxes.map(box => `the ${NAMES[box]}`));

// Words like "NA" get selected, so typing replaces them.
// The box can be missing, for example when the sign-in page is open instead of the form.
export function goTo(box) {
  const input = document.getElementById(box);
  const field = input?.closest('.field');
  if (!field) return false;
  field.scrollIntoView({ block: 'center' });
  input.focus({ preventScroll: true });
  input.select();
  return true;
}

// The five boxes, and a strip that fills up while you type.
// problem.field is the box with the problem, or a list of boxes that are empty.
export default function Form({ title, text, form, onChange, onSubmit, busy, problem, children }) {
  const [active, setActive] = useState('');
  const wrong = [problem.field ?? []].flat();

  useEffect(() => {
    if (typeof problem.field === 'string') goTo(problem.field);
  }, [problem]);

  function submit(event) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <>
      <Intro title={title} text={text}>
        <Strip form={form} active={active} />
      </Intro>
      <form className="wide sheet boxes" onSubmit={submit} noValidate>
        {BOXES.map(({ id, label, hint }) => (
          <div className={`field ${id}`} key={id}>
            <label htmlFor={id}>{label}</label>
            <p className="hint" id={`${id}-hint`}>{hint}</p>
            <input
              id={id}
              value={form[id]}
              onChange={event => onChange({ ...form, [id]: event.target.value })}
              onFocus={() => setActive(id)}
              onBlur={() => setActive('')}
              readOnly={busy}
              maxLength={200}
              autoComplete="off"
              spellCheck={false}
              aria-describedby={`${id}-hint ${id}-problem`}
              aria-invalid={wrong.includes(id)}
            />
            <p className="problem" id={`${id}-problem`}>{wrong.includes(id) && problem.message}</p>
          </div>
        ))}
        {children}
        <p className="problem" role="alert">{!wrong.length && problem.message}</p>
      </form>
    </>
  );
}
