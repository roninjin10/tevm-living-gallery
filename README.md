# Living Gallery

Curate a museum of artworks whose forms evolve through real contract interactions.

**In development.** This initial commit contains the product brief and an executable [Tevm](https://github.com/evmts/tevm) smoke test. The experience described below is the build target.

## The first minute

A visitor plants a geometric seed, lends it to another gallery and comes back ten simulated years later. Rewind to see how a different exhibition path changes the work.

## Run the engine check

Use Node.js 24 and npm 11 in a fresh checkout. Installing dependencies requires network access. The test runs locally without a wallet, RPC endpoint, login or API key.

```sh
npm ci --ignore-scripts
npm test
```

Expect one passing test. In one Tevm client a contract returns 42. A second client has no contract at that address. Replacing the first contract with reverting bytecode must make the call reject. See [the runnable example](test/baseline.test.mjs).

Keep the lockfile and the pinned Tevm, EthereumJS and viem versions together. If an import fails after dependencies change, restore the committed manifests and run a clean `npm ci --ignore-scripts`. Removing `node_modules` cleans up the install. This initial check saves no user state.

## Product scope

Build three original deterministic generative collections. Use local Tevm contracts for provenance, transfers, exhibition history and traits. Render SVG or Canvas from those reads, support a wall planner, a guided tour, branching ownership histories, offline export and an independent provenance viewer.

## Interaction design

An immersive gallery with evocative lighting and tactile exhibition labels. Include a quiet, reduced-motion tour and print-quality wall cards.

## Acceptance scenarios

Render the same piece identically after export and import. Prove a rejected transfer leaves its traits unchanged and that multiple works do not share state. Compare canonical drawing instructions, include visual regression checks and supply a text equivalent of every artwork.

Read the [engineering brief](BUILD.md) for milestones and release criteria. This is a simulated environment for local fixtures. Never supply keys, personal data or funds.
