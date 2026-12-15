// Renders a page's approved copy sections (content/<key>.json) in their array
// order: body prose, item lists as Points, steps as an ordered list, a real
// table where the copy carries one, and the FAQ as one section of details.
// The last "closing" section gets the band and one action back to the tool.
import { Section, Points, type Point } from "@/components/Layout";
import { DerivedPicture } from "@/components/site/DerivedPicture";
import type { ReactNode } from "react";

type Item = { title?: string; body?: string };
type Step = { title?: string; body?: string };
type TableBlock = { caption?: string; columns?: string[]; rows?: { cells: string[] }[]; lastCheckedAt?: string };
type SectionImage = { src: string; alt: string; credit?: string; sourceUrl?: string };
type CopySection = { id: string; title?: string; body?: string; items?: Item[]; steps?: Step[]; table?: TableBlock; image?: SectionImage };
type Faq = { question: string; answer: string };

/** Copy may carry plain markdown links ([text](href)) and bold (**text**); render them as real anchors and strong text. */
export function renderCopy(s: string | undefined): ReactNode | undefined {
  if (!s) return undefined;
  const parts: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) parts.push(s.slice(last, m.index));
    parts.push(
      m[1] !== undefined
        ? <strong key={k++}>{m[1]}</strong>
        : <a key={k++} href={m[3]}>{m[2]}</a>,
    );
    last = m.index + m[0].length;
  }
  if (last < s.length) parts.push(s.slice(last));
  return parts.length > 0 ? <>{parts}</> : s;
}

/**
 * A section body may carry paragraphs separated by blank lines, and a list of
 * "- " bullet lines; render those as real paragraphs and a real list instead
 * of one run-on paragraph with literal markup.
 */
export function renderCopyBody(s: string | undefined): ReactNode | undefined {
  if (!s) return undefined;
  const blocks = s.split(/\n\n+/);
  let k = 0;
  return blocks.map((block) => {
    const lines = block.split("\n").filter((line) => line.trim().length > 0);
    if (lines.length > 0 && lines.every((line) => line.trim().startsWith("- "))) {
      return (
        <ul key={k++}>
          {lines.map((line, i) => <li key={i}>{renderCopy(line.trim().slice(2))}</li>)}
        </ul>
      );
    }
    return <p key={k++}>{renderCopy(block.trim())}</p>;
  });
}

const words = (s?: string): ReactNode => (s ? renderCopy(s) : undefined);

/** A section's own approved photo, rendered as evidence: the picture under the
 *  words it proves, with its credit line and a link to the source. */
function ContentFigure({ image }: { image: SectionImage }) {
  return (
    <figure className="media-figure">
      <DerivedPicture src={image.src} alt={image.alt} sizes="(max-width: 700px) 92vw, 680px" />
      <figcaption>
        {image.credit ? (
          <>
            {image.credit}
            {image.sourceUrl ? (
              <>
                {" · "}
                <a href={image.sourceUrl}>source</a>
              </>
            ) : null}
          </>
        ) : null}
      </figcaption>
    </figure>
  );
}

export function PageSections({
  sections,
  faq,
  closingAction,
  toolNode,
  media,
  asides,
}: {
  sections: readonly CopySection[];
  faq?: readonly Faq[];
  closingAction: ReactNode;
  /** Rendered in place of the "tool" section's body: the page's live tool. */
  toolNode?: ReactNode;
  /** Extra evidence (a figure drawn in code) for sections named by id. */
  media?: Readonly<Record<string, ReactNode>>;
  /** Sections whose evidence sits beside the prose in the kit's aside slot. */
  asides?: Readonly<Record<string, ReactNode>>;
}) {
  const blocks = sections.map((s) => {
    const points: Point[] | undefined = s.items?.map((item, i) => ({
      key: `${s.id}-${i}`,
      title: words(item.title),
      text: words(item.body),
    }));
    const table = s.table;
    return (
      <Section key={s.id} id={s.id} title={words(s.title)} band={s.id === "closing"} aside={asides?.[s.id]}>
        {s.id === "tool" && toolNode ? toolNode : s.body ? renderCopyBody(s.body) : null}
        {points ? <Points items={points} /> : null}
        {media?.[s.id] ?? (s.image ? <ContentFigure image={s.image} /> : null)}
        {s.steps?.length ? (
          <Points
            ordered
            className="steps"
            items={s.steps.map((step, i) => ({
              key: `${s.id}-step-${i}`,
              title: step.title ? words(step.title) : undefined,
              text: renderCopy(step.body ?? (typeof step === "string" ? step : "")),
            }))}
          />
        ) : null}
        {table ? (
          <div className="table-wrap">
            <table>
              {table.caption ? <caption>{table.caption}</caption> : null}
              {table.columns?.length ? (
                <thead>
                  <tr>{table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr>
                </thead>
              ) : null}
              <tbody>
                {table.rows?.map((row, i) => (
                  <tr key={`${s.id}-row-${i}`}>{row.cells.map((cell, j) => <td key={j}>{renderCopy(cell)}</td>)}</tr>
                ))}
              </tbody>
            </table>
            {table.lastCheckedAt ? (
              <p className="table-note">
                Prices and limits checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.
              </p>
            ) : null}
          </div>
        ) : null}
        {s.id === "closing" ? <div className="ss-closing-action">{closingAction}</div> : null}
      </Section>
    );
  });
  // The "closing" section is the page's last word, so it renders after the
  // FAQ: a visitor convinced by the page ends one click from the tool.
  const mains = blocks.filter((b) => b.key !== "closing");
  const closing = blocks.find((b) => b.key === "closing");
  const questions = faq?.length ? (
    <Section id="faq" title="Frequently asked questions">
      <div className="faq">
        {faq.map((q, i) => (
          <details key={i} id={`faq-${i + 1}`}>
            <summary>{q.question}</summary>
            <p>{renderCopy(q.answer)}</p>
          </details>
        ))}
      </div>
    </Section>
  ) : null;
  return (
    <>
      {mains}
      {questions}
      {closing}
    </>
  );
}
