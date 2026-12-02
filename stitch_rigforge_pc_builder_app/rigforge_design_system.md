---
name: "RigForge Design System"
description: "High-tech dark-mode hardware enthusiast design system with obsidian surfaces, sharp geometric borders, neon cyan and electric purple accents, and tabular monospace technical specs."
---

## Overview

RigForge is a high-precision PC hardware catalog and custom PC builder built for hardware enthusiasts, gamers, and system integrators. The interface feels like a calibrated hardware telemetry console: deep obsidian surfaces recede to let illuminated component renders, thermal/wattage readouts, and compatibility signals stand out with razor-sharp clarity.

The aesthetic combines **High-Contrast Technical Brutalism** with **Tactile Hardware Telemetry**: crisp 1px geometric borders, deliberate neon cyan (`#00F0FF`) primary actions, electric purple (`#8A2BE2`) secondary highlights, and strict tabular monospace typography for clocks, TDP, and compatibility metrics.

## Colors

The palette anchors on a deep obsidian canvas (`#0B0D11`) and elevated dark slate cards (`#151922`), paired with high-energy Neon Cyan (`#00F0FF`) for primary actions and Electric Purple (`#8A2BE2`) for secondary highlights and comparison/builder accents.

- **Obsidian & Slate Surfaces:** Provide a zero-glare dark-mode foundation (`#0B0D11` base, `#151922` card containers, `#1E2431` elevated interactive layers).
- **Neon Cyan (`#00F0FF`):** Primary brand and action color for active states, primary CTAs, and glowing focus rings.
- **Electric Purple (`#8A2BE2`):** Secondary accent for brand badges, builder highlights, and comparison tags.
- **Compatibility States:** Neon Green (`#10B981`) strictly indicates 100% compatibility; Neon Crimson (`#FF3366`) strictly indicates socket mismatches, wattage overloads, or destructive actions.

```yaml
colors:
  obsidian: "#0B0D11"
  dark-slate: "#151922"
  neon-cyan: "#00F0FF"
  electric-purple: "#8A2BE2"
  primary: "#00F0FF"
  on-primary: "#002022"
  primary-container: "#00363A"
  on-primary-container: "#7DF4FF"
  secondary: "#8A2BE2"
  on-secondary: "#FFFFFF"
  secondary-container: "#2C0051"
  on-secondary-container: "#EFDBFF"
  surface: "#0B0D11"
  on-surface: "#EEF0FD"
  surface-container: "#151922"
  on-surface-container: "#EEF0FD"
  surface-container-high: "#1E2431"
  on-surface-variant: "#A8ABB7"
  outline: "#434751"
  outline-variant: "#2C303A"
  success: "#10B981"
  on-success: "#002113"
  success-container: "#003824"
  on-success-container: "#6FFBBE"
  error: "#FF3366"
  on-error: "#1A0007"
  error-container: "#400011"
  on-error-container: "#FFD9DC"
  warning: "#F59E0B"
  on-warning: "#241400"
  warning-container: "#3B2200"
  on-warning-container: "#FCD34D"
```

## Typography

RigForge uses a three-role technical type hierarchy: **Space Grotesk** for geometric, futuristic headlines and component model names, **Ubuntu** for clean, legible body copy and navigation labels, and **Space Mono** with `tabular-nums` for wattage meters, clock speeds, TDP figures, and specification tables.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Space Grotesk"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Space Grotesk"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Ubuntu"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Ubuntu"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Ubuntu"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Ubuntu"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Ubuntu"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Ubuntu"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-lg:
    fontFamily: "Space Mono"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  mono-md:
    fontFamily: "Space Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Space Mono"
    fontSize: 11px
    fontWeight: 400
    lineHeight: 14px
    letterSpacing: 0.25px
```

## Layout & Spacing

Designed mobile-first for a `390px` viewport with a persistent bottom navigation bar (`64px` height + safe area) and a sticky top header (`56px` height) carrying the screen identity or brand mark on the left and the `PT | EN` segmented language toggle on the right. Content uses a 4px/8px grid with `16px` horizontal page padding and `12px`–`16px` vertical card gaps.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 24px
  page-margin: 16px
```

## Elevation & Depth

Hierarchy relies on **tonal surface stepping** (`#0B0D11` -> `#151922` -> `#1E2431`) paired with **crisp 1px geometric borders** (`#2C303A` default, `#434751` interactive hover, and subtle `0 0 12px rgba(0, 240, 255, 0.18)` neon cyan glow reserved strictly for active search inputs, primary CTAs, and active builder slots). Heavy drop shadows are avoided to preserve crisp edge definition on dark OLED/obsidian surfaces.

## Shapes

Sharp, engineered corner radii reinforce the precision hardware aesthetic. Cards and input containers use `8px` (`DEFAULT`) or `6px` (`sm`), while pill-shaped status indicators, category chips, and the `PT | EN` language switcher use `full` (`9999px`) for instant visual contrast against rectangular hardware cards.

```yaml
rounded:
  none: 0px
  xs: 2px
  sm: 4px
  DEFAULT: 6px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel mechanical and instantaneous. Button presses, filter chip selections, and `PT | EN` language switches resolve in `120ms` with crisp `ease-out` curves. Drawer and modal transitions enter in `220ms`. Respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and `color`/`border-color`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Direct, technical, and enthusiast-grade. Avoid marketing fluff or generic adjectives.
- **Capitalisation:** Sentence case for descriptions and empty states; concise Title Case for component names, section headers, and primary CTAs (`+ Add to Build`, `Load into Builder`, `Save Rig Locally`).
- **Bilingual (`PT | EN`):** Every screen supports seamless switching between English (`EN`) and Portuguese (`PT`), keeping technical unit abbreviations (`W`, `MHz`, `GHz`, `GB`, `AM5`, `PCIe 5.0`) universal across both languages.
- **Numbers & Units:** Always format wattage, clock speeds, and capacities in monospace `tabular-nums` (e.g., `485W / 750W`, `5.7 GHz`, `170W TDP`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Searchbar** → `@components/searchbar.html` — `searchbar-standard`, `searchbar-with-suggestions`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
