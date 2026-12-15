# Matungulu Skills · design spec

## 0. Brief
A free community directory of fundis in Matungulu Sub-County. Visitors are residents on cheap Android phones and mobile data, looking for someone nearby they can call today. The page must feel local, trustworthy and well made, and stay very light: no video, no animation libraries, no third-party requests.

Mood: **warm, grounded, trustworthy.**

**Signature:** the rotating question headline on a bright, sunlit inset panel (`--sun #ffe3b3`): "Need a *welder* in *Tala*?" The skill and the ward change together every 2.8 s (welder/Tala, Wi-Fi installer/Kyeleni, tailor/Matungulu East, mechanic/Matungulu North, painter/Matungulu West). It says what the site does and that it is local, in one line. A giant ghost "MATUNGULU" word sits at the panel's bottom edge for depth.

No media: none of the shelf footage fits a Kenyan fundi directory, and video would cost visitors data.

## 1. Stack
The existing Next.js 16 app router, Tailwind v4. Fonts self-hosted with `next/font/google`. Icons are inline SVG in `components/Icons.tsx`. No emoji in the UI.

## 2. Fonts
| Role | Family | Weights | Used on |
|---|---|---|---|
| Display accent | Instrument Serif | 400 italic | rotating words, accent words in h2s, Swahili names, wordmark "skills" |
| UI / body / headline | Inter (variable) | 400/500/600 | everything else |

## 3. Colour tokens
```css
--paper:  #f6f3ec;   /* page bg, html+body first rule */
--ink:    #13241a;   /* text, dark panels */
--muted:  #5d6b62;
--line:   rgb(19 36 26 / 0.12);
--accent: #c4541c;   /* murram red. Only on: primary CTA fill, rotating words, eyebrow dot */
--accent-soft: #e8945f; /* accent on dark surfaces */
--sun:    #ffe3b3;   /* bright hero panel; CTA band uses --accent */
```
Text on the sun panel: ink at 100 (H1) / 75 (sub) / 60 (labels); rotating words in --accent. The CTA band is --accent with paper text and a paper button. Selection colour is the accent at 25% alpha. Exception: WhatsApp buttons keep WhatsApp green (#25D366), because people recognise it instantly.

## 4. Surfaces
- Cards: white, 1px `--line` border, radius 24px, no shadow; hover border goes to ink at 30%.
- Buttons are pills. Primary: accent fill, white, 15px/500, padding 12×22px. Secondary: white with a line border. `:active` scale .97.
- Fields: white, radius 14px, 1px line border, focus ring 3px accent at 20%.
- Grain: an SVG fractal-noise overlay on `body::after`, opacity .05, `pointer-events:none`.

## 5. Layout
- Container max-width 72rem; gutters 20px mobile, 32px desktop.
- **Header** (all pages, on paper): wordmark left ("Matungulu" Inter 600 −0.02em + " skills" Instrument Serif italic 22px). Links "Browse", "About" at 14px muted. CTA pill "List my skill" in ink.
- **Hero** (home): an inset panel, `margin: 8px 12px`, radius 32px (20px on mobile), bg sun, padding `clamp(28px,6vw,72px)`, `overflow:hidden`, min-height `min(86vh, 760px)`. Flex column with the content pinned to the bottom.
  - Eyebrow: 6px accent-soft dot + "Matungulu Sub-County · Machakos". 12px, uppercase, tracking .2em, paper 55%.
  - H1 on 3 lines: "Need a" / `<skill>` / "in `<ward>`?". Inter 500, `clamp(44px, 8.4vw, 112px)`, line-height .98, tracking −0.045em. The rotating words are Instrument Serif italic in accent-soft, tracking −0.02em. Each rotating line has a fixed height (1 line box, `overflow:hidden`) so nothing shifts. The `aria-label` holds the static "Need a fundi in Matungulu?" and the animated spans are `aria-hidden`.
  - Sub: max-width 34rem, 17px/1.55, paper 75%. "Welders, tailors, Wi-Fi installers, mechanics: find skilled people near you and call or WhatsApp them directly. No fees, no middlemen."
  - Search pill: max-width 40rem, white, radius 999px, padding `6px 6px 6px 20px`. The input fills the space, the ward select is 160px with a left divider (hidden under 560px, where the select moves below as a full-width field), and the submit is a 48px accent circle with an arrow.
  - Secondary link under the search: "Have a skill? List it free →", 15px, paper 80%, underline grows from the left.
  - Quiet strip: "42 skills | 6 kinds of work | 5 wards | KSh 0 to use", 13px, paper 55%, pipes at 25%.
  - Ghost word "MATUNGULU": Inter 600, 19vw, tracking −0.06em, white at 30%, absolutely positioned at bottom −0.18em, `left:-0.04em`, nowrap, `aria-hidden`.
- **Kinds of work:** label "[ 01 ]  Kinds of work" (12px uppercase, tracking .2em, muted). H2 "Six kinds of work, *forty-two skills.*" (`clamp(30px,4.4vw,52px)`, Inter 500, −0.035em, accent words in serif italic muted). Then rows divided by 1px lines, with a desktop grid of `64px 1fr 1.6fr`: index "01" (13px, tabular, muted), name (22px/500 + Swahili name as 17px serif italic muted below), skill chips (14px, white pills with line borders, hover ink border). On mobile the rows stack.
- **Recently listed:** label "[ 02 ]  Recently listed", h2 "New faces *this week.*", cards in 2 columns.
- **CTA band:** a dark panel like the hero, radius 32px, h2 "Got a skill? *List it free.*", the sub "It takes five minutes. Photos and certificates are optional.", and the primary button.

## 6. Motion (CSS only)
Hero entrance, easing `cubic-bezier(.22,1,.36,1)`, 0.8s, opacity 0→1 + translateY 24px→0. Delays: eyebrow .05s, H1 lines `.12 + i*.1s` (masked rise from 105%), sub .45s, search .55s, link .62s, strip .7s.
Rotation: every 2800 ms the old words leave to translateY(−105%) and the new ones come in from 105%, over 650 ms with the same easing. The skill and the ward rotate together. It pauses when the tab is hidden.
Hovers: 200ms colour/border. `prefers-reduced-motion`: no entrance, no rotation (the first pair stays).
