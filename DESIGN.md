# Vercel

## Mission

Create implementation-ready, token-driven UI guidance for Vercel that is optimized for consistency, accessibility, and fast delivery across dashboard web app.

## Brand

- Product/brand: Vercel
- URL: https://vercel.com/sdeadnans-projects
- Audience: authenticated users and operators
- Product surface: dashboard web app

## Style Foundations

- Visual style: clean, functional, implementation-oriented
- Main font style: `font.family.primary=Geist`, `font.family.stack=Geist, Arial, Apple Color Emoji, Segoe UI Emoji, Segoe UI Symbol`, `font.size.base=14px`, `font.weight.base=400`, `font.lineHeight.base=24px`
- Typography scale: `font.size.xs=13px`, `font.size.sm=13.33px`, `font.size.md=14px`, `font.size.lg=16px`
- Color palette: `color.text.primary=#ededed`, `color.text.secondary=#a1a1a1`, `color.text.tertiary=#ffffff`, `color.surface.muted=#0a0a0a`, `color.surface.base=#000000`, `color.border.default=#1f1f1f`
- Spacing scale: `space.1=1px`, `space.2=2px`, `space.3=4px`, `space.4=6px`, `space.5=8px`, `space.6=10px`, `space.7=12px`, `space.8=16px`
- Radius/shadow/motion tokens: `radius.xs=4px`, `radius.sm=6px`, `radius.md=40px`, `radius.lg=100px`, `radius.xl=9999px` | `shadow.1=rgb(46, 46, 46) 0px 0px 0px 1px`, `shadow.2=rgb(0, 0, 0) 0px 0px 0px 2px, oklch(0.717 0.1648 250.794) 0px 0px 0px 4px` | `motion.duration.instant=150ms`, `motion.duration.fast=200ms`

## Accessibility
- Target: WCAG 2.2 AA
- Keyboard-first interactions required.
- Focus-visible rules required.
- Contrast constraints required.

## Writing Tone
Concise, confident, implementation-focused.

## Rules: Do
- Use semantic tokens, not raw hex values, in component guidance.
- Every component must define states for default, hover, focus-visible, active, disabled, loading, and error.
- Component behavior should specify responsive and edge-case handling.
- Interactive components must document keyboard, pointer, and touch behavior.
- Accessibility acceptance criteria must be testable in implementation.

## Rules: Don't
- Do not allow low-contrast text or hidden focus indicators.
- Do not introduce one-off spacing or typography exceptions.
- Do not use ambiguous labels or non-descriptive actions.
- Do not ship component guidance without explicit state rules.

## Guideline Authoring Workflow
1. Restate design intent in one sentence.
2. Define foundations and semantic tokens.
3. Define component anatomy, variants, interactions, and state behavior.
4. Add accessibility acceptance criteria with pass/fail checks.
5. Add anti-patterns, migration notes, and edge-case handling.
6. End with a QA checklist.

## Required Output Structure
- Context and goals.
- Design tokens and foundations.
- Component-level rules (anatomy, variants, states, responsive behavior).
- Accessibility requirements and testable acceptance criteria.
- Content and tone standards with examples.
- Anti-patterns and prohibited implementations.
- QA checklist.

## Component Rule Expectations
- Include keyboard, pointer, and touch behavior.
- Include spacing and typography token requirements.
- Include long-content, overflow, and empty-state handling.
- Include known page component density: buttons (55), links (52), inputs (9), cards (5), navigation (3), lists (3).

- Extraction diagnostics: Audience and product surface inference confidence is low; verify generated brand context.

## Quality Gates
- Every non-negotiable rule must use "must".
- Every recommendation should use "should".
- Every accessibility rule must be testable in implementation.
- Teams should prefer system consistency over local visual exceptions.
