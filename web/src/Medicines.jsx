import { Fragment, useEffect, useRef, useState } from 'react';
import { LOOKS, Record } from './Answer.jsx';
import { ask } from './api.js';
import { lookUp } from './browser.js';
import { EMPTY, inWords } from './Form.jsx';
import Intro from './Intro.jsx';
import Pings from './Pings.jsx';
import Strip from './Strip.jsx';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

// The line under the title. The server puts what needs a look first.
function summary(medicines) {
  const count = medicines.length;
  const look = medicines.filter(({ advice, answer }) => advice || answer.result !== 'not on the list').length;
  if (!count) return 'No medicines yet. Add your first one.';
  if (count === 1) return look ? '1 medicine, and it needs a look.' : '1 medicine.';
  if (!look) return `${count} medicines. What expires first is on top.`;
  if (look === count) return `${count} medicines, and all of them need a look.`;
  return `${count} medicines. The first ${look === 1 ? 'one needs' : `${look} need`} a look.`;
}

// The expiry month as a leaf of a wall calendar.
function Leaf({ expiry, look }) {
  const [month, year] = expiry?.split('/') || [];
  return (
    <span className={`leaf ${look ? 'look' : ''}`} aria-hidden="true">
      <b>{month ? MONTHS[month - 1] : '?'}</b>
      {year || '––––'}
    </span>
  );
}

function Medicine({ medicine, isNew, pingsOn, onRemove }) {
  const { id, batch, expiry, expires, advice, ping, answer } = medicine;
  const { title, sign } = LOOKS[answer.result];
  const missing = answer.result === 'detail missing' ? answer.records[0].missing : [];
  const add = [...(batch ? missing : ['batch']), ...(expiry ? [] : ['expiry'])];

  return (
    <li className={`medicine ${answer.result.replace(/\W+/g, '-')} ${isNew ? 'new' : ''}`} id={`medicine-${id}`}>
      <Strip form={medicine} saved />
      <div className="facts">
        <div className="fact">
          <Leaf expiry={expiry} look={expiry && advice} />
          <div>
            <p><b>{expires}</b></p>
            {advice && <p>{advice}</p>}
            {pingsOn && ping && !advice && <p>You get a ping on {ping.day}.</p>}
          </div>
        </div>
        <div className="fact">
          <span className="sign" aria-hidden="true">{sign}</span>
          <div>
            <p><b>{title}</b></p>
            <p>{answer.message}</p>
          </div>
        </div>
        <div className="actions">
          {add.length > 0 && <a className="button" href={`#change/${id}/${add[0]}`}>Add {inWords(add)}</a>}
          <a href={`#change/${id}`}>Correct</a>
          <button type="button" className="plain" onClick={() => onRemove(medicine)}>Remove</button>
        </div>
      </div>
      {answer.records.length > 0 && (
        <details>
          <summary>Compare it with the list</summary>
          {answer.records.map(record => <Record key={record.id} record={record} form={medicine} />)}
        </details>
      )}
    </li>
  );
}

// "saved" was saved just now, and "opened" was opened from a ping. The page starts at that medicine.
export default function Medicines({ medicines, failed, saved, opened, email, onReload, onSignedOut, signOut }) {
  const [notice, setNotice] = useState('');
  const [pings, setPings] = useState(); // on, off, blocked or impossible. Undefined while we don't know
  const [early, setEarly] = useState(false);
  const [removing, setRemoving] = useState(null);
  const dialogRef = useRef(null);
  const wanted = medicines?.find(medicine => medicine.id === (saved ?? opened));

  // People who have no pings yet see that box right after the first medicine, the others at the end.
  useEffect(() => {
    lookUp().then(state => {
      setPings(state);
      setEarly(state === 'off');
    }, () => {});
  }, []);

  useEffect(() => {
    if (!wanted) return;
    if (saved) setNotice(`${wanted.name} is saved.`);
    const card = document.getElementById(`medicine-${wanted.id}`);
    card.scrollIntoView({ block: 'center' });
    card.querySelector('h2').focus({ preventScroll: true });
  }, [wanted?.id]);

  function askFirst(medicine) {
    setRemoving(medicine);
    dialogRef.current.showModal();
  }

  async function remove() {
    dialogRef.current.close();
    try {
      await ask(`/medicines/${removing.id}`, 'DELETE');
      setNotice(`${removing.name} is removed.`);
    } catch (error) {
      if (error.status === 401) return onSignedOut();
      setNotice(error.status === 404 ? `${removing.name} was removed already.` : `${removing.name} is not removed. Please try again.`);
    }
    document.querySelector('h1').focus();
    onReload();
  }

  async function leave() {
    try {
      await signOut();
    } catch {
      setNotice('You are still signed in. Please try again.');
    }
  }

  let text = failed ? '' : 'Looking up your medicines…';
  if (medicines) text = summary(medicines);
  const checked = medicines?.[0]?.answer.checked;

  return (
    <>
      <Intro title="My medicines" text={<>{text} {checked && <span className="lists">Checked against the government lists from {checked}.</span>}</>}>
        {medicines?.length > 0 && <a className="button light" href="#add">Add a medicine</a>}
      </Intro>
      <div className="wide sheet">
        <p className="notice" role="status">{notice}</p>
        {failed && (
          <div className="box">
            <p>We could not load your medicines. Please try again.</p>
            <button type="button" onClick={onReload}>Try again</button>
          </div>
        )}
        {medicines?.length === 0 && (
          <div className="box first">
            <div>
              <p>Take a strip and type what is printed on it. Then you see here when it expires, and if its batch is on the government's failed list.</p>
              <a className="button" href="#add">Add your first medicine</a>
            </div>
            <Strip form={EMPTY} />
          </div>
        )}
        {medicines?.length > 0 && (
          <ul className="medicines">
            {medicines.map((medicine, i) => (
              <Fragment key={medicine.id}>
                <Medicine medicine={medicine} isNew={medicine === wanted} pingsOn={pings === 'on'} onRemove={askFirst} />
                {pings && i === (early ? 0 : medicines.length - 1) && (
                  <Pings state={pings} setState={setPings} medicines={medicines} onSignedOut={onSignedOut} />
                )}
              </Fragment>
            ))}
          </ul>
        )}
        {email && <p className="note">Signed in as {email}. <button type="button" className="plain" onClick={leave}>Sign out</button></p>}
      </div>
      <dialog ref={dialogRef} aria-labelledby="question">
        <h2 id="question">Remove {removing?.name}?</h2>
        <p>It is deleted from your list, and you can't get it back.</p>
        <div className="actions">
          <button type="button" className="quiet" onClick={() => dialogRef.current.close()}>Keep it</button>
          <button type="button" onClick={remove}>Yes, remove it</button>
        </div>
      </dialog>
    </>
  );
}
