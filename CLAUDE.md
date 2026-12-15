# Carbon Ion: notes for Claude

## Design rules (from the owner)

- **No dark reds.** On a real Pebble screen dark reds are hard to see. Use light reds: Melon (#FFAAAA) for warnings/highlights, Sunset Orange (#FF5555) at most for lines. Avoid Red (#FF0000) on black for anything thin, and never use DarkCandyAppleRed, Folly or similar.
- Colours must come from the Pebble 64-colour palette (each channel 00/55/AA/FF).

## Mockups

- `tools/mockup/*.html` render 1-bit-style mockups of the face at 200×228 (emery). Render with Playwright and save the PNG at the repo root.

## Releases

- `.github/workflows/release.yml` (the same file as in the PET Projects apps) releases the app with its `.pbw`. Bump `version` in package.json first, then either run it (Actions > Release > Run workflow: it makes the tag `vX.Y.Z` and the release) or publish a release on github.com with that tag (it builds the tag and attaches the `.pbw`). The notes come from `CHANGELOG-X.Y.Z.md` if it exists. Pushing tags and creating releases from a cloud session are blocked, so the owner starts the release.

## Store submission

Before submitting to the Pebble store or releasing an update, work through `STORE-CHECKLIST.md` and tick what is done.
