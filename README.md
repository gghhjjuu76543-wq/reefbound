# Reef Frenzy

A pixel-art underwater shooter for Android by Marwan, built with Expo (React Native) and Skia.
Five worlds, bosses, a shop, treasure chests, English and Arabic.

## Build

Every push to `main` runs GitHub Actions (`.github/workflows/build-apk.yml`) and produces two downloads:

- `reef-frenzy-apk`: install it directly on a phone.
- `reef-frenzy-play-aab`: upload it to Google Play (needs the two upload-key secrets).

## Develop

```sh
cd expo
bun install
bun test ./lib/game/sim.test.ts
bunx expo run:android
```

- Developer guide (Arabic): [DEVELOPMENT_AR.md](DEVELOPMENT_AR.md)
- Privacy policy: [PRIVACY.md](PRIVACY.md)
