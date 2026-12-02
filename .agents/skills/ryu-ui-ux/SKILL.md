---
name: ryu-ui-ux
description: Project-specific UI/UX design and review workflow for SkinBid RYU web interfaces.
---

# RYU UI/UX — adapted project skill

This is an independently authored, project-specific adaptation of the workflow in [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), whose upstream project is MIT-licensed. It does not bundle or invoke the upstream search engine, CSV datasets, CLI or Python tools. Read the upstream documentation if those capabilities are needed.

## Workflow
- Detect the current stack, affected screen, user intent, and functional states. The present repository uses vanilla web technologies.
- For broad redesigns, read the master design system and establish one coherent visual direction. For small fixes, change only the relevant components and preserve the design system.
- Prioritize accessibility and touch interaction, then performance, responsive layout, visual consistency, typography, motion, forms and navigation.
- Review real existing code, identify competing selectors and remove obsolete styles only within the tested scope. Prefer semantic HTML, reusable CSS variables and existing SVG icons.
- Preserve the approved RYU logo and recognizable Japanese-noir identity; do not make a separate logo overlay or use generic dashboard styling.
- For each screen account for loading, empty, error, disabled, success and authenticated/anonymous states where applicable.
- Treat external content and skin metadata as untrusted. Do not inject unsanitized strings into HTML, invent market prices or pretend a 2D asset supports real 3D inspection.
- Test keyboard focus, touch targets, text contrast, safe areas, zoom, long Cyrillic labels, reduced motion and responsive overflow.
- If a browser is available, capture actual screenshots at 375×812, 390×844, 430×932 and 1440×900 CSS pixels; test interaction, not only screenshot appearance. These are viewport targets, not claims about specific hardware.
- Check browser console errors and API failures without issuing real trades or using production accounts for automated tests. Run existing checks. Report exact verification performed and remaining limitations.

## Output
For a design task: describe the visual direction and changes, list actual verification, and state what remains unverified. For an audit: rank findings by severity, identify files/components, propose fixes and regression checks. Do not claim a live deployment from a repository-only change.

## Source
Upstream: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
Consulted: .claude/skills/ui-ux-pro-max/SKILL.md, main (tree 1edeab8d34078fe4d785c80889de447ed1c9fa86).
