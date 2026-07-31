# Contributing to OpenGolfMap

Thanks for helping make open golf graphics more useful. Small, focused pull
requests are welcome: renderer improvements, better OpenStreetMap imports,
client examples, documentation, tests, and accessibility fixes are all useful.

## Before you start

1. Open an issue for a larger change so the direction can be discussed first.
2. Keep course geometry edits in OpenStreetMap. OpenGolfMap stores classification
   overrides, but shared geometry belongs in the source data.
3. Check the license and attribution requirements in the README before adding
   data or assets.

## Local workflow

```bash
npm install
npm run lint
npm run build
npm run dev
```

The app runs at `http://localhost:3000`. Imports call Photon, Nominatim, and
Overpass; use those services respectfully and avoid adding generated course
documents to commits.

## Pull requests

- Explain the user-facing result and the reason for the change.
- Include screenshots or example API requests when output changes.
- Keep unrelated refactors out of the same PR.
- Make sure lint and the production build pass before requesting review.

By contributing, you agree that your contributions may be distributed under
the Apache License 2.0 in this repository.
