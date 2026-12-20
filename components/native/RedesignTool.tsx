"use client";

import { useEffect, useRef, useState } from "react";
import { OfferCard } from "@/components/Paywall";
import { entryOffer } from "@/lib/entry-offer";
import { exteriorStyles, interiorStyles, regions, renderRedesign, type RedesignResult } from "@/lib/redesign-engine";
import { AreaEditor } from "./AreaEditor";
import type { Area } from "@/lib/areas";
import { type Design, requestDesign } from "@/lib/ai-redesign";
import { track } from "@/lib/shipsite-events";
import type { UiStrings } from "@/lib/ui-strings";

export type RedesignToolProps = {
  toolId: "interior" | "exterior";
  strings: UiStrings;
  offer?: null;
  toolAnchorId?: string;
  home?: boolean;
  generator?: boolean;
  fixedRoom?: "living room" | "bedroom";
  heading?: string;
  intro?: string;
};

const MAX_FILE_BYTES = 30 * 1024 * 1024;
const TOOL_ID = { interior: "interior-room-redesign", exterior: "exterior-redesign" } as const;

const ideasBySpace = {
  facade: {
    refresh: [["Olive door", "Paint only the front door olive green. Keep the brick unpainted."], ["Pale trim", "Use ivory on the trim and preserve the roof and glass."]],
    restyle: [["Oak siding", "Use honey oak horizontal boards with charcoal trim."], ["Coastal", "Try whitewashed horizontal siding and muted blue trim."]],
  },
  bedroom: {
    refresh: [["Linen", "Dress the bed in ivory linen with two olive pillow covers."], ["Cozy layers", "Use a quilted rust duvet with cream pillowcases."]],
    restyle: [["Light oak", "Pair a low oak bed with matching slim bedside tables."], ["Upholstered", "Try a rounded upholstered headboard and compact bedside lights."]],
  },
  lounge: {
    refresh: [["Woven rug", "Keep my sofa and add a woven rug with a subtle stripe."], ["Cushions", "Add a pair of small terracotta throw pillows."]],
    restyle: [["Reading nook", "Add a compact reading chair and a small round table."], ["Open seating", "Use a low sofa and slim chairs. Leave a clear walkway."]],
  },
};

function release(result: RedesignResult) {
  URL.revokeObjectURL(result.href);
  URL.revokeObjectURL(result.previewHref);
}

export function RedesignTool({ toolId, strings: t, toolAnchorId = "tool", home, generator, fixedRoom, heading, intro }: RedesignToolProps) {
  const [scene, setScene] = useState(toolId);
  const exterior = scene === "exterior";
  const tool = TOOL_ID[scene];
  const styles = exterior ? exteriorStyles : interiorStyles;
  const [room, setRoom] = useState<string>(fixedRoom ?? "living room");
  const bedroom = !exterior && room === "bedroom";
  const sample = exterior ? "/images/exterior-house.png" : bedroom ? "/images/room-variant-bedroom.png" : "/brand/lounge.webp";
  const [style, setStyle] = useState(styles[bedroom ? 3 : 0]);
  const [region, setRegion] = useState(regions[exterior ? 1 : 0]);
  const [strength, setStrength] = useState(55);
  const [photo, setPhoto] = useState<string | null>(null);
  const [local, setResult] = useState<RedesignResult | null>(null);
  const [error, setError] = useState("");
  const [seam, setSeam] = useState(42);
  const [checkScene, setCheckScene] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const studio = useRef<HTMLElement>(null);
  const firstRender = useRef(false);
  const editing = !!photo;

  const [showExample, setShowExample] = useState(true);
  const aiExample = !editing && showExample && !bedroom;
  const [cloud, setCloud] = useState(false);
  const [scope, setScope] = useState<"refresh" | "restyle">("refresh");
  const [instructions, setInstructions] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [account, setAccount] = useState<{ aiProvider: string | null; creditsRemaining: number } | "guest" | "offline" | null>(null);
  const [designs, setDesigns] = useState<{ refresh?: Design; restyle?: Design }>({});
  const [flagged, setFlagged] = useState({ refresh: false, restyle: false });
  const [keepTop, setKeepTop] = useState({ refresh: 0, restyle: 0 });
  const [selections, setSelections] = useState<{ refresh: Area[]; restyle: Area[] }>({ refresh: [], restyle: [] });
  const areas = selections[scope];
  const [freeAreas, setFreeAreas] = useState<Area[]>([]);
  const [adjusted, setAdjusted] = useState<{ design: Design; areas: Area[]; rows: number; image: RedesignResult }>();
  const design = cloud ? designs[scope] : undefined;
  const rows = design && exterior && !areas.length ? keepTop[scope] : 0;
  const restored = adjusted && adjusted.design === design && adjusted.areas === areas && adjusted.rows === rows ? adjusted.image : null;
  const adjusting = !!design && !!(rows || areas.length);
  const result = cloud ? (adjusting ? restored : design) : local;

  useEffect(() => {
    if (!design || !adjusting) return;
    let cancelled = false;
    let output: RedesignResult | undefined;
    const timer = setTimeout(async () => {
      try {
        output = await design.compose(rows, areas);
        if (cancelled) return release(output);
        setAdjusted({ design, areas, rows, image: output });
      } catch {
        if (cancelled) return;
        setError("Could not apply this selection. Adjust or clear it to download your design.");
      }
    }, 100);
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (output) release(output);
      setAdjusted(undefined);
    };
  }, [design, rows, areas, adjusting]);
  const ownPhoto = !!photo?.startsWith("blob:");

  function clearDesigns() {
    setFreeAreas([]);
    for (const d of Object.values(designs)) if (d) release(d);
    setDesigns({});
    setSelections({ refresh: [], restyle: [] });
    setKeepTop({ refresh: 0, restyle: 0 });
    setInstructions("");
    setConsent(false);
    setCloud(false);
    setScope("refresh");
  }

  function changeScene(next: typeof scene, nextRoom = "living room") {
    if ((scene === next && room === nextRoom) || busy) return;
    clearDesigns();
    setError("");
    setScene(next);
    setCheckScene(ownPhoto);
    setShowExample(true);
    setStyle(next === "interior" ? interiorStyles[nextRoom === "bedroom" ? 3 : 0] : exteriorStyles[0]);
    setRegion(regions[next === "interior" ? 0 : 1]);
    setRoom(nextRoom);
    if (photo === sample) setPhoto(next === "exterior" ? "/images/exterior-house.png" :
      nextRoom === "bedroom" ? "/images/room-variant-bedroom.png" : "/brand/lounge.webp");
    if (cloud && next === scene) setCloud(true);
  }

  async function checkAccount() {
    setConsent(false);
    setAccount(null);
    try {
      const r = await fetch("/api/account", { cache: "no-store" });
      setAccount(r.status === 401 ? "guest" : r.ok ? await r.json() : "offline");
    } catch { setAccount("offline"); }
  }

  async function generate() {
    if (!photo || busy || !consent || !account || typeof account === "string" || !account.aiProvider) return;
    setConsent(false);
    setBusy(true);
    setError("");
    track("task_start", { tool, mode: "ai", source: ownPhoto ? "upload" : "sample" });
    try {
      const next = await requestDesign(photo, style, exterior ? "facade" : room, scope, instructions, account.aiProvider, areas);
      if (designs[scope]) release(designs[scope]);
      setDesigns({ ...designs, [scope]: next.result });
      setKeepTop({ ...keepTop, [scope]: 0 });
      setFlagged({ ...flagged, [scope]: false });
      setAccount({ ...account, creditsRemaining: next.creditsRemaining });
      setSeam(42);
      track("task_complete", { tool, mode: "ai", source: ownPhoto ? "upload" : "sample" });
      if (window.innerWidth < 850) studio.current?.querySelector(".compare")?.scrollIntoView({ block: "center" });
    } catch (e) {
      setError(e instanceof Error && e.name === "Error" ? e.message : "Connection interrupted. Check your credits before retrying.");
      track("task_error", { tool, reason: "cloud" });
      void checkAccount();
    } finally { setBusy(false); }
  }

  useEffect(() => () => {
    if (photo?.startsWith("blob:")) URL.revokeObjectURL(photo);
  }, [photo]);

  // The AI examples are static. Only the free preview runs on the device.
  useEffect(() => {
    let cancelled = false;
    let output: RedesignResult | undefined;
    setResult(null);
    if (aiExample) return;
    const timer = setTimeout(async () => {
      try {
        const image = new Image();
        image.src = photo ?? sample;
        await image.decode();
        if (cancelled) return;
        output = await renderRedesign({ image, style, region, strength, areas: freeAreas });
        if (cancelled) return release(output);
        setResult(output);
        if (firstRender.current) track("task_complete", { tool, mode: "local", source: ownPhoto ? "upload" : "sample" });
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
  }, [aiExample, photo, sample, style, region, strength, tool, t.errorDecode, freeAreas]);

  function begin(url: string) {
    clearDesigns();
    setError("");
    if (url !== sample) setSeam(42);
    setResult(null);
    setPhoto(url);
    setCheckScene(false);
    firstRender.current = true;
    track("task_start", { tool, retry: editing, mode: "local", source: url === sample ? "sample" : "upload" });
  }

  function pick(file?: File) {
    if (!file || busy) return;
    if (file.size > MAX_FILE_BYTES) return setError(t.errorTooLarge);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return setError(t.errorDecode);
    begin(URL.createObjectURL(file));
  }

  function reset() {
    clearDesigns();
    firstRender.current = false;
    setPhoto(null);
    setCheckScene(false);
    setShowExample(true);
    if (!generator && !fixedRoom) setRoom("living room");
    setStyle(styles[bedroom && (generator || fixedRoom) ? 3 : 0]);
    setRegion(regions[exterior ? 1 : 0]);
    setStrength(55);
    setSeam(42);
    setError("");
  }

  function chooseStyle(next: typeof style) {
    if (busy) return;
    setShowExample(false);
    setConsent(false);
    setStyle(next);
    if (window.innerWidth < 850) studio.current?.querySelector(".compare")?.scrollIntoView({ block: "center" });
  }

  const preview = aiExample ? {
    previewHref: exterior ? "/brand/house-ai.webp" : "/brand/lounge-ai.webp",
    styleLabel: exterior ? "AI facade example" : "AI room example",
  } : result;
  const ideas = ideasBySpace[exterior ? "facade" : bedroom ? "bedroom" : "lounge"][scope];
  const state = error ? "error" : !editing ? "empty" : busy || (adjusting && !restored) ? "working" : result ? "success" : cloud ? "ready" : "working";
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
          {heading ? <>
            <p className="studio-kicker">{exterior ? "House exterior" : bedroom ? "Bedroom" : generator ? "Design from a photo" : "Living room"}</p>
            <h1>{heading}</h1>
            {!editing && <p className="studio-intro">{intro}</p>}
          </> : !editing ? (
            <>
              <p className="studio-kicker">Home design from a photo</p>
              {home ? <h1>Your {exterior ? "home" : "room"}, <em>reimagined.</em></h1> :
                <h2>{exterior ? "A fresh look for your facade." : "Try a new palette."}</h2>}
              <p className="studio-intro">{home ? "See how your home could look before you renovate." :
                <>Preview new colors and lighting on your {exterior ? "house" : "room"} photo. Keep the layout you love.</>}</p>
            </>
          ) : (
            <>
              <p className="studio-kicker">{photo === sample ? "Sample photo" : "Your photo"}</p>
              {home ? <h1 className="studio-title">{cloud ? "Design your space" : "Fine-tune your look"}</h1> : <h2>{cloud ? "Design your space" : "Fine-tune your look"}</h2>}
            </>
          )}
          {home && <div className="studio-toggle" role="group" aria-label="Design space">
            <button type="button" disabled={busy} aria-pressed={!exterior} onClick={() => changeScene("interior")}>Interior</button>
            <button type="button" disabled={busy} aria-pressed={exterior} onClick={() => changeScene("exterior")}>Exterior</button>
          </div>}
          {generator && <div className="studio-toggle" role="group" aria-label="Design space">
            <button type="button" disabled={busy} aria-pressed={!exterior && !bedroom} onClick={() => changeScene("interior")}>Living room</button>
            <button type="button" disabled={busy} aria-pressed={bedroom} onClick={() => changeScene("interior", "bedroom")}>Bedroom</button>
            <button type="button" disabled={busy} aria-pressed={exterior} onClick={() => changeScene("exterior")}>Exterior</button>
          </div>}
          {checkScene && ownPhoto && <p className="studio-note">We kept your photo. Check that it shows {exterior ? "the front of your house" : "a living room or bedroom"}.</p>}
          {editing && <div className="studio-toggle" role="group" aria-label="Design mode">
            <button type="button" disabled={busy} aria-pressed={!cloud} onClick={() => { setCloud(false); setError(""); setConsent(false); }}>Free preview</button>
            <button type="button" disabled={busy} aria-pressed={cloud} onClick={() => {
              if (freeAreas.length && !selections[scope].length && !designs[scope]) {
                setSelections({ ...selections, [scope]: freeAreas });
              }
              setCloud(true);
              setError("");
              void checkAccount();
            }}>AI redesign</button>
          </div>}
          {(home || heading || editing) && (
            <div className="studio-fields" onChange={() => { if (!editing) setShowExample(false); }}>
              <label>Style
                <select disabled={busy} id="redesign-style" data-tool-input="style" value={style.id}
                  onChange={(e) => { setStyle(styles[e.target.selectedIndex]); setConsent(false); }}>
                  {styles.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </label>
              {cloud ? <>
                {!exterior && !fixedRoom && !generator && <label>Room type
                  <select disabled={busy} value={room} onChange={e => changeScene("interior", e.target.value)}>
                    <option value="living room">Living room</option><option value="bedroom">Bedroom</option>
                  </select>
                </label>}
                <div className="studio-ai">
                  <div className="studio-toggle" role="group" aria-label="Design options">
                    {(["refresh", "restyle"] as const).map(key =>
                      <button type="button" key={key} disabled={busy} aria-pressed={scope === key}
                        onClick={() => { if (key !== scope) setInstructions(""); setScope(key); setConsent(false); setError(""); }}>
                        {key === "refresh" ? "A · Refresh" : "B · Restyle"}{designs[key] ? " ✓" : ""}
                      </button>)}
                  </div>
                  <p>{exterior ? scope === "refresh" ? "Repaint walls, trim and doors. Keep the cladding." : "Try horizontal wood siding and new trim. Keep the roofline."
                    : bedroom ? scope === "refresh" ? "Try different bedding. Keep the bed frame." : "Replace the bed and bedside furniture. Keep the floor plan."
                    : scope === "refresh" ? "Change soft furnishings. Keep the main furniture." : "Replace movable furniture. Keep the floor plan."}</p>
                  {heading && <div className="design-ideas">{ideas.map(([name, tip]) =>
                    <button type="button" key={name} disabled={busy} aria-pressed={instructions === tip}
                      onClick={() => { setInstructions(tip); setConsent(false); }}>{name}</button>)}</div>}
                  <label>What should stay or change?
                    <textarea disabled={busy} rows={2} maxLength={300} value={instructions} onChange={e => { setInstructions(e.target.value); setConsent(false); }}
                      placeholder={ideas[0][1]} />
                  </label>
                  {account === null ? <p role="status">Checking AI credits…</p> : account === "guest" ?
                    <p><a href="/api/auth/google/start?returnTo=/" target="_blank" rel="noopener">Sign in (new tab)</a> to use AI credits. <button type="button" onClick={checkAccount}>Check again</button></p>
                    : account === "offline" || !account.aiProvider ? <p>AI is unavailable. Try the free preview or <button type="button" onClick={checkAccount}>check again</button>.</p>
                    : !account.creditsRemaining ? <p>You have no AI credits. <a href="/pricing/">View plans</a> or use the free preview.</p>
                    : <>
                      <p>Allow about a minute. Results stay in this tab. <a href="/privacy/#cloud-renders" target="_blank" rel="noopener">Photo privacy</a></p>
                      <label className="studio-consent"><input type="checkbox" checked={consent} disabled={busy} onChange={e => setConsent(e.target.checked)} />
                        Send the full photo, instructions and general edit location to {account.aiProvider} for one design. {account.creditsRemaining} credits left.</label>
                      <div className="studio-actions"><button className="studio-primary" type="button" disabled={busy || !consent} onClick={generate}>
                        {busy ? "Creating your design…" : (result ? "Replace" : "Generate") + (scope === "refresh" ? " A" : " B") + " · 1 credit"}
                      </button></div>
                    </>}
                </div>
              </> : <><label>Region preset
                <select id="redesign-region" data-tool-input="region" value={region.id}
                  onChange={(e) => setRegion(regions[e.target.selectedIndex])}>
                  {regions.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}
                </select>
              </label>
              <label className="studio-strength">Style strength <output>{strength}%</output>
                <input type="range" aria-label="Style strength" min="5" max="100" step="5" value={strength} data-tool-input="strength"
                  onChange={(e) => setStrength(Number(e.target.value))} />
              </label></>}
            </div>
          )}
          {editing && (!cloud || design) && (
            <div aria-live="polite" className="studio-actions">
              {adjusting && !restored ? <span role="status">{!error && "Applying selection…"}</span> : result ? <>
                <a className="studio-primary" href={result.previewHref} download={result.downloadName}>Download PNG</a>
                <a className="studio-link" href={result.href} download={"comparison-" + result.downloadName}>Save comparison</a>
              </> : !error && <span>{t.working}</span>}
            </div>
          )}
          <div className="studio-actions">
            <button type="button" disabled={busy} className={editing ? "studio-link" : "studio-primary"} data-tool-action="primary"
              onClick={() => input.current?.click()}>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 16V3m-5 5 5-5 5 5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
              </svg>
              {editing ? "Change photo" : "Upload a photo"}
            </button>
            <button type="button" disabled={busy} className="studio-link" onClick={editing ? reset : () => begin(sample)}>
              {editing ? t.startOver : <>Try a sample <span aria-hidden="true">→</span></>}
            </button>
          </div>
          {error && <p className="studio-error" role="alert" data-tool-output="">{error}</p>}
          {!editing && <p className="studio-trust">Free color preview · AI redesign with credits</p>}
          <p className="studio-privacy">
            <svg width="15" height="16" viewBox="0 0 16 18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="2.5" y="7" width="11" height="9" rx="2"/><path d="M5 7V5a3 3 0 0 1 6 0v2M8 10v3"/>
            </svg>
            {cloud ? "Concept only. Check doors, windows and proportions. Download before changing photos." : "Free previews stay on your device."}
          </p>
        </div>
        <div className="studio-preview" data-tool-output={editing && result ? "" : undefined}>
          {heading && photo && !cloud && <div className="area-summary">
            <AreaEditor photo={photo} value={freeAreas} disabled={false}
              onSave={next => { setFreeAreas(next); setError(""); }} />
            <p>{freeAreas.length ? "Only your selection changes in this free preview." :
              "Limit the color preview to part of the photo."}</p>
          </div>}
          {cloud && photo && <div className="area-summary">
            <AreaEditor photo={photo} generated={design?.previewHref} value={areas} disabled={busy} onSave={next => {
              setSelections({ ...selections, [scope]: next });
              setKeepTop({ ...keepTop, [scope]: 0 });
              setConsent(false);
              setError("");
            }} />
            <p>{areas.length ? "Only selected areas change. Protected areas keep their original pixels." :
              "Choose which parts of your photo can change. You can refine the edges for free."}</p>
          </div>}
          {exterior && design && !areas.length && <label className="studio-strength studio-restore">
            Keep original top <output>{rows}%</output>
            <input type="range" aria-label="Keep original top" min="0" max="95" value={rows} disabled={busy}
              onChange={e => setKeepTop({ ...keepTop, [scope]: Number(e.target.value) })} />
            <small>Restore a horizontal band on this device for free. Check the join.</small>
          </label>}
          <div className="compare">
            <img className="compare-img" src={photo ?? sample} alt={exterior ? "Original house" : "Original room"} fetchPriority="high" />
            {cloud && !result && <span className="compare-tag compare-tag-before">{busy ? "Designing…" : "Original"}</span>}
            {preview && <>
              <img className="compare-img compare-after" src={preview.previewHref} alt={preview.styleLabel + " preview"}
                style={{ clipPath: "inset(0 0 0 " + seam + "%)" }} />
              <div className="compare-edge" style={{ left: seam + "%" }} aria-hidden="true"><span className="compare-grip" /></div>
              {seam > 15 && <span className="compare-tag compare-tag-before">Before</span>}
              {seam < 85 && <span className="compare-tag compare-tag-after">After</span>}
              <input id="redesign-seam" className="studio-seam" type="range" min={0} max={100}
                value={seam} aria-label={t.compareHandle} aria-valuetext={seam + "% original, " + (100 - seam) + "% styled"}
                onChange={(e) => setSeam(Number(e.target.value))} />
            </>}
          </div>
          <div className="studio-caption">
            <span>{aiExample ? preview?.styleLabel : cloud ? result ? "AI design " + (scope === "refresh" ? "A" : "B") : "Original photo" : "Free preview"}{result && !aiExample && " · " + result.styleLabel}</span>
            {!editing && !bedroom ? <button type="button" onClick={() => setShowExample(!showExample)}>
              {aiExample ? "Try free colors" : "See AI example"}</button> : result && <span>Drag to compare</span>}
          </div>
          {design && result && <div className="studio-review">
            {design.instructions && <p>Check your request against the result — “{design.instructions}”</p>}
            <button type="button" disabled={busy || flagged[scope]} onClick={() => {
              track("structure_changed", { tool, scope, style: design.styleId });
              setFlagged({ ...flagged, [scope]: true });
            }}>{flagged[scope] ? "Marked as inaccurate" : "Doors or windows changed?"}</button>
          </div>}
        </div>
      </div>
      <div className="studio-heading">
        <h2>Choose your style</h2>
        <a href={exterior ? "/before-after/" : "/styles/"}>{exterior ? "See examples" : "Style guide"} <span aria-hidden="true">↗</span></a>
      </div>
      <div className="studio-styles">
        {styles.map((s, i) => (
          <button key={s.id} disabled={busy} type="button" onClick={() => chooseStyle(s)} aria-label={s.label} aria-pressed={s === style}>
            {!exterior && <span className="studio-swatch" style={{ backgroundPosition: (i % 2 ? "100%" : "0%") + " " + (i > 1 ? "100%" : "0%") }} />}
            <span className="studio-name">{s.label}
              <span className="studio-palette">{s.palette.map(hex => <i key={hex} style={{ backgroundColor: hex }} />)}</span>
            </span>
          </button>
        ))}
      </div>
      <p className="studio-note">Free previews adjust color and light. Furniture and architecture stay in place. <a href="/pricing/">Compare paid cloud renders</a></p>
      {editing && !cloud && result && <OfferCard moment="result" offer={entryOffer} title={t.offerTitle}
        bullets={[t.offerBulletStarter, t.offerBulletPro]} workaround={t.offerWorkaround} />}
    </section>
  );
}
