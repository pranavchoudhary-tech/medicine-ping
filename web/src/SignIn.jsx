import { useState } from 'react';
import { ask, problemOf } from './api.js';
import Intro from './Intro.jsx';
import Strip, { Pile } from './Strip.jsx';

// One account is for one home. "draft" is a medicine that waits to be saved.
export default function SignIn({ draft, isNew = false, onDone }) {
  const [create, setCreate] = useState(isNew);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState({});

  function show(next) {
    setProblem(next);
    document.getElementById(next.field)?.focus();
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setProblem({});
    try {
      const home = await ask(create ? '/home' : '/home/sign-in', 'POST', { email, password, agree });
      onDone(home.email);
    } catch (error) {
      show(problemOf(error, 'We could not reach Medicine Ping. Please try again in a minute.'));
      setBusy(false);
    }
  }

  function turn() {
    setCreate(!create);
    setProblem({});
    document.querySelector('h1').focus();
  }

  let text = create
    ? 'One account is enough for the whole family. Everyone at home can use the same email and password.'
    : 'Then you see the medicines that you saved.';
  if (draft) text = `${draft.name} is not saved yet. What you typed is kept, and you go on with it after this.`;

  const box = (id, value, onChange, more) => (
    <>
      <input
        id={id}
        value={value}
        onChange={event => onChange(event.target.value)}
        readOnly={busy}
        maxLength={200}
        aria-describedby={`${id}-hint ${id}-problem`}
        aria-invalid={problem.field === id}
        {...more}
      />
      <p className="problem" id={`${id}-problem`}>{problem.field === id && problem.message}</p>
    </>
  );

  return (
    <>
      <Intro title={create ? 'Create an account for your home' : 'Sign in'} text={text}>
        {draft ? <Strip form={draft} saved /> : <Pile />}
      </Intro>
      <form className={`wide sheet account ${create ? 'create' : ''}`} onSubmit={submit} noValidate>
        <div>
          <div className="field">
            <label htmlFor="email">Email</label>
            {box('email', email, setEmail, { type: 'email', autoComplete: 'username', spellCheck: false })}
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <p className="hint" id="password-hint">
              {create
                ? "At least 15 characters. Three words are easy to remember. Write it down, because we can't send you a new one yet."
                : "Forgotten? We can't send you a new one yet."}
            </p>
            {box('password', password, setPassword, { type: visible ? 'text' : 'password', autoComplete: create ? 'new-password' : 'current-password' })}
          </div>
          <label className="tick">
            <input type="checkbox" checked={visible} onChange={() => setVisible(!visible)} /> Show the password
          </label>
        </div>

        {create && (
          <div className="promise">
            <h2>What we keep, and why</h2>
            <ul>
              <li><b>Your email</b>, so that you can sign in, and the day on which you agreed. Your password is kept in a form that nobody can read.</li>
              <li><b>The medicines that you save</b>: name, main ingredient, maker, batch number and expiry date. With them we show what expires, and what is on the government's failed list.</li>
            </ul>
            <p>Other homes can't see your list, and we never sell it. You can remove a medicine at any time.</p>
            <label className="tick">
              <input id="agree" type="checkbox" checked={agree} onChange={() => setAgree(!agree)} aria-describedby="agree-problem" />
              I am 18 or older, and I agree to this.
            </label>
            <p className="problem" id="agree-problem">{problem.field === 'agree' && problem.message}</p>
          </div>
        )}

        <div className="actions">
          <button type="submit" disabled={busy}>{busy ? 'One moment…' : create ? 'Create account' : 'Sign in'}</button>
          <button type="button" className="quiet" onClick={turn}>{create ? 'I have an account' : 'I am new here'}</button>
        </div>
        <p className="problem" role="alert">{!problem.field && problem.message}</p>
      </form>
    </>
  );
}
