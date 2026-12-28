# Living Gallery

Plant a numbered print, lend it to an imaginary museum, and see what a decade of light does to the drawing. Rewind to any recorded step to try a different history.

**Development candidate.** All institutions and accounts are synthetic. The application runs locally with [Tevm](https://github.com/evmts/tevm), without a wallet, login or RPC endpoint. Never supply keys, personal data or funds. See [progress and limitations](PROGRESS.md).

![Living Gallery on the opening wall](docs/gallery.png)

## Follow a print through time

1. Take the gallery tour and open a work’s details.
2. Lend a print to a museum and advance the exhibition.
3. Zoom in and compare its appearance with the exposure history recorded by the contract.

Choose **Find** or press **Ctrl+K** or **⌘K** for the field guide. Search for a control on the current screen and use the arrow keys and Enter to focus it. Focusing a control leaves the decision to activate it with you. Escape closes the guide.

## Open the gallery

Use Node 24 and npm 11 in the project root. Installation needs registry access.

```sh
npm ci --ignore-scripts --no-fund --no-audit
npm run build
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173). The loopback server serves only built files. Use the same origin for repeat visits. Use Ctrl+C to stop it. The gallery needs HTTP to start its local worker. Its separate downloadable provenance viewer also works directly from a file.

## Try two futures

1. Choose **Plant seed**. Select Tidal Studies and enter seed 37. Set a title, then plant. Studio A owns the work in year zero.
2. Choose **Lend** and confirm Glasshouse. Choose **Advance time** and accept 10 years. The work reads 30 light units in year 10. Open **Provenance** to see mined receipts and the exact contract reads.
3. Choose **Rewind**, select the planting step and branch. Lend to Sun Court, then advance 10 years. The work now reads 50 light units. Reopen Rewind to compare paths. Switch to the first one whenever you want.
4. Select the paper label for the text description, ownership, print and export options. Transfer to another owner. To try a rejection, select an actor who does not own this work. A revert leaves the saved gallery untouched.
5. In **Wall planner** select and move works or take them down. Save to change the tour. Cancel discards that plan. **Guided tour** advances at your pace. Use the arrow keys to browse and Escape to close a dialog, leave focus view or end the tour. Lighting changes the room only.
6. From the three-dot menu export JSON and the standalone HTML viewer. Open the viewer offline and choose the JSON to replay each path. Save individual SVG prints from their labels. For physical cards, use the menu to print the wall or the label for one piece. Print at actual size on A4 or Letter with browser headers off.

[Illustrated walkthrough](docs/walkthrough.md) · [Architecture](docs/architecture.md) · [Changelog](CHANGELOG.md) · [Brief](BUILD.md)

## Verification

```sh
npm test
npm run build
npm run verify
```

The preserved [baseline](test/baseline.test.mjs) checks an isolated return value and revert. Product tests cover mining, history and rendering. Verify reruns the suite, compiles and compares bytecode, builds static files, starts an ephemeral loopback server and drives Chromium using pinned Playwright. Install the matching browser ahead of time if the environment lacks it (`npx playwright install chromium`). No browser download is attempted by verification. No hosted CI is configured.

`npm run compile` regenerates the contract artifact after intentional Solidity changes. Review generated differences before accepting a new artifact. Review drawing changes against the existing fixtures before deliberately refreshing raster expectations with `node scripts/journey.mjs --capture`. Ordinary verification never updates fixtures.

## Recovery and cleanup

* The opening six works come from build-time Tevm replays. Edits are saved per browser profile and origin. Use separate profiles to keep visitors independent. This is local storage, with no authentication or confidentiality. Export JSON before switching browsers, origins or versions.
* If an import fails, the prior gallery stays in place. Inspect the error, check the size, version, owner and chronological order, then retry with a known export. A fingerprint mismatch can indicate a changed file or renderer. Keep the originals for comparison.
* A failed startup replay offers a download of the original save. Keep that copy. Try the backup or import a good file, then export the recovered session. While protected, changes are in memory only. **Reset gallery** clears the protected save and backup. Import the recovered export after resetting. With browser storage disabled, enable it or rely on manual exports. If another tab changes the gallery, export any unsaved session and reload.
* A single previous save is kept while storage permits. Even a change in focus can replace it. Reset intentionally clears both. A reset leaves an empty wall. Choose **Load sample** to bring back the opening works.
* For an installation or build error restore the matching package manifests and run the clean install again. Preserve the pinned Tevm and EthereumJS family. Rebuild before starting and reload from HTTP if the worker fails to load. Check Chromium availability for browser failures.
* Stop the server. Removing `node_modules` and `dist` cleans the build. To remove all browser traces, clear site data for the gallery origin in the browser and delete any downloaded exports separately.
