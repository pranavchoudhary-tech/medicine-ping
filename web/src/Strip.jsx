const Pockets = () => <div className="pockets">{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</div>;

// Only for the eye, where there is no medicine to show yet.
export const Pile = () => (
  <div className="pile" aria-hidden="true">
    {[1, 2, 3].map(number => (
      <div className="strip" key={number}>
        <div className="strip-main"><Pockets /></div>
        <div className="strip-end" />
      </div>
    ))}
  </div>
);

// The back of a strip, with each detail at the place where it is usually printed.
// Next to the form it is only a picture. A saved medicine is shown as its own strip.
export default function Strip({ form, active, saved }) {
  const cut = saved && !form.batch && !form.expiry;
  const place = (field, empty) => (
    <span className={`print ${field} ${form[field] ? '' : 'blank'} ${active === field ? 'active' : ''}`}>
      {form[field] || (saved ? 'not known' : empty)}
    </span>
  );

  const strip = (
    <div className={`strip ${cut ? 'cut' : ''}`} aria-hidden={!saved}>
      <div className="strip-main">
        <Pockets />
        {saved ? <h2 className="print name" tabIndex={-1}>{form.name}</h2> : place('name', 'Medicine name')}
        <span>{saved ? 'Contains' : 'Each tablet contains'}: {place('ingredient', 'ingredient')}</span>
        <span>Mfd. by: {place('maker', 'maker')}</span>
      </div>
      <div className="strip-end">
        <span>B.No.</span>
        {place('batch', 'number')}
        <span>EXP.</span>
        {place('expiry', 'MM/YYYY')}
      </div>
    </div>
  );
  if (saved) return strip;

  return (
    <figure className="strip-picture">
      {strip}
      <figcaption>Where to look. Your strip can look different.</figcaption>
    </figure>
  );
}
