# Template 1: Design notes (v4)

## Lessons from the reference decks (powerpointboy.com)

| Principle | What the references do | What v1-v3 did wrong |
|---|---|---|
| The photo is the hero | A real, relevant photo covers 40-60% of most slides | Placeholder "bokeh" images with no subject |
| One shape language | GreenLIGHT uses only curves, Adhesives only diagonals | Mixed rings, dot grids, diagonal bands, hexagons, chevrons |
| Accent = meaning | Yellow only on the peak bar or the keyword | Amber put on random items (3rd agenda item, one department) |
| Restrained palette | 1 brand color + black/white/grey | 5 different fills in one chevron row |
| Depth through layering | Cards and icons overlap the photo edge | Everything sat in separate boxes |
| Two-tone titles carry meaning | Keyword in brand color, strong contrast | Thai words split at random, two teals too close to read |
| Readable text | Body text clearly legible | 14pt Sarabun read like 12pt; tiny footer text |

## Rules for v4

1. **Shape language: the circle.** Photos are cut as circles, arcs that bleed off the slide edge, or arches (rounded top).
   Nothing else decorates the slide except a small amber ring that holds the page number.
2. **Palette (60/30/10):** white + mist `EAF1EF` / deep teal `0B4F4A` / amber `F2A33A`.
   Amber appears at most once per slide, and only to mark the most important item.
3. **Type:** Prompt Bold for headings and numbers; Sarabun for body text.
   Titles 36pt (cover 44pt), body 16-18pt, captions 14pt minimum.
4. **Two-tone titles only on dark slides** (white + amber keyword). Light slides get a teal title with a short English eyebrow line above it.
5. **Grid:** 0.6" side margins; content titles always at the same spot (top-left); content zone y = 1.9"-6.9".
6. **Layering:** at least one element overlaps a photo edge on photo slides (icon, stat card).
7. **Photos are real PowerPoint picture placeholders** already cut to shape: click the icon, pick a photo, and it is cropped to the shape.
8. **Reusable components:** icon-in-circle, stat card, and a mist "key takeaway" band.

## Build

```bash
npm install pptxgenjs react-icons react react-dom sharp   # once
NODE_PATH=$PWD/node_modules node build.js out.pptx          # template with real picture placeholders
PREVIEW=1 NODE_PATH=$PWD/node_modules node build.js prev.pptx   # same deck with grey "photo" fills, for previews
```

Picture placeholders are created as body placeholders whose prompt starts with `PIC:<shape>`,
then `fixPicturePlaceholders()` rewrites them to `type="pic"` with the ellipse or arch geometry.
