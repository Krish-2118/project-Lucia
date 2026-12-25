import { legalEmail, legalUpdated, type LegalText as Text } from "@/content/legal";

/** The body of /privacy and /terms: the date, the sections, and how to reach us. */
export function LegalText({ text }: { text: Text }) {
  return (
    <>
      <p>Last updated: {legalUpdated}</p>
      {text.sections.map(({ heading, body, list }) => (
        <section key={heading}>
          <h2>{heading}</h2>
          {body.map((line) => <p key={line}>{line}</p>)}
          {list && <ul className="info-points">{list.map((item) => <li key={item}>{item}</li>)}</ul>}
        </section>
      ))}
      <section>
        <h2>Contact</h2>
        <p>Questions or requests: <a href={`mailto:${legalEmail}`}>{legalEmail}</a></p>
      </section>
    </>
  );
}
