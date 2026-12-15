# Carbon Ion: notes for Claude

## Design rules (from the owner)

- **No dark reds.** On a real Pebble screen dark reds are hard to see. Use light reds: Melon (#FFAAAA) for warnings/highlights, Sunset Orange (#FF5555) at most for lines. Avoid Red (#FF0000) on black for anything thin, and never use DarkCandyAppleRed, Folly or similar.
- Colours must come from the Pebble 64-colour palette (each channel 00/55/AA/FF).

## Mockups

- `tools/mockup/*.html` render 1-bit-style mockups of the face at 200×228 (emery). Render with Playwright and save the PNG at the repo root.

## Releases

- Publishing a GitHub release (tag `vX.Y.Z`) runs `.github/workflows/release.yml`: it builds and attaches the `.pbw`. The tag must match `version` in package.json; the notes are replaced by `CHANGELOG-X.Y.Z.md`. Pushing tags from a cloud session is blocked, so the owner publishes the release on github.com.

## Store submission

Before submitting to the Pebble store or releasing an update, work through `STORE-CHECKLIST.md` and tick what is done.
