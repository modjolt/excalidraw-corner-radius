# excalidraw/excalidraw: Corner radius for Excalidraw rectangles

_In the author's words:_ Set roundness (border radius) of a rectangle: when a rectangle has Round edges, let me choose how round its corners are (smaller / standard / larger), per rectangle, saved in the drawing (excalidraw/excalidraw#3600)

## What it does

**Benefit:** Excalidraw rectangles offer only "Sharp" or "Round" edges, and Round always uses the same radius (32 px, or a quarter of the shorter side on smaller boxes). This mod adds a **Corner radius** choice (**S / M / L**) to the properties panel, under Edges, whenever a selected rectangle has Round edges. S is half the standard radius (16 px), L is double it (64 px, and on smaller boxes up to 40% of the shorter side instead of 25%, so small boxes get rounder too). M is today's radius. The choice is per rectangle and is saved with the drawing.

Answers [excalidraw/excalidraw#3600 "Set roundness (border radius) of a rectangle?"](https://github.com/excalidraw/excalidraw/issues/3600).

![After: S, M (stock) and L corners on a large and a small box](images/after-small-medium-large.png)

![After: the Corner radius choice in the properties panel](images/after-panel.png)

- **Verified on:** Excalidraw **v0.18.1** (commit `a2ec2889babf`).
- **Default unchanged:** a rectangle or diamond whose radius you never touch is drawn and exported byte-for-byte as in stock v0.18.1, and nothing is added to it in the file.
- **Saved in the drawing:** the radius lives in the element's own `roundness.value` field (16 or 64; M stores nothing), a field the Excalidraw file format already has and stock Excalidraw already reads. A drawing made with the mod opens in stock v0.18.1 with S corners exactly as here and L corners rounder than standard but capped at a quarter of the shorter side (measured once by hand on the stock build: a 300x200 L box shows radius 50 instead of 64; not a registered check).

**Checks** (headless Chrome against the built app; the SVG comes from the app's own *Export image > SVG*; the service worker is bypassed):

- `radius-small-large` (proof, fails without the mod: there is no "Corner radius" in the panel): four round, filled rectangles. It picks **Small** for one 300x200 box, **Large** for another 300x200 box and for a small 160x80 box, from the properties panel, then exports SVG and measures each corner radius. Measured: 32 to 16 (Small), 32 to 64 (Large), 20 to 32 (Large on the small box). The untouched box must be byte-identical. The values must be in the saved drawing (`roundness.value` 16 / 64; nothing on the untouched box), must survive a page reload, and picking **Medium** must give back exactly the stock SVG and leave no value in the drawing.
- `default-unchanged` (guard): 14 shapes: sharp, round and legacy-round rectangles at 300x200, 900x500, 128x128 (where the fixed radius takes over), 120x80, 40x24 and 10x10 (where the radius is capped), a sloppy hachure-filled one, a rotated thick one, a tall dashed rough one, and sharp and round diamonds (one small and sloppy). Their exported SVG paths and measured radii must match values and a SHA-256 fingerprint recorded from stock v0.18.1 with the same script, and the saved drawing must keep every shape's roundness exactly as it was, with no `customData`.
- The app's own tests (`modjolt test`: 13 vitest files, 308 tests of which 8 are skipped upstream, covering transform, bounds, newElement, restore, clipboard, flip, actionStyles, regression, context menu, excalidraw, history and both export suites) pass with the mod, the same as on untouched v0.18.1.

**Limits**

- Three sizes, not a free slider or on-canvas handles (the issue discussed both). One radius for all four corners.
- Rectangles only, plus images, iframes and embeds, which use the same rounding (not covered by a check). Diamonds keep their proportional rounding: no choice is shown for them.
- New rectangles always start at M; there is no "current radius" for the rectangle tool. Switching Edges to Sharp and back to Round resets to M.
- The label "Corner radius" is in English only; other languages fall back to English.
- Collaboration rooms and Excalidraw+ were not tested. People without the mod see S corners the same and L corners less round (see above).
- Upstream has moved this code on `main` (`getCornerRadius` is now in `packages/element/src/utils.ts`, and the panel code is being refactored, #12774). The mod will need porting on the next release.

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export corner-roundness --url <its GitHub address, pinned to a commit>`)._

## What changes

- `packages/excalidraw/actions/actionProperties.tsx`
- `packages/excalidraw/actions/types.ts`
- `packages/excalidraw/components/Actions.tsx`
- `packages/excalidraw/constants.ts`
- `packages/excalidraw/locales/en.json`
- `packages/excalidraw/shapes.tsx`

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/excalidraw/excalidraw.git |
| Base / mod version | v0.18.1 (`a2ec2889babf`) / mod `ad4697728d99` |
| Last tested | VERIFIED on v0.18.1 · darwin-arm64 · Node 22.22.1 · 2026-12-12 |
| Behavioral checks | `radius-small-large` (fail without the mod, pass with it); guards: `default-unchanged` (must not change) |
| Application regression coverage | `modjolt test` run by the author on 2026-12-12: 13 relevant test files (308 tests, 8 skipped upstream) pass, no failures added against untouched v0.18.1 |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts). The app then runs with your own rights |
| Dependencies | none |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep corner-roundness as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update excalidraw/excalidraw or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays.

## Credits and license

- Excalidraw is made by the Excalidraw authors and contributors.
- Prior work on this request: open upstream pull requests #12089 by TrecentSpace (Jorge Andres F), a Roundness percent slider that also stores the radius in `roundness.value`; #11948 by gitgud5000, #10811 by bmilne1981 and #10037 by shawnjchandra (per-corner radius). None is merged; #12089 is the most recent. This mod borrows the idea of using the existing `roundness.value` field, not their code.
- Upstream: [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw.git), MIT; its notice: [UPSTREAM-LICENSE](UPSTREAM-LICENSE). The code change is a modification of excalidraw/excalidraw and is shared under its licence.
- This mod: ModJolt
- Independent mod, not endorsed by the excalidraw/excalidraw project. Made with ModJolt (this line may be removed; licence notices stay).
