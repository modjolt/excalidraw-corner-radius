# Excalidraw corner radius

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by the Excalidraw project.

![Small, medium (stock) and large corner radius](images/after-small-medium-large.png)

**Try it now, nothing to install:** download [`excalidraw-5-mods.html`](https://github.com/modjolt/modjolt/releases/download/most-wanted-demo-1/excalidraw-5-mods.html) (8 MB) and open it in your browser. It is Excalidraw 0.18.1 with this mod and four others, and it works offline.

Small, medium or large corner radius for round rectangles, per rectangle, in [Excalidraw](https://github.com/excalidraw/excalidraw) **0.18.1**. Medium is exactly today's radius.

**Asked for in** [excalidraw #3600](https://github.com/excalidraw/excalidraw/issues/3600) ([our answer](https://github.com/excalidraw/excalidraw/issues/3600#issuecomment-7650337046)).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. It also runs on Linux. Checked on Debian, in a virtual machine.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me Excalidraw with this exact mod: https://github.com/modjolt/excalidraw-corner-radius/tree/3de2e478964ae31be4beaf215f7048cbfb924e2b/corner-roundness and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the excalidraw version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `3de2e478964ae31be4beaf215f7048cbfb924e2b`.

## What it does and does not do

A **Corner radius** choice (S / M / L) under Edges when a selected rectangle has Round edges. S is 16 px, M is today's 32 px, L is 64 px (and on small boxes up to 40% of the shorter side instead of 25%). The choice is saved in the element's existing `roundness.value` field; stock Excalidraw opens the file (it caps L at a quarter of the shorter side). Rectangles and diamonds you don't touch are byte-for-byte as in stock. Three fixed sizes, one radius for all four corners, rectangles only; verified on v0.18.1 only. It answers [excalidraw#3600](https://github.com/excalidraw/excalidraw/issues/3600); the upstream path is [excalidraw#12089](https://github.com/excalidraw/excalidraw/pull/12089). It changes your own local copy of Excalidraw, not excalidraw.com.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-15, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. See Linux. |
| Linux | The app runs on Linux. | Debian 13 virtual machine. Code: Excalidraw v0.18.1, mod tree `3de2e478964ae31be4beaf215f7048cbfb924e2b`. Evidence: `corner-roundness/images/after-small-medium-large.png` in that tree. Checks: `radius-small-large` and `default-unchanged`. |

Checked with Node.js 22. Yarn via Corepack. Builds the app before its checks.

## Licence

Independent mod, not endorsed by the Excalidraw project; the code change follows Excalidraw's MIT licence ([UPSTREAM-LICENSE](corner-roundness/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
