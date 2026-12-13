import { renderCopy } from "./SectionBody";
import { RedesignTool } from "./RedesignTool";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { interiorStyles } from "@/lib/redesign-engine";
import { uiStringsFor } from "@/lib/ui-strings";
import { Closing, Faq, Section } from "@/components/Layout";
import type { ReactNode } from "react";
import type { NativeRouteProps } from "./registry";

/** The home page's approved composition (「刷到一半的房间」): the tool card
 *  first, then the sections as the comp draws them — steps beside the visitor's
 *  own photo moment, three band cards for the free preview, the paint-chip rack
 *  for styles, prose in a 7/5 row, the price table, the exterior photo, and the
 *  one closing action back to the tool. Sections render in the content array's
 *  order; the composition dispatches on each id and leaves unknown ids to the
 *  generic prose block, so the owner can reorder without touching this file. */

type CopyImage = { src: string; alt: string; credit?: string; sourceUrl?: string };
type CopySection = {
  id: string;
  title?: string;
  body?: string;
  steps?: { title?: string; body?: string; image?: CopyImage }[];
  items?: { title?: string; body?: string }[];
  table?: { caption?: string; columns: string[]; rows: { cells: string[] }[]; lastCheckedAt?: string };
  image?: CopyImage;
};

const styleName = (label: string) => label.split(" — ")[0].trim();

function Photo({ image }: { image: CopyImage }) {
  return (
    <figure className="photo-blend">
      <img src={image.src} alt={image.alt} loading="lazy" />
      <figcaption>
        {image.alt}
        {image.credit ? <> — {image.credit}</> : null}
      </figcaption>
    </figure>
  );
}

function Steps({ steps }: { steps: NonNullable<CopySection["steps"]> }) {
  return (
    <ol className="steps-list">
      {steps.map((st, i) => (
        <li key={i}>
          <strong className="steps-title">{st.title}</strong>
          {st.body ? <p>{st.body}</p> : null}
        </li>
      ))}
    </ol>
  );
}

export function HomePage({ content }: NativeRouteProps) {
  const t = uiStringsFor("en");
  const sections = content.sections as unknown as CopySection[];
  const living = sections.find((s) => s.id === "living-room-design");
  const livingAside: ReactNode = living ? (
    <div>
      {living.title ? <h3>{living.title}</h3> : null}
      {living.body ? <p>{renderCopy(living.body)}</p> : null}
    </div>
  ) : undefined;

  return (
    <>
      <SiteHeader />
      <main>
        <section className="first wrap" id="tool">
          <h1 className="tool-title">{content.h1}</h1>
          <div className="tool-slot">
            <RedesignTool toolId="interior" styles={interiorStyles} strings={t} offer={null} />
          </div>
          <p className="tool-intro">{renderCopy(content.heroText)}</p>
        </section>
        {sections.map((s) => {
          switch (s.id) {
            case "how-it-works": {
              const shot = s.steps?.find((st) => st.image)?.image;
              return (
                <Section key={s.id} id={s.id} title={s.title} aside={shot ? <Photo image={shot} /> : undefined}>
                  {s.body ? <p>{renderCopy(s.body)}</p> : null}
                  {s.steps ? <Steps steps={s.steps} /> : null}
                </Section>
              );
            }
            case "free-preview":
              return (
                <Section key={s.id} id={s.id} title={s.title}>
                  {s.body ? <p>{renderCopy(s.body)}</p> : null}
                  <div className="band-cards">
                    {(s.items ?? []).slice(0, 3).map((it, i) => (
                      <div className="band-card" key={i}>
                        {it.title ? <h3>{it.title}</h3> : null}
                        {it.body ? <p>{it.body}</p> : null}
                      </div>
                    ))}
                  </div>
                </Section>
              );
            case "styles-you-can-try": {
              const items = s.items ?? [];
              return (
                <Section key={s.id} id={s.id} title={s.title}>
                  {s.body ? <p>{renderCopy(s.body)}</p> : null}
                  <div className="paint-cards">
                    {items.map((it, i) => {
                      const st = interiorStyles[i];
                      return (
                        <a
                          className="paint-card"
                          key={i}
                          href={st ? `/redesign-room/?style=${st.value}` : "/redesign-room/"}
                        >
                          {st ? (
                            <span
                              className="paint-swatch"
                              style={{ background: (st as { chip?: string }).chip ?? "#DDD8CC" }}
                              aria-hidden="true"
                            />
                          ) : null}
                          <h3>{st ? styleName(st.label) : it.title}</h3>
                          {it.body ? <p>{it.body}</p> : null}
                          <span className="try">Try this style</span>
                        </a>
                      );
                    })}
                  </div>
                </Section>
              );
            }
            case "before-and-after":
              return (
                <Section key={s.id} id={s.id} title={s.title} aside={livingAside}>
                  {s.body ? <p>{renderCopy(s.body)}</p> : null}
                </Section>
              );
            case "living-room-design":
              return null; // rendered beside before-and-after, in the array's order
            case "cloud-renders":
              return (
                <Section key={s.id} id={s.id} title={s.title}>
                  {s.body ? <p>{renderCopy(s.body)}</p> : null}
                  {s.table ? (
                    <div className="table-wrap">
                      <table>
                        {s.table.caption ? <caption>{s.table.caption}</caption> : null}
                        <thead>
                          <tr>
                            {s.table.columns.map((c) => (
                              <th key={c} scope="col">{c}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {s.table.rows.map((r, i) => (
                            <tr key={i}>
                              {r.cells.map((cell, j) => (
                                <td key={j}>{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : null}
                </Section>
              );
            case "exterior":
              return (
                <Section key={s.id} id={s.id} title={s.title} aside={s.image ? <Photo image={s.image} /> : undefined}>
                  {s.body ? <p>{renderCopy(s.body)}</p> : null}
                </Section>
              );
            case "closing":
              return (
                <FaqBlock key="faq" content={content} />
              );
            default:
              return (
                <Section key={s.id} id={s.id} title={s.title}>
                  {s.body ? <p>{renderCopy(s.body)}</p> : null}
                </Section>
              );
          }
        })}
      </main>
      <SiteFooter />
    </>
  );
}

/** The questions sit between the last answer and the closing action. */
function FaqBlock({ content }: { content: { faq: { question: string; answer: string }[] } }) {
  return (
    <Section id="faq" title="Questions people ask first">
      <Faq
        items={content.faq.map((f) => ({
          question: f.question,
          answer: renderCopy(f.answer),
          key: f.question,
        }))}
      />
    </Section>
  );
}

/** The closing is the page's last block: one action, the tool's own verb, back to the tool. */
function ClosingBlock({ section }: { section: CopySection }) {
  return (
    <Closing
      id={section.id}
      title={section.title}
      line={section.body}
      action={<a className="btn-dl" href="#tool">Redesign my room</a>}
    />
  );
}

export default HomePage;
