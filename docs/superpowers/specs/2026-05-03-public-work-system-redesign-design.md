# Public Work System Redesign Design

## Objective

Upgrade the bhbtc website from a set of parallel personal-site pages into a cohesive Public Work System: an editorial, research-oriented personal brand site with product-like information architecture.

The redesign should make the site feel more premium, more organized, and more intentional without losing the existing Bitcoin, open-source writing, and AI experimentation identity.

## Confirmed Direction

The chosen design direction is an A+B hybrid:

- Editorial Lab visual language: premium research/editorial feel, strong typography, calm hierarchy, fewer decorative effects.
- Product System organization: clear navigation, clear page roles, clear user paths into writing, projects, and AI experiments.

The redesign scope is aggressive. It may restructure core pages, rewrite Chinese copy, rename routes, split components, and reorganize content where that improves clarity.

## Brand Narrative

The site should tell one coherent story:

北海 / bhbtc is building public knowledge around Bitcoin, open-source education, and AI content workflows. The site should feel like a long-term public work desk rather than a portfolio assembled from disconnected sections.

Primary narrative pillars:

- Bitcoin research and protocol learning.
- Open-source writing and educational projects.
- AI content experiments and prompt workflows.
- Long-term contribution rather than short-term trend-chasing.

Copy may be rewritten substantially to make this narrative clearer, more mature, and more consistent across pages.

## Information Architecture

Primary navigation should become:

- 首页
- 研究写作
- 开源项目
- AI 实验室
- 关于
- 联系

Recommended routes:

- `/`: Public Work overview and editorial home.
- `/writing`: research writing index, replacing the public role of `/blog`.
- `/writing/:id`: article detail route, replacing the public role of `/blog/:id`.
- `/projects`: open-source project portfolio, path retained.
- `/lab`: AI lab / prompt library, replacing the public role of `/ai`.
- `/lab/workbench`: AI content workbench, replacing the public role of `/ai/workbench`.
- `/about`: person, trajectory, values, and capability map.
- `/contact`: collaboration and contact entry point.

Legacy route compatibility is required:

- `/blog` must not 404; it should redirect or alias to `/writing`.
- `/blog/:id` must not 404; it should redirect or alias to `/writing/:id`.
- `/ai` must not 404; it should redirect or alias to `/lab`.
- `/ai/workbench` must not 404; it should redirect or alias to `/lab/workbench`.

## Page Responsibilities

### Home

The home page should act as the site’s command center, not just a hero page. It should quickly answer:

- Who is bhbtc?
- What public work is happening now?
- Where should visitors go for writing, projects, or AI experiments?
- What is the strongest proof of work?

It should include:

- A premium editorial hero with concise positioning.
- A current-focus section that explains the active work streams.
- A structured entry system for writing, open-source projects, and AI lab.
- Featured proof-of-work items.
- A recent or recommended writing section if data is available.

### Writing

The writing area should feel like research notes and essays, not a generic blog. It should support filtering if existing data already supports it, but the visual hierarchy should prioritize reading paths and featured work.

### Projects

The projects page should communicate why each project matters, who it helps, and what kind of public asset it is. Avoid pure metric-driven cards. Keep GitHub/demo links clear.

### AI Lab

The AI section should be renamed and reframed as an AI lab. It should keep the practical prompt-copying workflow, but place it inside a more organized content system with search, categories, and clear content cards.

### AI Workbench

The workbench should remain more operational and dense than the public AI lab. It can keep a product-tool style, but should visually connect to the new site system.

### About

The about page should explain the person and trajectory behind the work. It should be less résumé-like and more like an editorial profile plus capability map.

### Contact

The contact page should make collaboration paths clear. It should reduce generic contact-page language and explain what kinds of conversations are useful.

## Visual System

The visual system should be premium, restrained, and organized:

- Keep Bitcoin orange as a recognizable accent, but avoid a one-note orange/dark theme.
- Use warmer editorial neutrals, high-quality spacing, and disciplined contrast.
- Reduce excessive rounded-card repetition. Cards should support repeated content, not wrap every section.
- Keep hero sections visually strong but avoid making every page a giant marketing splash.
- Use consistent section headers, labels, cards, buttons, and metadata treatments.
- Maintain responsive layouts for desktop and mobile.
- Avoid text overlap, clipped content, and button label overflow.

## Implementation Constraints

The working tree already contains uncommitted changes. The implementation agent must:

- Inspect `git status --short` and relevant diffs before editing.
- Preserve existing user changes unless explicitly superseded by the redesign.
- Avoid destructive git commands such as `git reset --hard` or checkout-based reverts.
- Keep edits focused on the redesign.
- Update `AGENTS.md` after code changes if architecture, key modules, routes, or usage change.

## Verification Requirements

The implementation is not complete until these checks have been run and reviewed:

- `pnpm check`
- `pnpm build`
- Browser review of desktop and mobile viewports for `/`, `/writing`, `/projects`, `/lab`, `/lab/workbench`, `/about`, and `/contact`.
- Legacy route review for `/blog`, `/blog/:id`, `/ai`, and `/ai/workbench`.

Visual QA should explicitly check:

- No obvious 404s for required routes.
- No broken navigation links.
- No text overlap or clipped buttons.
- No incoherent card nesting.
- Mobile layout remains readable and navigable.
- The final site reads as one coherent system rather than unrelated page redesigns.

## Success Criteria

The redesign succeeds when:

- The first viewport clearly establishes bhbtc as a Bitcoin, open-source writing, and AI experimentation public-work brand.
- The navigation makes the site easier to understand than the current version.
- Each core page has a distinct purpose and a consistent design language.
- Chinese copy feels more mature, concise, and organized.
- New semantic routes work, and legacy routes remain compatible.
- TypeScript and production build verification pass.
