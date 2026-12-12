// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>;
// the platform ships no stylesheet of its own, so the site's look is this
// recipe and the styles its engineer writes. Rules that fetch, execute or
// cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#EFECE6;--surface:#FBFAF7;--text:#26231D;--accent:#2E5D4F;--accent-ink:color-mix(in srgb,var(--text) 100%,var(--background));--brass:#8A6420;--divider:#8A6420;--radius-card:16px;--radius-control:10px;--measure:78ch;}html{background:var(--background);}body{color:var(--text);font-family:'Hanken Grotesk',system-ui,sans-serif;line-height:1.6;font-size:17px;}h1,h2,h3{text-wrap:balance;font-family:'Hanken Grotesk',system-ui,sans-serif;font-weight:700;line-height:1.05;letter-spacing:-0.01em;}p,li,figcaption{text-wrap:pretty;}a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,[role=slider]:focus-visible{outline:2px solid var(--brass);outline-offset:2px;}@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important;}}";
