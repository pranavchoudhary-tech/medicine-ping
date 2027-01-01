import { useEffect, useRef, useState } from 'react';
import { ask } from './api.js';
import { sendDue, turnOff } from './browser.js';
import Check from './Check.jsx';
import { EMPTY, goTo } from './Form.jsx';
import Intro from './Intro.jsx';
import Medicines from './Medicines.jsx';
import Save from './Save.jsx';
import SignIn from './SignIn.jsx';

// The page is the part after # in the address, like #change/12, so the back button works. A ping opens #medicines/12.
function useAddress() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const read = () => setHash(location.hash);
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  return hash.slice(1).split('/');
}

export default function App() {
  const [address, id, box] = useAddress();
  const [email, setEmail] = useState(); // undefined means that we don't know yet, null that nobody is signed in
  const [medicines, setMedicines] = useState();
  const [failed, setFailed] = useState(false);
  const [draft, setDraft] = useState(EMPTY); // shared by the check and a new medicine, so nobody types twice
  const [saveNow, setSaveNow] = useState(false);
  const [saved, setSaved] = useState(null);
  const loads = useRef(0);
  const opened = useRef(false);

  const waiting = email === undefined && !failed;
  const page = address || (waiting ? 'start' : email ? 'medicines' : 'check');
  const medicine = medicines?.find(one => String(one.id) === id);

  // Who is signed in, and what they saved. A slow old answer never replaces a newer one.
  async function load() {
    const turn = ++loads.current;
    try {
      const home = await ask('/home');
      const list = home.email ? (await ask('/medicines')).medicines : undefined;
      if (turn !== loads.current) return list;
      setEmail(home.email);
      setMedicines(list);
      setFailed(false);
      return list;
    } catch {
      if (turn === loads.current) setFailed(true);
    }
  }

  useEffect(() => {
    load();
    if (address !== 'add') setSaveNow(false);
    if (address !== 'medicines') setSaved(null);
  }, [address, id]);

  // A new page starts at its title, also for a screen reader.
  useEffect(() => {
    if (waiting) return;
    const title = document.querySelector('h1');
    document.title = `${title.textContent} | Medicine Ping`;
    if (opened.current && !goTo(box) && !(page === 'medicines' && id)) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      title.focus({ preventScroll: true });
    }
    opened.current = true;
  }, [page, id, box, email, waiting]);

  function onSignIn(newEmail) {
    setEmail(newEmail);
    load();
  }

  // From the answer of a check, with the same details.
  function saveChecked() {
    setSaveNow(true);
    location.hash = 'add';
  }

  function onSaved(newId) {
    if (page === 'add') setDraft(EMPTY);
    setMedicines(undefined); // the old list doesn't have it yet
    setSaved(newId);
    sendDue();
    location.replace('#medicines');
  }

  function onSignedOut() {
    setEmail(null);
  }

  async function signOut() {
    await turnOff(); // the next person at this browser must not get our pings
    await ask('/home/sign-out', 'POST');
    setEmail(null);
    setMedicines(undefined);
    setDraft(EMPTY);
    location.hash = 'check';
  }

  const forSave = {
    email,
    onSaved,
    onSignIn,
    onSignedOut,
    getNewest: async wanted => (await load())?.find(one => one.id === wanted),
  };

  function show() {
    if (page === 'start') return <Intro title="Medicine Ping" />;
    if (page === 'check') return <Check form={draft} setForm={setDraft} onSave={saveChecked} />;
    if (page === 'add' && !waiting) return <Save key="add" {...forSave} draft={draft} setDraft={setDraft} saveNow={saveNow} />;
    if (page === 'change' && medicine) return <Save key={id} {...forSave} medicine={medicine} />;
    if (email === null) return <SignIn onDone={onSignIn} />;
    return (
      <Medicines
        medicines={medicines}
        failed={failed}
        saved={saved}
        opened={Number(id)}
        email={email}
        onReload={load}
        onSignedOut={onSignedOut}
        signOut={signOut}
      />
    );
  }

  return (
    <>
      <header>
        <div className="wide">
          <a className="brand" href="#check"><img src="/favicon.svg" alt="" width="40" height="40" /> Medicine Ping</a>
          <nav>
            <a href="#check" aria-current={page === 'check' ? 'page' : undefined}>Check a batch</a>
            <a href="#medicines" aria-current={['check', 'start'].includes(page) ? undefined : 'page'}>My medicines</a>
          </nav>
        </div>
      </header>
      <main>{show()}</main>
      <footer className="wide">
        <p>The lists come from the public page of CDSCO, India's central drug office. Medicine Ping is a student project, not a government service. A check saves nothing. Only the medicines in "My medicines" are kept.</p>
      </footer>
    </>
  );
}
