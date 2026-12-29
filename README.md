# zPrep

Offline-first Android training app for IBM z/OS Mainframe development, operations, and modernization — built for newcomers through 5–6+ year professionals.

All study content, code examples, incident labs, audio cues, and fonts are bundled locally. No backend, account, or internet connection is required.

> **Version:** `1.7.0` (`com.zprep.mainframe`, Android `versionCode: 8`)

---

## Download Android APK

Get the ready-to-install Android build directly from GitHub Releases (no build setup required):

- **[Download `zPrep.apk` (Latest Release — v1.7.0, 98.6 MB)](https://github.com/nagrjnaik/zprep-mainframe/releases/latest/download/zPrep.apk)**
- [View all releases & release notes](https://github.com/nagrjnaik/zprep-mainframe/releases)

**Install on Android:**
1. Tap the download link above on your phone.
2. Open the downloaded `zPrep.apk` file and allow *Install unknown apps* if prompted.
3. Launch **zPrep** — everything works offline with no account or internet connection required.

---

## Study Content

| Module | Quick Notes | Flashcards | MCQs | Incident Labs |
|---|---:|---:|---:|---:|
| Job Control Language (JCL) & Utilities | 24 | 50 | 50 | 8 |
| COBOL Programming & Xpediter/TSO | 18 | 50 | 50 | 7 |
| DB2 on z/OS | 18 | 50 | 50 | 7 |
| CICS Transaction Server & Xpediter/CICS | 18 | 30 | 30 | 4 |
| SQL Query Mastery | 18 | 30 | 30 | 4 |
| CA 7 & Control-M GUI | 15 | 30 | 30 | 2 |
| Endevor & ChangeMan ZMF (DDIO) | 12 | 30 | 30 | 2 |
| REXX Scripting & Automation | 12 | 30 | 30 | 3 |
| **Total** | **135** | **300** | **300** | **37** |

## Features

- **Command Center (`Home`)**: XP and rank progress, 7-day study heatmap, daily `SEV-1`/`SEV-2` incident spotlight, quick workbench shortcuts (`COMP-3 Lab`, `COND= Sim`, `Decoder`), and module mastery cards.
- **Learn (`Modules`)**: Scannable Field Guides with mental models, `TRAP` vs `PROD FIX` diffs, 2 AM war stories, interview traps, syntax-highlighted code snippets with tap-to-inspect line annotations, subtopic filters, and full-text search.
- **Labs**:
  - **Incident Simulator**: 37 IBM z/OS, CICS, SQL & REXX production incidents — pinpoint the faulty line first, then pick the safe fix.
  - **Workbench**: Interactive `COMP-3` packed-decimal hex/byte calculator and JCL `COND=` step execution simulator.
  - **Error Code Decoder**: 58 searchable `ABEND`, `FILE STATUS`, `SQLCODE`, `SQLSTATE`, `CICS`, `REXX`, and scheduler/SCM codes.
- **Flashcards (`Cards`)**: 3D flip interaction, optional clue peek, and 3-way SM-2 spaced repetition grading (`Again`, `Hard`, `Got It`) with interval previews.
- **Quiz**: `Sprint` (5-question daily sprint with XP bonus), `Module`, `Single Q`, and `Review` modes with immediate explanations and automatic flagging of missed items.
- **Review Hub**: Consolidated queue of due/missed flashcards, flagged MCQs, and bookmarked quick notes with separate reset actions per queue.
- **Profile**: Editable display name and role, monogram avatar, 6-tier Rank Ladder (`Trainee` → `Batch Dev` → `Ops Specialist` → `DB2 Tuner` → `z/OS Architect` → `Principal SME`), lifetime stats, 10 dynamic badges, and per-track mastery breakdown.
- **Customization & Settings**:
  - `Light`, `Dark`, and **Complete black** (`#000000`) modes.
  - 7 accent presets (`Azure`, `Mint`, `Indigo`, `Amber`, `Coral`, `Grey`, `Dusky Brown`).
  - 6 bundled study-first font pairings (`Editorial` default, `IBM Docs`, `Reader`, `Clarity`, `Clean Sans`, `Soft Study`) plus adjustable **Text Size** (`85%`–`125%`).
  - Haptics, sound effects, daily goal target, JSON progress export, and safe reset confirmation dialogs.

## Tech Stack

- **Framework:** Expo SDK `~58.1.5` · Expo Router `~58.1.2`
- **Runtime:** React `19.3.0` · React Native `0.88.2` · TypeScript `~6.0.3`
- **Storage:** `@react-native-async-storage/async-storage` (`2.2.0`)
- **UI & Media:** `expo-linear-gradient`, `expo-blur`, `react-native-svg`, `lucide-react-native`, `expo-font`, `expo-haptics`, `expo-audio`, `expo-clipboard`

## Local Development

```bash
npm install
npm start          # Start Expo dev server
npm run android    # Open on Android device/emulator
npm run typecheck  # Run TypeScript check (tsc --noEmit)
npm test           # Run Node test suite (spaced review, schema & lab checks)
```

### Android Export & EAS Build

```bash
npx expo export --platform android --output-dir .expo-check
npx eas-cli build --platform android --profile preview
```

Build profiles are defined in [eas.json](./eas.json): `preview` outputs an installable internal APK, and `production` outputs an AAB.

## Project Structure

```text
src/
  app/          # Expo Router screens (Home, Learn, Labs, Cards, Quiz, Review, Profile, Settings)
  components/   # Frosted UI primitives, floating dock, code highlighter, workbench tools
  data/         # Offline JSON syllabus, field guides, 37 incident labs, 58 error codes
  services/     # Haptics and lazy-loaded audio feedback
  store/        # Local AsyncStorage state store and streak/XP logic
  theme/        # Light/Dark/OLED palettes, accents, and bundled font pairings
  types/        # Shared TypeScript definitions
  utils/        # Date helpers, SM-2 scheduler, import validation
tests/          # Unit and content-integrity tests
assets/         # App icons, splash artwork, and UI sound effects
```

## Notes

- Transitive packages `react-native-worklets` (`0.13.3`), `react-native-reanimated` (`4.7.1`), and `react-native-gesture-handler` (`~3.3.0`) are pinned via `overrides` in [package.json](./package.json) to match Expo SDK 58's bundled native modules and avoid the `WORKLETS_STABLE_API_TARGET` CMake build failure.
- Unused microphone and foreground-service media permissions from `expo-audio` are explicitly disabled in [app.json](./app.json).

## License

Released under the [MIT License](./LICENSE).

Developed by **Nagraj Naik**.
