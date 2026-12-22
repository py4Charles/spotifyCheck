# Spoticheck design direction

Flat dark fintech. A cool slate canvas, surfaces separated by hairline borders
rather than elevation, and a single saturated amber reserved for money and
primary actions. Status colours stay reserved for payment state only: green
means paid, red means overdue, unpaid is a quiet neutral.

## Tokens

All tokens live in `src/lib/theme.ts` — use them, never raw values.

| Token group | Role |
| --- | --- |
| `background` / `surface` / `surfaceElevated` | Canvas, cards, hero surface |
| `border` / `borderStrong` | Hairline separation, filled input outlines |
| `text` / `textMuted` / `textFaint` | Primary, secondary, helper copy |
| `primary` (amber) | Money figures, primary buttons, the logo mark |
| `success` / `danger` / `unpaid` | Paid / overdue / awaiting payment only |
| `band` / `glow*` / `spotlight*` / `shimmer` | Deep band and amber light for the "at scale" section only |
| `spacing` | 4 → 48 scale, used as the only spacing source |
| `radii` | `lg` lists and cards, `xl` hero surface, `pill` controls |

## Type

Bricolage Grotesque for display (hero, title, heading), Figtree for body copy.
Every variant names its exact face; never add `fontWeight` on top of a custom
font. `typography.stat` is reserved for the large figures in the "at scale"
section. One hero figure or headline per screen.

## Layout rules

- Mobile first: 24px gutters, 44px minimum targets, no horizontal scrolling.
- Single-column content caps at 460px and centres on tablets.
- Wide web (≥900px): two-column split, 1120px content cap, hairline divider.
- One `Card tone="hero"` per screen — the surface the screen leads with.
- Lists use hairline dividers between rows; no shadows, no gradients, except
  the soft amber glow inside the "at scale" band.
- Amber appears at most a few times per screen; it always means money or the
  one primary action.

## Copy

- Specific and plain: name the amount, the action and the consequence.
- Sentence case, active voice, one idea per heading.
- No filler: seamless, unlock, elevate, cutting-edge, game-changer.
- Never invent testimonials, logos, user counts or ratings.

## Screens

| Screen | Status |
| --- | --- |
| Sign in (phone + OTP) | Redesigned — wide split hero pairs the at-scale band with the sign-in card; stacked brand/form below 1180px, 6-slot code input |
| Setup | Redesigned — split layout, numbered onboarding steps, currency suffix |
| Home (owner / member) | Redesigned — presentational HomeView, pot hero card, owner/member states, skeletons |
| Members | Redesigned — presentational MembersView, split hero card, inline add form, invited badges, skeletons |
| History | Redesigned — presentational HistoryView, totals hero card, owner/member cycle lists, skeletons |
| Settings | Redesigned — presentational SettingsView, wide two-column layout, plan hero, helper copy |
| Cycle detail | Redesigned — presentational CycleDetailView, hero with status pill, owner payment list / member share card |
| New cycle | Redesigned — presentational NewCycleView, split desktop layout, live split preview, skeleton/empty/error states |

## Sections

| Section | Status |
| --- | --- |
| At scale (`src/sections/adapty-at-scale/AdaptyAtScale.tsx`) | Reusable presentational band — 5×3 app tile grid with amber glow and shimmer, count-up stats (grace days, reminder days, 6-digit sign-in code, zero passwords), desktop 4-column / tablet+mobile 2-column dashed stats, pointer spotlight on web, reduced-motion aware. Optional `aside` slot renders a 400px column beside the band at ≥1180px (full-height split hero on sign-in) |
