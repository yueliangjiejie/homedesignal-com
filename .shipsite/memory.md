# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-12 · Maker chose build: The working copy starts this time and the whole failed check clears: every one of the 34 items in .shipsite/plan/build-fixes/README.md is fixed in its named fil — why: The last build never ran: the working copy could not start because the platform returned HTTP 500 serving this version's source (run_8ef996aa-cb8, both the site-engineer and the repair agent hit the same first run_command error). That is a (from run_8ef996aa-cb8)

## Open issues
_(none yet)_

## Lessons
- 2026-12-12 · Analytics: the loader is components/site/AnalyticsTags.tsx, production build only, every id/src read from siteConfig.analyticsTags — never hard-code an id; new vendor hosts must be allowed in the CSP manifest dist/__ship — why: QA's data lines check that the code reads analyticsTags and that only production loads tags; a hard-coded id or a missing CSP host would fail those or block the scripts. (from run_6b4af9e8-1f9)
- 2026-12-12 · 契约 variant_defaults 里每个按钮族（primary/secondary/quiet）必须明写 hover、pressed、focus-visible、not-ready 四态；只写形态不写状态会被 render 实测点名。 — why: render_draft 首次渲染报 ss-redo 缺 hover/pressed；补齐 variant_defaults.secondary 全状态后检查通过。 (from run_b4c881e4-6a5-design)
- 2026-12-12 · check_design 传 changes 只会合并进存档，不会整份重写：先前一轮里用 changes 更新 first_screen_brief 时顺手把 typeScale 写回 "2.4" 字符串，触发 advice 超品味区间；修 ratio 时只传要改的字段，别整段重带。 — why: Homedesignal run_t2 复查发现 t1.15 的 changes 意外回退了 typeScale，多花一轮才改回 1.35。 (from run_b4c881e4-6a5-design)
- 2026-12-09 · 小字（状态行、图注、提示）全站最小 14px；渲染实测会把 13px 以下文字报为 design-tell:body-size 或 typography 问题，契约与草稿要一次性写 14px 以上。 — why: Homedesignal 首页渲染被测出 body 14px 告警且 .status 曾留 13px，契约定 14px 后草稿又忘同步，多花一轮 edits。 (from run_f837a557-d2f-design)
- 2026-12-09 · 工具站首页的 h1 必须用核准标题（含主关键词），品牌句只能作展示性副行；品牌 voice headline 不能直接当 h1。 — why: Homedesignal 首页初稿用品牌句作 h1，被 render 拒绝并浪费一轮；核准标题 "AI Home Design – Redesign Your Room From a Photo" 才是 h1。 (from run_f837a557-d2f-design)
