// The dark upper part of every page.
export default function Intro({ title, text, children }) {
  return (
    <div className="intro">
      <div className="wide">
        <div>
          <h1 tabIndex={-1}>{title}</h1>
          <p>{text}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
