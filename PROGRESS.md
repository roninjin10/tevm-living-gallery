# Living Gallery • in development

Cloudflare workspace, Node 24.22.2, npm 11.19.1. Original smoke retained.
The integration scenario and rejected-transfer case passed in npm test (3 total).
Initial browser build could not resolve events and buffer. Pinned browser shims fixed the build. An isolated Playwright probe recorded six success receipts, the first at 779 ms of worker lifetime. The initial audit listed esbuild, glob, minimatch and @tevm/ts-plugin. Further checks pending.
