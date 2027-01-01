import { useEffect, useRef, useState } from 'react';
import { problemOf } from './api.js';
import { sendTest, turnOff, turnOn } from './browser.js';

const TEXTS = {
  off: [
    'Get a ping before a medicine expires',
    'You get one when its last month starts, and one when it has expired. It comes to this phone or computer, also when this page is closed.',
  ],
  on: ['Pings are on in this browser', "You get one when a medicine's last month starts, and one when it has expired."],
  blocked: [
    'Pings are blocked in this browser',
    'To get them, tap the sign next to the address of this page and allow notifications. Then load the page again. Until then, you see only here what expires.',
  ],
  impossible: ["This browser can't show pings", 'Chrome, Edge, Firefox and Safari can. What expires always shows here, too.'],
};

const EXAMPLE = {
  name: 'Demo Syrup',
  ping: { day: '1 January 2027', text: 'Expires on 31 January 2027. If you still need it, please ask your chemist for a new one.' },
};

// How a ping will look on a phone, with one of the medicines of this home.
const Phone = ({ medicine: { name, ping } }) => (
  <div className="lock-screen" aria-hidden="true">
    <b className="day">{ping.day}</b>
    <div className="ping">
      <img src="/favicon.svg" alt="" width="44" height="44" />
      <div>
        <b>{name}</b>
        <p>{ping.text}</p>
      </div>
    </div>
  </div>
);

// Turns the pings on and off in this browser. "state" is off, on, blocked or impossible.
export default function Pings({ state, setState, medicines, onSignedOut }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const titleRef = useRef(null);
  const before = useRef(state);
  const [title, text] = TEXTS[state];

  // The buttons change with the state, so a screen reader goes on at the new title.
  useEffect(() => {
    if (before.current !== state) titleRef.current.focus({ preventScroll: true });
    before.current = state;
  }, [state]);

  // A button that is really disabled loses the focus, so a busy one only ignores the tap.
  async function run(job, done, otherwise) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const next = await job();
      setState(next);
      setMessage(done[next] || '');
    } catch (error) {
      if (error.status === 401) return onSignedOut();
      if (error.status === 404) setState('off');
      setMessage(problemOf(error, otherwise).message);
    }
    setBusy(false);
  }

  const start = () =>
    run(
      () => turnOn(setMessage),
      { off: 'Pings stay off until you choose "Allow" in your browser.' },
      'Pings could not be turned on. Please try again, or open Medicine Ping in Chrome, Edge, Firefox or Safari.',
    );
  const stop = () => run(turnOff, {}, 'Pings are still on. Please try again.');
  const test = () =>
    run(
      sendTest,
      { on: 'The test ping is on its way. If nothing comes, look in the settings of your phone or computer: this browser must be allowed to show notifications, and Do Not Disturb must be off.' },
      'The ping could not be sent. Please try again, or turn pings off and on.',
    );

  return (
    <li className={`box pings ${state}`}>
      {state === 'off' && <Phone medicine={medicines.find(medicine => medicine.ping) || EXAMPLE} />}
      <div>
        <h2 ref={titleRef} tabIndex={-1}>{title}</h2>
        <p>{text}</p>
        {state === 'off' && <button type="button" onClick={start} aria-disabled={busy}>{busy ? 'One moment…' : 'Turn on pings'}</button>}
        {state === 'on' && (
          <div className="actions">
            <button type="button" onClick={test} aria-disabled={busy}>Send a test ping</button>
            <button type="button" className="quiet" onClick={stop} aria-disabled={busy}>Turn off</button>
          </div>
        )}
        <p className="message" role="status">{message}</p>
        {state === 'off' && (
          <p className="hint">
            For this we keep an address from the maker of your browser, such as Google or Apple, until you turn pings off
            or sign out. We also keep the day of each ping. Nobody on the way can read a ping, but it can show on your
            locked screen.
          </p>
        )}
      </div>
    </li>
  );
}
