# Contributing

Start with a decision you can explain. What did you observe, what was at stake, and what evidence would reverse the recommendation? Include a counterexample and a case with missing evidence. Use fictional inputs for tests and remove identifying details. Only contribute material you can share.

Keep the speaker's own account separate from your interpretation. Preserve attribution, source scope and language. For translations, keep the fact names, order and stopping conditions aligned. Document compatibility changes and include the smallest reproducible failing case.

Use Node 22, then run `npm ci --ignore-scripts`, `npm test` and `npm run benchmark`. Include the before and after counts and disclose any reused evaluation examples. Never include tokens, personal records or live payment details. Report sensitive issues privately to m@qedama.com.

## Maintainers

Version this project independently using semantic versioning. During 0.x, flag breaking changes in a minor release and document migration. Give changed skill instructions their own new version and digests. Review rights, provenance, compatibility and benchmark results before tagging vX.Y.Z. Publish an immutable archive with checksums and a dated change log after approval. Never replace a released archive.
