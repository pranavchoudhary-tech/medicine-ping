const GOVERNMENT_PAGE = 'https://cdscoonline.gov.in/CDSCO/viewPublicNSQDrug';

// The sign is there so that the colour is never the only difference.
// There is no tick and no green, because "not on the list" doesn't mean that a medicine is good.
export const LOOKS = {
  failed: { title: 'On the failed list', sign: '!' },
  'detail missing': { title: 'One detail is missing', sign: '+' },
  'not sure': { title: 'Not sure', sign: '?' },
  removed: { title: 'No longer on the list', sign: '?' },
  'not on the list': { title: 'Not on the list', sign: '–' },
  "can't check": { title: "Can't check", sign: '…' },
  'no list': { title: "Can't check yet", sign: '…' },
};

// Shows which characters differ, because O and 0 look almost the same.
function marked(text, other, same) {
  if (same || text.length !== other.length) return text;
  return [...text].map((letter, i) => (letter.toUpperCase() === other[i].toUpperCase() ? letter : <mark key={i}>{letter}</mark>));
}

function Row({ label, mine, listed, same, help, code }) {
  const [sign, word] = same === true ? ['=', 'Same'] : same === false ? ['≠', 'Different'] : ['?', help || 'Not known'];
  return (
    <tr className={`${same === false ? 'different' : ''} ${code ? 'code' : ''}`}>
      <th scope="row">{label}</th>
      <td data-title="Your strip">{mine || (mine === null ? 'Not known' : 'Not typed')}</td>
      <td data-title="The list">{listed || 'Not given'}</td>
      <td><b aria-hidden="true">{sign}</b> {word}</td>
    </tr>
  );
}

export function Record({ record, form }) {
  const { same, missing } = record;
  const brand = record.brand && !/^\W*(na|nil)\W*$/i.test(record.brand) ? ` (${record.brand})` : '';
  return (
    <div className="record">
      {record.sample && <p className="sample">Sample data. This entry is made up and is not on the government's list.</p>}
      <table>
        <thead>
          <tr><th scope="col">Detail</th><th scope="col">Your strip</th><th scope="col">The list</th><th scope="col">Compared</th></tr>
        </thead>
        <tbody>
          <Row
            label="Batch number"
            mine={marked(form.batch, record.batch, same.batch)}
            listed={marked(record.batch, form.batch, same.batch)}
            same={same.batch}
            code
          />
          <Row
            label="Made by"
            mine={form.maker}
            listed={record.maker}
            same={same.maker}
            help={missing.includes('maker') && 'Add the maker'}
          />
          <Row
            label="Medicine"
            mine={[form.name, form.ingredient].filter(Boolean).join(', ')}
            listed={record.name + brand}
            same={same.medicine}
            help={missing.includes('ingredient') && 'Add the main ingredient'}
          />
          <Row label="Expiry" mine={form.expiry} listed={record.expiry} same={same.expiry} code />
        </tbody>
      </table>
      <dl>
        <div><dt>Why it failed</dt><dd>{record.reason || 'Not given'}</dd></div>
        <div><dt>Tested by</dt><dd>{record.lab || 'Not given'}</dd></div>
        <div><dt>Made in</dt><dd>{record.made || 'Not given'}</dd></div>
        <div><dt>On the list of</dt><dd>{record.list}</dd></div>
      </dl>
    </div>
  );
}

export default function Answer({ answer, titleRef, onAdd, children }) {
  const { title, sign } = LOOKS[answer.result];
  const [first, ...more] = answer.records;
  const missing = answer.result === 'detail missing' ? first.missing : [];
  return (
    <section className={`wide answer ${answer.result.replace(/\W+/g, '-')}`}>
      <div className="verdict">
        <span className="sign" aria-hidden="true">{sign}</span>
        <div>
          <h2 ref={titleRef} tabIndex={-1}>{missing.length > 1 ? 'Two details are missing' : title}</h2>
          <p>{answer.message}</p>
          {missing.map(box => (
            <button type="button" key={box} onClick={() => onAdd(box)}>
              {box === 'maker' ? 'Add the maker' : 'Add the main ingredient'}
            </button>
          ))}
          {answer.expired && <p className="expired">{answer.expired}</p>}
        </div>
      </div>
      {first && <Record record={first} form={answer.form} />}
      {more.length > 0 && (
        <details>
          <summary>{more.length === 1 ? '1 more entry like this' : `${more.length} more entries like this`}</summary>
          {more.map(record => <Record key={record.id} record={record} form={answer.form} />)}
        </details>
      )}
      <p className="checked">
        Checked against the lists from {answer.checked}. <a href={GOVERNMENT_PAGE} target="_blank" rel="noreferrer">Open the government page</a>
      </p>
      {children}
    </section>
  );
}
