# Brand: the Doxa logo

## Parts

- **Mark** (`public/brand/doxa-mark.svg`): a "D" drawn as a watch case. Flat left side,
  round right side, the crown at 3 o'clock, a 12 o'clock index and hands at 10:10 (the
  same calm pose as The Doxa Face). It is the app icon and favicon.
- **Wordmark** (`public/brand/doxa-wordmark.svg`): DOXA in drawn geometric caps, even
  stroke weight, wide spacing. Drawn as paths, so it never depends on a font loading.
- **Lockup** (`public/brand/doxa-logo.svg`): the mark takes the place of the D, so the
  logo reads D-O-X-A with the watch case as its first letter. The case is drawn on the
  wordmark's D outline at the same stroke weight; O, X and A are the wordmark's own.
  Decided Dec 2026: the earlier "mark beside DOXA" lockup showed the D twice.

All three are one colour. Ink (`#0a0a0a`) on light, paper (`#fafafa`) on dark. No
gradients, no second colour, no outline or shadow effects, no rounded container.

## In the app

- `app/components/ui/doxa-logo.tsx`: `DoxaMark`, `DoxaWordmark`, `DoxaLogo` (the lockup,
  `sm | md | lg` = 20, 24 and 36px tall). They draw in `currentColor`, so they follow the
  theme. `DoxaLogo` carries "Doxa" as screen-reader text; use it everywhere the brand
  name shows (header, menu, footer, admin, error pages).
- `lib/brand/logo-svg.ts`: the same shapes as strings for generated images; OG cards use
  `logoSvg` (alt "Doxa").
- Icons: `app/favicon.ico` (16, 32, 48), `app/icon.svg`, `app/apple-icon.png` (180),
  `public/icons/icon-192.png`, `icon-512.png` and `maskable-512.png` (mark inside the
  maskable safe zone). All are the paper mark on an ink square.

## Clear space and sizes

- Keep clear space of at least half the mark's height on every side.
- Smallest mark: 16px (favicon). Smallest lockup: 20px tall (the header), so the hands
  stay readable.
- The mark alone is for square spaces only: favicon, app icons, avatars. Anywhere the
  name is spelled out, use the lockup.

## Changing the logo

Edit the SVG masters first, then the React component and `lib/brand/logo-svg.ts` so the
three stay identical. Re-export the PNG and ICO icons from the icon SVG at the sizes
above (any SVG renderer works, for example resvg, then ImageMagick for the ICO).
