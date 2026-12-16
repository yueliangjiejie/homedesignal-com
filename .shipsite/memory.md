# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
- 2026-12-13 · 本站对标对象为 Home-Design.ai 与 roomgpt.io 两个竞品，后续增长与对比内容围绕这两家展开 — owner's words: "我们对标Home-Design.ai 和 roomgpt.io 这 2个项目" — why: Owner 明确竞品基准，未来对比页、增长关键词优先覆盖这两家 (from dijiang:turn_0f5373cf5c814c65b4bc)

## Never do
_(none yet)_

## Product decisions
- 2026-12-13 · 本期设计方向定为「刷到一半的房间」：暖石膏石地 #ECE9E1、纯白工作台卡、漆片架风格选择器、可拖动漆片边分割线呈现 before/after，石板青 #274A5B 为主色，Onest 一族字体。 — why: check_design advice 判「漆片工作台+暖纸地」为模板化暖纸 register；改为强调施工中途的墙与漆片细节后 passes:true。 (from run_7144ce6b-02c-design)
- 2026-12-12 · Maker chose build: The working copy starts this time and the whole failed check clears: every one of the 34 items in .shipsite/plan/build-fixes/README.md is fixed in its named fil — why: The last build never ran: the working copy could not start because the platform returned HTTP 500 serving this version's source (run_8ef996aa-cb8, both the site-engineer and the repair agent hit the same first run_command error). That is a (from run_8ef996aa-cb8)

## Open issues
- 2026-12-15 · QA keeps finding: semantic:backend:visitor-link:/api/pay/checkout?plan=pro:the link "Get Pro — $13/month" to /api/pay/checkout?plan=pro on /pricing/ answers HTTP 503 application/json {"error":"payment_not_connected"}: th — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_37ce4de9-af8-infra-qa)
- 2026-12-15 · QA keeps finding: commerce:site-payment-unwired:pro-annual:/pricing/ — the pricing page sells the "pro-annual" plan but has no checkout link for it: give that plan's call to action <a href="/api/pay/checkout?plan=pro-ann — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_37ce4de9-af8-infra-qa)
- 2026-12-15 · QA keeps finding: commerce:named-plan-cta:checkout:/pricing/ — a checkout link has a missing, unapproved or conflicting plan. Match the control, tier and billing period to the approved contract. Do not default to another — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_37ce4de9-af8-infra-qa)
- 2026-12-15 · QA keeps finding: commerce:site-payment-redirect: the site's checkout session (GET /api/pay/checkout) did not reach Waffo's hosted checkout (at https://homedesignal-com-preview.yueliangjiejie520.workers.dev/api/pay/check — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_37ce4de9-af8-infra-qa)
- 2026-12-14 · QA keeps finding: commerce:google-sign-in: the Google sign-in control is on the page but never visible to a visitor — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_9a98442a-148-infra-qa)
- 2026-12-13 · 站主的对标对象是 Home-Design.ai 与 roomgpt.io：Home-Design.ai 已在 plan teardown #3 与 /compare/home-design-ai/ 覆盖；roomgpt.io 尚不在已批准计划的竞品拆解里（其核心闭环=传一张房间照→选 theme→云端重绘，免费额度靠登录/点数），下一规划回合应补进 teardown-matrix 再决定是否加对比页。 — why: 站主在聊天中原话「我们对标Home-Design.ai 和 roomgpt.io 这 2个项目」，连续三版未落实；本回合已用实测把 roomgpt.io 闭环与本站工具闭环核对并记录（run repair, 2026-12-13）。 (from run_f8687cd6-e96)
- 2026-12-13 · render_draft 在本期设计（run 与 run_9832b33b-eff）三回合均报 owner_browser_unavailable:cloud_browser_held，首页首屏草稿已存且 self_check_draft 复检 clear；渲染缺失按平台口径记 advisory，非草稿缺陷。 — why: 平台浏览器额度/开关由 Shipsite 掌控；下一设计回合开场先 render_draft（空 edits）确认首屏出图再改。 (from run_7144ce6b-02c-design)
- 2026-12-13 · render_draft 在 run_998a8c9f-155 设计阶段连续两个回合报 owner_browser_unavailable:cloud_browser_held；首页首屏草稿已完成、self_check_draft 复检 clear，交付时渲染缺失按平台口径记为 advisory。 — why: 平台浏览器额度/开关由 Shipsite 掌控，非草稿缺陷；下一设计回合开场先 render_draft（空 edits）确认首屏出图。 (from run_9832b33b-eff)
- 2026-12-13 · 设计阶段 render_draft 本期不可用（owner_browser_unavailable:cloud_browser_held，平台浏览器额度/开关问题，非草稿缺陷）；首页首屏草稿已完成并通过 self_check_draft（仅 advisory 已修），留待浏览器恢复后渲染确认。 — why: run 设计回合两次报 owner_browser_unavailable:cloud_browser_held；草稿已存于 check_design/读草稿通道，下一回合先渲染再改。 (from run_9832b33b-eff)

## Lessons
- 2026-12-16 · 首页 h1 必须携带主关键词 homedesignal.com（渲染器会拒绝只写类目词的标题）；本工作区首页首屏 draft 已定稿为白色漆片工作台卡 + 可拖动 before/after 分割线，方向「刷到一半的房间」见设计契约。 — why: render_draft 两次拦截：一次 h1 丢关键词，一次 owner_browser_unavailable（站长未开 Cloudflare 浏览器额度，本设计阶段无法出图）。 (from run_a43e8758-478-design)
- 2026-12-15 · Production analytics (GA4/GTM/Clarity/Cloudflare beacon/Plausible) comes only from components/site/AnalyticsTags.tsx, a null-returning client component in SiteChrome gated on NEXT_PUBLIC_BUILD_ENV=production reading lib/ — why: Repair run for the "Clarity not loaded on live page" finding: verified headless that production injects all five scripts (GA4 page_view fired) while a preview build injects zero; live worker serves the identical chunk, so the finding was measured against a sta (from run_660c6d0b-cd8)
- 2026-12-15 · Checkout tiers must be pricing.md contract ids (free, starter, starter-annual, pro, pro-annual, pack-40, pack-100); backend/api.mjs TIERS + legacy alias map (starter-yearly→starter-annual, pro-yearly→pro-annual, renders- — why: QA blocked 3 rounds on visitor-link unknown_plan/503 and 2 rounds on site-payment-unwired/named-plan-cta/site-payment-redirect; run_37ce4de9-af8 and this repair fixed the cause in TIERS + PlansBlock/PricingPage contract ids. (from run_776a729b-5d5)
- 2026-12-13 · check_design 的 components 检查扫描的是文档 prose 正文（需有 "## Components" 节，英文写全七个控件及状态），不是 design_system 里的字段；把规格只写进 variant_defaults/components 契约字段消不掉该发现。 — why: run_b4c881e4 设计阶段连续两回合 components 检查失败，把英文 "## Components" 节写进 prose 后该检查立即通过。 (from run_7144ce6b-02c-design)
- 2026-12-13 · The home page's h1 must contain the primary keyword "homedesignal.com" once — keep it as "Homedesignal.com AI Home Design: Redesign a Room from a Photo"; a cleaner brand-free h1 fails the factory_qa_copy floor (h1_missin — why: Turn 5: replacing it with the plan's short h1 flipped the build check to h1_missing_keyword:/; restored and it cleared. The floor outranks the shorter headline. (from run_04e4e431-779)
- 2026-12-13 · 本站首屏草稿：示例房间默认选中，ready 态主按钮必须是铜色实心可用态，不得画成灰降对比的未就绪态；工具网格列写 minmax(min(320px,100%),…) 防 390px 溢出。 — why: drawn-draft 复审发现 ready 态误画未就绪、minmax(320px) 有溢出风险；已修并通过 self_check_draft，勿回退。 (from run_9832b33b-eff)
- 2026-12-13 · 首屏草稿预检（self_check_draft）常报的溢出来源是固定 flex-basis（如 420px）：一律写成 flex:1 1 min(<px>,100%) + overflow-wrap:anywhere，一次过检；本站 / 的首屏草稿已如此修复。 — why: Homedesignal run 第三轮 self_check 报 390px 溢出，改 min() 后 clear；省一轮往返。 (from run_998a8c9f-155-design)
- 2026-12-12 · Analytics: the loader is components/site/AnalyticsTags.tsx, production build only, every id/src read from siteConfig.analyticsTags — never hard-code an id; new vendor hosts must be allowed in the CSP manifest dist/__ship — why: QA's data lines check that the code reads analyticsTags and that only production loads tags; a hard-coded id or a missing CSP host would fail those or block the scripts. (from run_6b4af9e8-1f9)
- 2026-12-12 · 契约 variant_defaults 里每个按钮族（primary/secondary/quiet）必须明写 hover、pressed、focus-visible、not-ready 四态；只写形态不写状态会被 render 实测点名。 — why: render_draft 首次渲染报 ss-redo 缺 hover/pressed；补齐 variant_defaults.secondary 全状态后检查通过。 (from run_b4c881e4-6a5-design)
- 2026-12-12 · check_design 传 changes 只会合并进存档，不会整份重写：先前一轮里用 changes 更新 first_screen_brief 时顺手把 typeScale 写回 "2.4" 字符串，触发 advice 超品味区间；修 ratio 时只传要改的字段，别整段重带。 — why: Homedesignal run_t2 复查发现 t1.15 的 changes 意外回退了 typeScale，多花一轮才改回 1.35。 (from run_b4c881e4-6a5-design)
- 2026-12-09 · 小字（状态行、图注、提示）全站最小 14px；渲染实测会把 13px 以下文字报为 design-tell:body-size 或 typography 问题，契约与草稿要一次性写 14px 以上。 — why: Homedesignal 首页渲染被测出 body 14px 告警且 .status 曾留 13px，契约定 14px 后草稿又忘同步，多花一轮 edits。 (from run_f837a557-d2f-design)
- 2026-12-09 · 工具站首页的 h1 必须用核准标题（含主关键词），品牌句只能作展示性副行；品牌 voice headline 不能直接当 h1。 — why: Homedesignal 首页初稿用品牌句作 h1，被 render 拒绝并浪费一轮；核准标题 "AI Home Design – Redesign Your Room From a Photo" 才是 h1。 (from run_f837a557-d2f-design)
