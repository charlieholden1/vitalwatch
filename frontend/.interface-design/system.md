# VitalWatch Design System

## Direction

**Personality:** Data & Analysis
**Foundation:** Cool navy — health telemetry at night
**Depth:** Borders-only (no drop shadows, no layered shadows)
**Feel:** Numbers-first, hairline structure, quiet clinical focus — the ward-at-3am monitor glowing beside a bed, not a consumer fitness app

## Exploration (how this direction was chosen)

**Domain concepts** — what lives in this product's world:
- Cardiac rhythm / ECG waveform
- Pulse oximeter clip with red LED
- Clinical bedside monitor
- Resting telemetry during a sleep study
- Fitness band bezel pressed against a wrist
- Nurse-station amber alarm
- Blood-oxygen saturation curve

**Color world** — what colors exist naturally in this domain:
- Cardiac-monitor sky-blue (modernised from old CRT green)
- Pulse-ox red (finger-clip LED, also alarm color)
- Ward navy — deep blue-black of the room at night
- Clinical linen off-white for headings
- Slate floor / stainless equipment grey
- Amber from the triage board
- Desaturated green for "in range" readings (not playful mint)

**Signature** — unique to VitalWatch:
- **The pulse dot.** A small sky-blue dot next to the logo that pulses at the user's current heart rate. Ambient, always-on vital sign in the navbar. When HR exceeds the max threshold, it shifts to danger red and quickens. No other product needs this.

**Defaults rejected:**
- Default: Metric cards with big emoji icons and colored pastel borders → hairline-bordered cards with uniform 28×28 icon chips in a muted inset container
- Default: Gradient avatar circle → flat slate wristband-style avatar, initials in tabular mono
- Default: Status badges on every metric card → status expressed by the metric value's color shift; badges reserved for *mutable* states (Sync status, Alert status)
- Default: Radial-gradient login background → flat navy with single hairline card, lets the number-first aesthetic extend to the auth screen

## Tokens

### Spacing
Base: **4px**
Scale: `4, 8, 12, 16, 20, 24, 32, 48, 64`

### Surfaces (same hue, small lightness lifts)
```
--surface-0:     #0a0f1e   /* base canvas, page + navbar */
--surface-1:     #0f1527   /* card, metric tile */
--surface-2:     #141c33   /* elevated: popover, tooltip */
--surface-inset: #060a14   /* inputs, code, "receive-content" surfaces */
```

### Borders (low-opacity white, progression by importance)
```
--border-subtle: rgba(255, 255, 255, 0.04)
--border:        rgba(255, 255, 255, 0.06)
--border-strong: rgba(255, 255, 255, 0.10)
--border-focus:  rgba(14, 165, 233, 0.45)
```

### Text (four levels — use all four)
```
--fg-primary:   #f9fafb   /* page titles, hero numbers */
--fg-secondary: #cbd5e1   /* body, card titles */
--fg-tertiary:  #94a3b8   /* labels, axis ticks, metadata */
--fg-muted:     #475569   /* disabled, placeholder, faint */
```

### Accent — single (only used for interactive + user vital highlight)
```
--accent:     #0ea5e9
--accent-dim: rgba(14, 165, 233, 0.14)
```

### Semantic (desaturated for dark, used only where meaning applies)
```
--success:     #34d399   --success-dim: rgba(52, 211, 153, 0.13)
--warning:     #f59e0b   --warning-dim: rgba(245, 158, 11, 0.14)
--danger:      #ef4444   --danger-dim:  rgba(239, 68, 68, 0.14)
```

### Control tokens (dedicated — inputs are inset, not elevated)
```
--control-bg:        var(--surface-inset)
--control-border:    rgba(255, 255, 255, 0.08)
--control-focus:     var(--border-focus)
```

### Radius
```
--r-1: 4px    /* pill tags, tiny chips */
--r-2: 6px    /* buttons, inputs */
--r-3: 8px    /* chip containers */
--r-4: 12px   /* cards, alert banner */
--r-full: 999px
```

### Typography
Font: **Inter** (sans), **JetBrains Mono** (data)
Scale: `11, 12, 13 (body), 14, 16, 22, 36` (px)
Weights: 400, 500, 600
Data: mono + `font-variant-numeric: tabular-nums` — always

## Patterns

### Page header
- Title: 22px, weight 600, -0.4px tracking, `--fg-primary`
- Subtitle: 13px, `--fg-tertiary`, margin-top 4px
- Actions slot (range toggle, etc.) flush-right, baseline-aligned

### Card (base)
- Background: `--surface-1`
- Border: 1px solid `--border`
- Radius: `--r-4` (12px)
- Padding: 20px (symmetric)

### Metric card
- Extends Card
- Layout: label row → value row → footer row, min-height 148px
- Label: 11px uppercase, weight 600, `--fg-tertiary`, 0.6px tracking
- Icon chip: 28×28, `--surface-inset` bg, 1px `--border-subtle` border, 6px radius, 14px icon in `--fg-tertiary`
- Value: 36px JetBrains Mono, weight 500, tabular-nums, -1.2px tracking, `--fg-primary` by default
- Value color-shift (no badge): danger reading → value rendered in `--danger`; warning → `--warning`; normal → `--fg-primary`
- Unit: 13px mono, `--fg-tertiary`, baseline-aligned with value
- Footer: 12px body, `--fg-tertiary`; used for subtitle, progress, optional trailing data

### Badge (for *mutable* state only — not decoration)
- 3px 9px padding, radius `--r-full`, 10px uppercase, weight 600
- Variants: success / warning / danger / info / neutral
- Used for: alert severity, alert status, device sync status. NOT for "Normal" readings.

### Chart card
- Extends Card
- Header: title (14px / 600) + subtitle (12px `--fg-tertiary`) + inline trend arrow chip
- Body: recharts container, grid `rgba(255,255,255,0.04)`, axis stroke `var(--border)`
- Series: `--accent` for primary; `--success`/`--warning`/`--danger` only when semantic

### Button
- Height: 32px (sm) / 36px (default)
- Padding: 8px 14px (default), 6px 10px (sm)
- Radius: `--r-2`
- Font: 13px, weight 600, -0.1px tracking
- Primary: `--accent` bg, white fg; hover darkens
- Ghost: transparent, `--border-strong` border, `--fg-primary` fg
- Danger-ghost: transparent, `--danger` border + fg
- Transition: 150ms ease-out, background + border + color only

### Input
- Height: 36px
- Padding: 10px 12px (symmetric)
- Background: `--control-bg` (inset — darker than card)
- Border: 1px `--control-border`
- Radius: `--r-2`
- Focus: border `--control-focus`, no ring/glow
- Font: 13px, `--fg-primary`, placeholder `--fg-muted`

### Toggle switch
- 36×20 pill, base `--surface-2`, knob `--fg-tertiary`
- On: `--accent` bg, white knob
- Transition: 150ms ease-out

### Navbar
- Height: 60px
- Background: `--surface-0` (same hue as canvas — sidebar principle)
- Border-bottom: 1px `--border`
- Logo includes **pulse dot** (signature) — 8px sky-blue dot that animates at current HR rate; shifts to `--danger` above threshold
- NavLinks: 13px, weight 500, `--fg-tertiary`; hover → `--fg-primary`; active → `--accent` bg `--accent-dim`

### Avatar (flat — no gradient)
- Circle, background `--surface-2`, border 1px `--border-strong`
- Initials in JetBrains Mono, 11px / 600, `--fg-secondary`

## Decisions

| Decision | Rationale | Date |
|---|---|---|
| Borders-only depth | Dense health-dashboard; shadows would dilute the clinical feel and compete with chart marks. | 2026-04-17 |
| 4px spacing base | Divisible for tight tables + metric grids; matches ward-monitor density. | 2026-04-17 |
| Single accent (sky blue) | Carries action + user's vital — rejecting rainbow-dashboard default. | 2026-04-17 |
| Value color shift replaces status badge for readings | Makes the number itself tell the story — "numbers-first" direction. Badges reserved for mutable workflow states. | 2026-04-17 |
| Flat avatar, no gradient | Principles say color must mean something; the gradient was decoration. Slate wristband is more aligned with the domain. | 2026-04-17 |
| Pulse dot in navbar | Signature element — ambient vital only this product could have. | 2026-04-17 |
