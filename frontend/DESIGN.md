# Spoticheck Design System

Based on Fernly design principles, adapted to Spoticheck's original color palette.

## Design Principles

### Taste is trained, not innate
Good taste is a trained instinct developed by surrounding yourself with great work, thinking deeply about why things feel good, and practicing relentlessly. Every detail compounds to create interfaces people love without knowing why.

### Unseen details compound
Most details users never consciously notice — and that's the point. When features function exactly as assumed, users proceed without a second thought. The aggregate of invisible correctness creates experiences people love.

### Beauty is leverage
Good defaults and good animations are real differentiators. Beauty is underutilized in software. Use it strategically.

## Color System (Spoticheck Original)

Spoticheck's colors are purposeful and reserved:

### Light Mode
- **Background**: `#0F172A` — cool slate canvas
- **Surface**: `#1C2540` — primary card background
- **Surface Elevated**: `#232E48` — raised surfaces/hero areas
- **Surface Muted**: `#2A3654` — subtle backgrounds
- **Border**: `#33415F` — 1px hairline borders (no elevation)
- **Border Strong**: `#4B5B78` — stronger borders/dividers
- **Text**: `#F8FAFC` — primary text
- **Muted Foreground**: `#94A3B8` — secondary text
- **Text Faint**: `#8899B0` — tertiary text
- **Primary**: `#F59E0B` — primary actions and money figures
- **Primary Pressed**: `#D97706` — pressed state
- **Primary Soft**: `#3A2C11` — subtle amber backgrounds
- **On Primary**: `#0F172A` — text on primary
- **On Primary Soft**: `rgba(15, 23, 42, 0.28)` — muted text on primary
- **Success**: `#4ADE80` — paid state
- **Success Soft**: `#123122` — success soft background
- **Danger**: `#F87171` — overdue state
- **Danger Soft**: `#3B1E1E` — danger soft background
- **Unpaid**: `#8A94A8` — unpaid state
- **Unpaid Soft**: `#232C3F` — unpaid soft background
- **Warning**: `#F59E0B` — warning actions
- **Warning Soft**: `#3A2C11` — warning soft background
- **Band**: `#070B16` — deep band for at-scale sections
- **Shadow**: `0 1px 2px rgb(19 26 21/.04), 0 8px 24px -12px rgb(19 26 21/.10)` — subtle shadow
- **Overlay**: `rgba(2, 6, 23, 0.72)` — modal overlays

### Dark Mode
- **Background**: `#0F172A` — same as light (consistent)
- **Surface**: `#1C2540` — same as light
- **Surface Elevated**: `#232E48` — same as light
- **Surface Muted**: `#2A3654` — same as light
- **Border**: `#33415F` — same as light
- **Border Strong**: `#4B5B78` — same as light
- **Text**: `#F8FAFC` — same as light
- **Muted Foreground**: `#94A3B8` — same as light
- **Text Faint**: `#8899B0` — same as light
- **Primary**: `#F59E0B` — same as light
- **Primary Pressed**: `#D97706` — same as light
- **Primary Soft**: `#3A2C11` — same as light
- **On Primary**: `#0F172A` — same as light
- **Success**: `#4ADE80` — same as light
- **Success Soft**: `#123122` — same as light
- **Danger**: `#F87171` — same as light
- **Danger Soft**: `#3B1E1E` — same as light
- **Unpaid**: `#8A94A8` — same as light
- **Unpaid Soft**: `#232C3F` — same as light
- **Warning**: `#F59E0B` — same as light
- **Warning Soft**: `#3A2C11` — same as light
- **Shadow**: `0 1px 2px rgb(0 0 0/.3), 0 14px 30px -16px rgb(0 0 0/.7)` — deeper for dark
- **Overlay**: `rgba(2, 6, 23, 0.8)` — darker overlay for dark mode

### Contrast Floors (WCAG AA, measured against `background` #0F172A)
- Text: 17.1 ✓
- Muted: 7.0 ✓
- Amber/Primary: 8.3 ✓
- Green/Success: 10.3 ✓
- Red/Danger: 6.5 ⚠️ (monitor when changing)
- Muted-on-soft: 5.5 ⚠️ (monitor when changing)

### Color-Mix Usage
The system uses `color-mix()` for subtle variations:
```css
--fy-950: color-mix(in srgb, var(--fy-a) 46%, #000);
--fy-800: color-mix(in srgb, var(--fy-a) 76%, #000);
--fy-700: var(--fy-a);
--fy-600: color-mix(in oklab, var(--fy-a) 86%, #fff);
--fy-400: color-mix(in oklab, var(--fy-a) 60%, #fff);
--fy-100: color-mix(in oklab, var(--fy-a) 13%, #fff);
```

## Spacing System

Spoticheck uses a modified 8-point scale:

| Size | Value | Usage |
|------|-------|-------|
| `xs` | 4 | minimal gap |
| `sm` | 8 | standard spacing |
| `md` | 12 | card gaps, list items |
| `lg` | 16 | section padding |
| `xl` | 24 | component padding, button horizontal padding |
| `xxl` | 32 | large spacing |
| `huge` | 48 | section spacing |

Grid gaps:
- Mobile: `gap: 12px`
- Tablet (768px+): `gap: 16px`
- Desktop (1280px+): `gap: 16px` with 12-column grid

## Typography

Spoticheck uses two font families:

### Display Font (Bricolage Grotesque from Expo Google Fonts)
- **Display Heavy** (800 weight): money figures, single headline per screen
- **Display** (600 weight): section headers, H2/H3
- **Display Medium** (500 weight): section subheaders

### Body Font (Figtree from Expo Google Fonts)
- **Body** (400 weight, 15px, line-height 22): body text
- **Body Medium** (500 weight, 15px): caption, labels
- **Body Semi Bold** (600 weight, 15px): inline labels
- **Body Bold** (700 weight, 15px): initials in avatars

Type scale:
| Variant | Size | Line Height | Letter Spacing | Usage |
|---------|------|-------------|----------------|-------|
| `hero` | 40 | 44 | -1.2 | Money figures, screen headlines |
| `stat` | 64 | 70 | -1.28 | Large stat figures |
| `title` | 28 | 33 | -0.6 | Section titles |
| `heading` | 19 | 24 | -0.2 | Section headings |
| `body` | 15 | 22 | — | Body text |
| `bodyStrong` | 15 | 22 | — | Strong body text |
| `caption` | 13 | 18 | tabular-nums | Small details, numbers |

## Border Radius

Two-radius hierarchy:
- `sm`: 8px — small elements, avatar corners
- `md`: 10px — general purpose
- `lg`: 14px — cards, containers
- `xl`: 18px — hero surfaces

No `pill` radius 999 — Spoticheck uses standard rounded corners.

## Border System

**No elevation — hairline borders only.**

- Default border: 1px solid `colors.border` (`#33415F`)
- Border strong: 1px solid `colors.borderStrong` (`#4B5B78`)
- No box-shadows on cards — borders replace elevation
- Focus-visible: `box-shadow: 0 0 0 3px var(--card), 0 0 0 5px var(--fy-600)`

## Component Patterns

### Buttons

Must feel responsive with press feedback:

| Variant | Background | Text | Border |
|---------|-----------|------|--------|
| Primary | `#F59E0B` | `#0F172A` | none |
| Primary Pressed | `#D97706` | `#0F172A` | none |
| Secondary | `surfaceElevated` (`#232E48`) | `text` (`#F8FAFC`) | 1px `border` (`#33415F`) |
| Ghost | transparent | `textMuted` (`#94A3B8`) | none |
| Danger | transparent | `danger` (`#F87171`) | 1px `dangerSoft` (`#3B1E1E`) |

Press state: `transform: scale(0.97)` + `opacity: 0.75`

Sizes:
- Medium: min-height 52px, padding horizontal `xl` (24px)
- Small: min-height 40px, padding horizontal `lg` (16px)

### Cards

Border-only, no elevation:
- Background: `surface` (`#1C2540`)
- Border: 1px `border` (`#33415F`)
- Border radius: `lg` (14px)
- No box-shadow

Pressed state: `opacity: 0.8` (subtle, no scale transform)

### Status Indicators

Animated dot pills (150ms ease-out):
- Paid: `success` (`#4ADE80`) on `successSoft` (`#123122`)
- Overdue: `danger` (`#F87171`) on `dangerSoft` (`#3B1E1E`)
- Unpaid: `textMuted` (`#94A3B8`)

### Empty States

- Dashed border container, radius lg (14px)
- Padding: `xl` (32px)
- Primary icon in `primary` (`#F59E0B`)
- Heading: displayMedium (19px, Bricolage Grotesque 600)
- Body: body (15px, Figtree 400) in muted color
- Action button: Primary variant

## Animation Principles

### Should This Animate at All?

| Frequency | Decision |
|-----------|----------|
| 100+ times/day | No animation. Ever. |
| Tens of times/day | Remove or drastically reduce |
| Occasional | Standard animation |
| Rare/first-time | Can add delight |

**Never animate keyboard-initiated actions.**

### Duration Guidelines

| Element | Duration |
|---------|----------|
| Button press feedback | 100-160ms (Spoticheck uses `duration-200`/`duration-300` utilities) |
| Tooltips, small popovers | 125-200ms |
| Dropdowns, selects | 150-250ms |
| Modals, drawers | 200-500ms |
| Marketing/explanatory | Can be longer |

**Rule: UI animations stay under 300ms.**

### Easing Curves (Spoticheck adapted from Fernly)

Four easing curves from the codebase:
- `E_OUT`: `cubic-bezier(0.22, 1, 0.36, 1)` — strong ease-out (most UI)
- `E_P4`: `cubic-bezier(0.16, 1, 0.3, 1)` — ease-out with early start
- `E_IN`: `cubic-bezier(0.4, 0, 1, 1)` — ease-in (rarely used for UI)
- `E_INOUT`: `cubic-bezier(0.65, 0, 0.35, 1)` — ease-in-out

**Never use `ease-in` for UI animations.** It starts slow, making the interface feel sluggish.

### Perceived Performance

- A faster-spinning spinner makes loading feel faster (same load time, different perception)
- A 180ms dropdown feels more responsive than a 400ms one
- Instant tooltips after the first one open make the toolbar feel faster

### Accessibility: prefers-reduced-motion

```css
@media (prefers-reduced-motion: reduce) {
  .fy-root *, .fy-root *::before, .fy-root *::after {
    transition-duration: .01ms !important;
    animation: none !important;
  }
```

Applied globally in Spoticheck's STYLE block. Reduced motion means:
- No transition animations
- No keyframe animations  
- Instant state changes
- Only opacity/color changes that aid comprehension

### Touch Device Hover States

```css
@media (hover: hover) and (pointer: fine) {
  .element:hover {
    transform: scale(1.05);
  }
}
```

Gated behind this media query to prevent false positives on touch devices.

## Performance Rules

### Only animate transform and opacity

These properties skip layout and paint, running on the GPU. Avoid animating `padding`, `margin`, `height`, or `width`.

### CSS variables are inheritable

Changing a CSS variable on a parent recalculates styles for all children. Update `transform` directly on the element instead of using `style.setProperty()`.

### Motion hardware acceleration

From `motion` 14.2, shorthand properties (`x`, `y`, `scale`, `rotate`) are hardware-accelerated. Before 14.2, use full `transform` string for hardware acceleration.

### CSS animations beat JS under load

CSS animations of `transform` and `opacity` run on the compositor, off the main thread. Use CSS for predetermined animations; JS for dynamic, interruptible ones.

## Design Review Checklist

| Issue | Fix |
|-------|-----|
| `transition: all` | Specify exact properties: `transition: transform 200ms var(--ease-out)` |
| `ease-in` on UI element | Switch to `ease-out` (`cubic-bezier(0.22, 1, 0.36, 1)`) or custom curve |
| Duration > 300ms on UI element | Reduce to 150-250ms |
| Hover animation without media query | Add `@media (hover: hover) and (pointer: fine)` |
| Keyframes on rapidly-triggered element | Use CSS transitions for interruptibility |
| Inconsistent spacing | Use `spacing.*` tokens (xs: 4, sm: 8, md: 12, lg: 16, xl: 24) |
| Inconsistent typography | Use `typography.*` tokens (Bricolage Grotesque display, Figtree body) |
| Inconsistent border radius | Use `radii.*` tokens (sm: 8, md: 10, lg: 14, xl: 18) |
| Inconsistent color usage | Follow color system: amber primary only, green/red for status states only, gray for backgrounds |
| Missing reduced motion support | Add `@media (prefers-reduced-motion: reduce)` block (global in Spoticheck) |
| Hover states without `:focus-visible` | Add focus-visible styles for keyboard navigation |
| Using box-shadow for elevation | Replace with hairline borders (1px) — Spoticheck is "no elevation" system |
| Wrong contrast levels | Verify WCAG AA floors against `background: #0F172A` |
| Incorrect color reserved usage | Amber only for primary actions, green/red only for payment states, gray for everything else |

---

## Redesign Roadmap (Step by Step)

### Phase 1: Signup Page
- [ ] Update form layout with new spacing scale
- [ ] Redesign input components with consistent border radius (`lg`: 14px)
- [ ] Style primary CTA button with amber (`#F59E0B`) and pressed state (`scale(0.97)`)
- [ ] Add secondary sign-in option (ghost style)
- [ ] Update error/success messaging with status pill colors
- [ ] Implement `prefers-reduced-motion` for form animations
- [ ] Optimize contrast for form labels vs. inputs

### Phase 2: Homepage/Dashboard
- [ ] Redesign card components with border-only styling (no elevation)
- [ ] Update stat cards with new typography scale
- [ ] redesign project/kanban grid with 12-column layout at 1280px+
- [ ] Implement animated dot status indicators for task statuses
- [ ] Redesign navigation with consistent border radius and spacing
- [ ] Add hover states gated behind `@media (hover: hover) and (pointer: fine)`
- [ ] Update time tracker component with new styling
- [ ] redesign avatar components with consistent sizing

### Phase 3: Settings Page
- [ ] Redesign theme toggle with consistent styles
- [ ] Update accent color controls keeping amber primary
- [ ] Redesign notification switches with consistent toggle style
- [ ] Update profile form components
- [ ] Add reduced motion support for all settings animations
- [ ] Implement color contrast verification for all input states

### Phase 4: Additional Pages
- [ ] Tasks view — drag state, status indicators, empty states
- [ ] Calendar view — event cards, navigation, day cells
- [ ] Analytics — KPI cards, sparklines, charts
- [ ] Help center — empty states, navigation, accordion styles

---

## Color Usage Guidelines

### Amber (`#F59E0B` / `#F59E0B`)
- **Use for**: Primary actions, CTA buttons, money figures, highlighted text
- **Avoid for**: Backgrounds (use `primarySoft: #3A2C11` for subtle amber), borders, non-action elements
- **Pressed state**: `#D97706` with `transform: scale(0.97)` + `opacity: 0.75`

### Green/Success (`#4ADE80`)
- **Use for**: Paid status, successful actions, positive figures
- **Avoid for**: Primary actions, destructive actions
- **Soft background**: `#123122`

### Red/Danger (`#F87171`)
- **Use for**: Overdue status, destructive actions, error states
- **Avoid for**: Primary actions, success states
- **Soft background**: `#3B1E1E`

### Gray/Muted (`#8899B0` / `#94A3B8` / `#646d67`)
- **Use for**: Secondary text, disabled states, subtle backgrounds, borders
- **Avoid for**: Primary text, CTA elements, interactive elements without disabled state
- **Contrast floors**: Muted 7.0, Muted-on-soft 5.5 (monitor)

### Background Colors
- **Light**: `#0F172A` — consistent across themes
- **Surface**: `#1C2540` — cards, containers
- **Surface Elevated**: `#232E48` — hero areas, modals
- **Surface Muted**: `#2A3654` — subtle backgrounds, dividers

---
This DESIGN.md is based on Fernly design principles adapted to Spoticheck's original color palette. All color values are taken from Spoticheck's `src/lib/theme.ts`.

Roadmap follows a step-by-step redesign approach starting with signup, then homepage, then settings page, and continuing through all application pages.