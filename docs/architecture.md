# Execution and storage

## What changes a work

The [Solidity contract](../contracts/Gallery.sol) has no constructor or external dependencies. The [compiler](../scripts/compile.mjs) uses solc 0.8.30 with Shanghai and 200 optimizer runs. It emits the ABI and runtime code as [a generated module](../src/contract.mjs). Every build compares it to a fresh compilation.

[The engine](../src/engine.mjs) creates an isolated `@tevm/memory-client` instance, installs runtime code at the synthetic address ending aa01 via `tevmSetAccount`, and gives four simulated callers gas balances. `tevmCall` with `addToBlockchain:true` and a 500,000 gas bound mines a transaction even when it reverts. We obtain its receipt with `getTransactionReceipt` and decode the Recorded event on success. `eth_call` reads current and historical traits, or simulates the same write transiently in a test. There is no real financial value or external chain.

A mapping keys works by integer ID. Another maps ID and step to the complete state at that step. For branching the [replay service](../src/replay.mjs) opens a fresh VM per changed path, with the same work ID and a copy of the chosen prefix. The contract enforces ownership, duration and history bounds. The UI commits a proposed gallery only after every write succeeded, reads of historical and current traits agreed and any saved fingerprints matched. The VM used for a rejected proposal is discarded. The worker may reuse a previous successful result for an identical work number and complete input sequence. Import and recovery request fresh execution. Receipt hashes and block numbers are local, and independent paths may have identical prefixes.

## Inputs and units

An input contains action, value and actor. Plant adds the collection index. Actions 0–3 plant a seed, set the venue, advance years and transfer ownership. Accounts 0–3 map to Studio A, Linden Trust, Opal Museum and Atlas Library. A loan changes location and preserves ownership. A transfer changes ownership and preserves location.

| Venue | Index | Light units per year |
|---|---:|---:|
| Home Studio | 0 | 1 |
| Glasshouse | 1 | 3 |
| Sun Court | 2 | 5 |
| High Desert | 3 | 7 |

Age starts at zero. Each advance adds 1–25 simulated years up to 200. Drift starts at seed modulo 997. On each edit it becomes `(31 × old drift + 11 × action + 17 × value + 23 × new venue + 13 × new owner) mod 997`. Dividing a decade into shorter steps can produce the same age and light but different drift. No wall clock is read. ABI integers for traits fit within uint32, exactly represented by JavaScript numbers. Receipt bigint fields become decimal strings.

[The renderer](../src/art.mjs) maps traits to integer SVG geometry and palettes. The title, label, wall order, room lighting, venue stories and plant-form examples are presentation. A text equivalent accompanies each drawing. Canonical comparison uses the exact 1200 × 800 viewBox SVG including its description and grain pattern. Fingerprints use Keccak-256 over UTF-8 JSON of `[id, inputs, state, svg]` at each path tip. Layout, display titles, selected path and transaction identifiers fall outside this check. Fingerprints can be recomputed by anyone. They demonstrate agreement with a replay, with no claim about authorship or authenticity. Raster comparison covers six Chromium-rendered sample thumbnails at 48 × 32 and permits mean absolute error below one level per RGB channel per print. It cannot detect all subtle changes or test physical display calibration.

## Versioned saves

[The model](../src/model.mjs) validates numeric ranges, array shapes, wall references and titles. Version 2 holds works, their active path indices, full input arrays, wall order, focus and lighting. `LG2` envelopes add a matrix of fingerprints. The gallery accepts plain v2 and [legacy v1](../fixtures/v1.json) JSON with an explicit no-fingerprint warning at import. V1 works receive sequential IDs, one path each and a wall in source order. Storage uses `living.gallery` and `living.gallery.backup`. On startup a v1 save migrates after successful replay. No imported SVG, bytecode, arbitrary account or rendered HTML is executed. The offline viewer bundles its own copy of the worker in a Blob and has no storage dependency.

Limits are 64 KiB per file, 12 works, four paths per work, 32 steps per path and 72 total steps including shared prefixes. The worker runs sequentially, handles one proposal at a time and is terminated on cancellation, error or a 60-second deadline. Input validation precedes execution. Artwork and parquet loops have fixed bounds. Separate profiles isolate saves. Concurrent tabs are discouraged because a localStorage read followed by write cannot lock across processes.
