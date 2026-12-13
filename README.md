# Excalidraw corner radius

> **Official ModJolt catalog mod.**

Small, medium or large corner radius for round rectangles, per rectangle, in [Excalidraw](https://github.com/excalidraw/excalidraw) **0.18.1**. Medium is exactly today's radius.

![Small, medium (stock) and large corner radius](images/after-small-medium-large.png)

## Try this mod

**Where it works** (ModJolt 0.4.0-rc.2, adding this mod as someone else's code):

| System | This mod | How we know |
|---|---|---|
| macOS (Apple silicon) | Not supported in 0.4.0-rc.2 | Its checks drive a browser, and on macOS ModJolt starts no browser for someone else's code. After your approval the import stops with the reason; `modjolt abort` leaves the mod out. |
| Linux | Not yet verified | This mod's checks have not been run on Linux yet. |

Build notes: Node.js 22. Yarn via Corepack. Builds the app before its checks.

For Linux: paste this into Claude Code on a Linux machine. This mod is not yet verified on Linux; browser checks of someone else's mods are verified there only in the maintainers' virtual machines, never on real hardware. On a Mac it stops after your approval (see above).

```text
Give me Excalidraw with this exact mod: https://github.com/modjolt/excalidraw-corner-radius/tree/3de2e478964ae31be4beaf215f7048cbfb924e2b/corner-roundness and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.4.0-rc.2 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is 09773da947a08d640c4d4aff7e0b2ada770cc4765cc15750557ea306b13207db. Use a fresh copy of the Excalidraw version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `3de2e478964ae31be4beaf215f7048cbfb924e2b`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on macOS (Apple silicon) or Linux ([see PLATFORMS](https://github.com/modjolt/modjolt/blob/main/docs/PLATFORMS.md)), Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), on Linux also bubblewrap and Chromium from the distribution (not a snap), and about 10 GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** A **Corner radius** choice (S / M / L) under Edges when a selected rectangle has Round edges. S is 16 px, M is today's 32 px, L is 64 px (and on small boxes up to 40% of the shorter side instead of 25%). The choice is saved in the element's existing `roundness.value` field; stock Excalidraw opens the file (it caps L at a quarter of the shorter side). Rectangles and diamonds you don't touch are byte-for-byte as in stock. Three fixed sizes, one radius for all four corners, rectangles only; verified on v0.18.1 only. It answers [excalidraw#3600](https://github.com/excalidraw/excalidraw/issues/3600); the upstream path is [excalidraw#12089](https://github.com/excalidraw/excalidraw/pull/12089). It changes your own local copy of Excalidraw, not excalidraw.com.

**[What it changes, its checks and evidence →](corner-roundness/README.md)** · **Did it work for you? [Tell us](https://github.com/modjolt/modjolt/issues/new?template=it-worked.yml&title=Worked%3A%20modjolt/excalidraw-corner-radius%20on%20%3Csystem%3E)** (two minutes, optional) · Problems with this mod: open an issue here (no tokens, private files or personal drawings). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by the Excalidraw project; the code change follows Excalidraw's MIT licence ([UPSTREAM-LICENSE](corner-roundness/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of Excalidraw, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*
