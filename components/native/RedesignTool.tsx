"use client";

import { useEffect, useRef, useState } from "react";
import { OfferCard } from "@/components/Paywall";
import { entryOffer } from "@/lib/entry-offer";
import { exteriorStyles, interiorStyles, regions, renderRedesign, type RedesignResult } from "@/lib/redesign-engine";
import { track } from "@/lib/shipsite-events";
import type { UiStrings } from "@/lib/ui-strings";

export type RedesignToolProps = {
  toolId: "interior" | "exterior";
  strings: UiStrings;
  offer?: null;
  toolAnchorId?: string;
  home?: boolean;
};

const MAX_FILE_BYTES = 30 * 1024 * 1024;
const TOOL_ID = { interior: "interior-room-redesign", exterior: "exterior-redesign" } as const;

function release(result: RedesignResult) {
  URL.revokeObjectURL(result.href);
  URL.revokeObjectURL(result.previewHref);
}

export function RedesignTool({ toolId, strings: t, toolAnchorId = "tool", home }: RedesignToolProps) {
  const exterior = toolId === "exterior";
  const tool = TOOL_ID[toolId];
  const styles = exterior ? exteriorStyles : interiorStyles;
  const sample = exterior ? "/images/exterior-house.png" : "/brand/lounge.webp";
  const [style, setStyle] = useState(styles[0]);
  const [region, setRegion] = useState(regions[exterior ? 1 : 0]);
  const [strength, setStrength] = useState(55);
  const [photo, setPhoto] = useState<string | null>(null);
  const [result, setResult] = useState<RedesignResult | null>(null);
  const [error, setError] = useState("");
  const [seam, setSeam] = useState(42);
  const [dragOver, setDragOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const studio = useRef<HTMLElement>(null);
  const firstRender = useRef(false);
  const editing = !!photo;

  useEffect(() => () => {
    if (photo?.startsWith("blob:")) URL.revokeObjectURL(photo);
  }, [photo]);

  // The landing example uses the same engine as an uploaded photo. Passive
  // previews and slider adjustments must not count as completed user tasks.
  useEffect(() => {
    let cancelled = false;
    let output: RedesignResult | undefined;
    setResult(null);
    const timer = setTimeout(async () => {
      try {
        const image = new Image();
        image.src = photo ?? sample;
        await image.decode();
        if (cancelled) return;
        output = await renderRedesign({ image, style, region, strength });
        if (cancelled) return release(output);
        setResult(output);
        if (firstRender.current) track("task_complete", { tool });
      } catch {
        if (cancelled) return;
        if (photo && photo !== sample) setPhoto(null);
        setError(photo && photo !== sample ? t.errorDecode : "The example could not load. Choose a photo to try again.");
        if (firstRender.current) track("task_error", { tool, reason: "decode" });
      }
      firstRender.current = false;
    }, 80);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (output) release(output);
    };
  }, [photo, sample, style, region, strength, tool, t.errorDecode]);

  function begin(url: string) {
    setError("");
    if (url !== sample) setSeam(42);
    setResult(null);
    setPhoto(url);
    firstRender.current = true;
    track("task_start", { tool, retry: editing });
  }

  function pick(file?: File) {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return setError(t.errorTooLarge);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError(t.errorDecode);
    begin(URL.createObjectURL(file));
  }

  function reset() {
    firstRender.current = false;
    setPhoto(null);
    setStyle(styles[0]);
    setRegion(regions[exterior ? 1 : 0]);
    setStrength(55);
    setSeam(42);
    setError("");
  }

  function chooseStyle(next: typeof style) {
    setStyle(next);
    if (window.innerWidth < 850) studio.current?.querySelector(".compare")?.scrollIntoView({ block: "center" });
  }

  const state = error ? "error" : !editing ? "empty" : result ? "success" : "working";
  return (
    <section ref={studio} id={toolAnchorId} className="studio" data-tool="" data-capability={tool}
      data-operation="tool-spec" data-state={state} data-editing={editing}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={(e) => { if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setDragOver(false); }}
      onDrop={(e) => { e.preventDefault(); setDragOver(false); pick(e.dataTransfer.files[0]); }}>
      {dragOver && <div className="studio-drop">Drop your photo here</div>}
      <div className="studio-workspace">
        <div className="studio-copy">
          <input hidden ref={input} id="redesign-photo" type="file" accept="image/jpeg,image/png,image/webp"
            aria-label="Choose a photo" data-tool-input="photo"
            onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
          {!editing ? (
            <>
              <p className="studio-kicker">Free AI home design</p>
              {home ? <h1>Your room, <em>reimagined.</em></h1> :
                <h2>{exterior ? "A fresh look for your facade." : "Try a new palette."}</h2>}
              <p className="studio-intro">{home ? "Adjust the sample or upload your own room photo." :
                <>Preview new colors and lighting on your {exterior ? "house" : "room"} photo. Keep the layout you love.</>}</p>
            </>
          ) : (
            <>
              <p className="studio-kicker">{photo === sample ? "Sample photo" : "Your photo"}</p>
              {home ? <h1 className="studio-title">Fine-tune your look</h1> : <h2>Fine-tune your look</h2>}
            </>
          )}
          {(home || editing) && (
            <div className="studio-fields">
              <label>Style
                <select id="redesign-style" data-tool-input="style" value={style.id}
                  onChange={(e) => setStyle(styles[e.target.selectedIndex])}>
                  {styles.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </label>
              <label>Region preset
                <select id="redesign-region" data-tool-input="region" value={region.id}
                  onChange={(e) => setRegion(regions[e.target.selectedIndex])}>
                  {regions.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
              </label>
              <label className="studio-strength">Style strength <output>{strength}%</output>
                <input type="range" aria-label="Style strength" min="5" max="100" step="5" value={strength} data-tool-input="strength"
                  onChange={(e) => setStrength(Number(e.target.value))} />
              </label>
            </div>
          )}
          {editing && (
            <div aria-live="polite" className="studio-actions">
              {result ? <>
                <a className="studio-primary" href={result.previewHref} download={result.downloadName}>Download PNG</a>
                <a className="studio-link" href={result.href} download={"comparison-" + result.downloadName}>Save comparison</a>
              </> : !error && <span>{t.working}</span>}
            </div>
          )}
          <div className="studio-actions">
            <button type="button" className={editing ? "studio-link" : "studio-primary"} data-tool-action="primary"
              onClick={() => input.current?.click()}>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
              </svg>
              {editing ? "Change photo" : "Upload a photo"}
            </button>
            <button type="button" className="studio-link" onClick={editing ? reset : () => begin(sample)}>
              {editing ? t.startOver : <>Try a sample <span aria-hidden="true">→</span></>}
            </button>
          </div>
          {error && <p className="studio-error" role="alert" data-tool-output="">{error}</p>}
          {!editing && <p className="studio-trust">Free · No sign-up · No watermark</p>}
          <p className="studio-privacy">
            <svg width="15" height="16" viewBox="0 0 16 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="2.5" y="7" width="11" height="9" rx="2"/><path d="M5 7V5a3 3 0 0 1 6 0v2M8 10v3"/>
            </svg>
            Your photo stays on this device.
          </p>
        </div>
        <div className="studio-preview" data-tool-output={editing && result ? "" : undefined}>
          <div className="compare">
            <img className="compare-img" src={photo ?? sample} alt={exterior ? "Original house" : "Original room"} fetchPriority="high" />
            {result && <>
              <img className="compare-img compare-after" src={result.previewHref} alt={result.styleLabel + " preview"}
                style={{ clipPath: "inset(0 0 0 " + seam + "%)" }} />
              <div className="compare-edge" style={{ left: seam + "%" }} aria-hidden="true"><span className="compare-grip" /></div>
              {seam > 15 && <span className="compare-tag compare-tag-before">Before</span>}
              {seam < 85 && <span className="compare-tag compare-tag-after">After</span>}
              <input id="redesign-seam" className="studio-seam" type="range" min={0} max={100}
                value={seam} aria-label={t.compareHandle} aria-valuetext={seam + "% original, " + (100 - seam) + "% styled"}
                onChange={(e) => setSeam(Number(e.target.value))} />
            </>}
          </div>
          <div className="studio-caption"><span>{editing ? "Free preview" : exterior ? "Sample house" : "Sample room"} · {style.label}</span>
            {result && <span>Drag to compare</span>}</div>
        </div>
      </div>
      <div className="studio-heading">
        <h2>Choose your style</h2>
        <a href={exterior ? "/before-after/" : "/styles/"}>{exterior ? "See examples" : "Style guide"} <span aria-hidden="true">↗</span></a>
      </div>
      <div className="studio-styles">
        {styles.map((s, i) => (
          <button key={s.id} type="button" onClick={() => chooseStyle(s)} aria-label={s.label} aria-pressed={s === style}>
            {!exterior && <span className="studio-swatch" style={{ backgroundPosition: (i % 2 ? "100%" : "0%") + " " + (i > 1 ? "100%" : "0%") }} />}
            <span className="studio-name">{s.label}
              <span className="studio-palette">{s.palette.map(hex => <i key={hex} style={{ backgroundColor: hex }} />)}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="studio-note">Free previews adjust color and light. Furniture and architecture stay in place. <a href="/pricing/">Compare paid cloud renders</a></p>
      {editing && result && <OfferCard moment="result" offer={entryOffer} title={t.offerTitle}
        bullets={[t.offerBulletStarter, t.offerBulletPro]} workaround={t.offerWorkaround} />}
    </section>
  );
}
