// The back of a strip. It shows what was typed, at the place where it is usually printed.
export default function Strip({ form, active }) {
  const place = (field, empty) => (
    <span className={`print ${field} ${form[field] ? '' : 'blank'} ${active === field ? 'active' : ''}`}>
      {form[field] || empty}
    </span>
  );

  return (
    <figure className="strip-picture">
      <div className="strip" aria-hidden="true">
        <div className="strip-main">
          <div className="pockets">{Array.from({ length: 8 }, (_, i) => <i key={i} />)}</div>
          {place('name', 'Medicine name')}
          <span>Each tablet contains: {place('ingredient', 'ingredient')}</span>
          <span>Mfd. by: {place('maker', 'maker')}</span>
        </div>
        <div className="strip-end">
          <span>B.No.</span>
          {place('batch', 'number')}
          <span>EXP.</span>
          {place('expiry', 'MM/YYYY')}
        </div>
      </div>
      <figcaption>Where to look. Your strip can look different.</figcaption>
    </figure>
  );
}
