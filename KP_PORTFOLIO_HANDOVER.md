# KP Verse — Development Handover (10 December 2026)

## Project
- Repository: `kananpandit02/kp_portfolio`
- Working branch: `design/editorial-portfolio-v2`
- Last verified branch HEAD: `c53ba041c1d6262104293400d3a60388f9473d78` (10 Dec 2026)
- Default / production branch: `main`; **never merge or deploy without explicit approval**.
- Branch comparison at handover: working branch **93 commits ahead, 2 behind** main (branches diverged). Do not assume straightforward merge.

## Product & design intent
Personal recruitment/academic portfolio for Kanan Pandit, branded KP Verse. Premium but professional orbital AI expertise hero, original portrait, animated greeting, eight topic badges (AI, ML, Data Science, Generative AI & LLMs, Mathematics, NLP & Voice AI, Agentic AI, MLOps). Preserve existing content, navigation, mobile layouts, accessibility, KAI/chatbot, resume, SEO, and animations. Never replace the user's real face.

## Current implementation confirmed from GitHub
- Static multi-page site: `index.html`, `about.html`, `education.html`, `skills.html`, `projects.html`, `experience.html`, `case-studies.html`, `contact.html`.
- Styles: `kp-verse.css`, `portfolio-redesign.css`; chatbot code at `chatbot/chatbot.js`; Netlify Function configuration in `netlify.toml` (redirect `/api/chat` to `/.netlify/functions/chat`).
- Orbit portrait asset `kp-orbit.png` = **2,158,378 bytes** (~2.06 MiB). Greeting `kp-wave.gif` = **168,294 bytes** (~164 KiB). Alternative `my_pic.png` = **2,305,567 bytes**.
- Latest verified commit `c53ba04` “Prioritize hero images and show greeting during slow loading” adds preload for both images, high fetch priority on portrait, greeting text fallback shown until GIF becomes ready. Portrait image uses eager loading and async decoding. Original assets are retained.
- Earlier user-observed issue: expertise information bubble must activate **only when hovering/focusing the inner centre bubble/icon**, not the larger outer ring or surrounding area; keep stable positioning and prevent unintended hover activation when cursor crosses the centre. Prior discussion says adjusted and working; **not freshly browser-regression-tested here**.
- Last discussion reported 19/19 JavaScript checks passed for image-loading change; this is a prior report, **not a new test execution**.

## Remaining open tasks
1. Compress/convert the ~2.06 MiB portrait to a visually faithful WebP/AVIF with fallback, preserving identity and transparent/glass appearance. GitHub commit **did not** perform compression.
2. Verify first paint, GIF fallback visibility, load behavior on slow 3G/4G, mobile layout, portrait clarity and Core Web Vitals in an actual browser. No measured performance improvement available yet.
3. Validate tooltip interaction, hover/focus behavior, keyboard/touch, mobile overflow, responsive layout and reduced-motion accessibility after any change.
4. Verify full JavaScript and page checks before further commits; don't mark tests as passed unless run.
5. Review branch divergence with main before any user-authorized merge. **Do not merge or deploy** autonomously.

## Collaboration rules
- Make only user-requested changes, with minimal visual regressions.
- Work on `design/editorial-portfolio-v2` unless user explicitly requests otherwise.
- Do not merge to `main`, enable automerge, or deploy without clear instruction.
- Preserve original portrait and greeting animation, brand, SEO, nav, chatbot and content.
- Cite precise commit/branch and distinguish verified implementation from claims and pending work.

## Useful links
- Repository: https://github.com/kananpandit02/kp_portfolio
- Branch: https://github.com/kananpandit02/kp_portfolio/tree/design/editorial-portfolio-v2
- Latest confirmed commit: https://github.com/kananpandit02/kp_portfolio/commit/c53ba041c1d6262104293400d3a60388f9473d78
