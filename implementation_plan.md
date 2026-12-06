# ParabóLá Implementation Plan (TDD)

This plan turns the architecture in [parabola_architecture.md](./parabola_architecture.md) into small, independently verifiable increments. The initial workspace contains the architecture document but no application scaffold, so the first increment establishes a runnable baseline before product features are added.

## Delivery rules

1. **Start every increment from a runnable baseline.** Before beginning a step, start the app using the documented development command and confirm it loads without runtime or compile errors. Run the existing relevant tests as well.
2. **Use TDD for each feature.** Add or update a failing test that describes the behavior, implement the smallest change that passes, then refactor while keeping the tests green.
3. **Keep every increment runnable.** Before marking a step complete, run the app again and verify its current primary flow. A feature is not complete if it leaves the app unable to start or its existing flow broken.
4. **Use an appropriate test level.** Test pure game rules with Vitest; UI behavior with React Testing Library (or the chosen component-testing tool); user journeys with Playwright. Use fakes for external services.
5. **Keep offline MVP behavior independent of online and native features.** Do not make Supabase, Capacitor, or network access a prerequisite for running the Pass-and-Play web app.

### Runnable checkpoint

At each step, the app must:

- install from the checked-in dependency manifest and lockfile;
- pass TypeScript and production-build checks;
- start with the documented development command and render the current landing screen in a browser;
- preserve all previously completed flows and pass the relevant automated tests.

The initial scaffold step establishes the exact commands (for example, `npm run dev`, `npm test`, and `npm run build`) and documents them in the project README. If a browser-based check is available, use it for the landing screen and each end-to-end milestone.

## Phase 0 — Establish a runnable foundation

### 0.1 Initialize the Git repository

- **Implement:** Initialize Git in the project root, choose the default branch name, and add a `.gitignore` for Node dependencies, build output, local environment files, and editor/OS artifacts. Do not ignore source, lockfiles, or required project configuration.
- **Verify:** `git status` shows the expected initial files and no generated dependencies/build output; confirm local environment files are ignored.
- **Checkpoint:** Keep this repository setup separate from feature implementation. Create the first baseline commit after the scaffold, documentation, and quality checks are in place.

### 0.2 Scaffold the app, install dependencies, and document local setup

- **TDD:** Add a smoke test for the root app rendering its initial screen, then confirm it fails before implementing the screen. Bootstrap the test tooling needed to run that test as part of this step.
- **Implement:** Create the React, TypeScript, and Vite application shell with a recognizable, responsive ParabóLá landing screen. Use npm, declare runtime and development dependencies in the package manifest, and commit the generated `package-lock.json`. Include the architecture's planned libraries when their relevant feature steps begin rather than installing unused dependencies up front.
- **Document:** Add a project README with prerequisites (supported Node.js LTS and npm versions), first-time setup (`npm ci`), local development (`npm run dev` and the local URL Vite prints), test/typecheck/build commands, and a short troubleshooting note for missing dependencies or a port already in use. Document any environment variables only when a later feature actually requires them; never put secrets in the README or commit them.
- **Verify:** The smoke test passes; a clean dependency install succeeds; typecheck and production build pass; start the dev server and open the landing screen using only the README instructions.
- **Runnable checkpoint:** This creates the baseline required before every subsequent step.

### 0.3 Establish test and quality conventions

- **TDD:** Add a small example unit test and a Playwright smoke journey for opening the app; verify each catches a deliberate failure before restoring the implementation.
- **Implement:** Configure Vitest for unit/component tests under `src/` and Playwright for browser journeys under `tests/e2e/`. Add npm scripts and a CI workflow for typecheck, unit tests, build, and the Chromium smoke journey. Keep browser tests runnable locally and document their commands and browser installation in the README.
- **Verify:** All checks pass after `npm ci`; the Chromium smoke journey opens the landing screen and exercises its primary action; app remains launchable using the documented local-development instructions.

## Phase 1 — Offline Pass-and-Play MVP

Each item below is a separate increment. The app must pass the runnable checkpoint both before and after it.

### 1.1 Domain model and game rules

- **TDD:** Write unit tests first for `GameConfig`, `Player`, `Team`, `SongDeck`, `TurnTimer`, `Round`, and `GameSession`.
- **Cover:** Defaults and validation; team/player rotation; unique card filtering and difficulty selection; deck exhaustion and discard reshuffling; timer pause/expiry; skip limit; guess/skip history and correction; round scoring; legal state transitions; target-score victory only after a full team cycle.
- **Implement:** Add framework-independent domain types and entities following the architecture contract. Resolve rule edge cases in tests before connecting the UI.
- **Verify:** Domain tests pass; domain code has no React, browser, persistence, Capacitor, or Supabase imports; app shell still builds and runs.

### 1.2 Local music catalog and initial packs

- **TDD:** Test that the local repository loads valid packs, filters by requested IDs, and handles malformed or empty pack data explicitly.
- **Implement:** Add typed, bundled JSON packs and a local catalog repository. Start with a small, curated MVP selection; avoid remote dependencies.
- **Verify:** Catalog tests pass; app remains runnable offline with the bundled data.

### 1.3 Game store and persistence

- **TDD:** Test store actions for creating/configuring a session, adding teams/players, starting a game, advancing rounds, and restoring a saved session. Test persistence via a storage fake, including invalid or unavailable saved data.
- **Implement:** Add the Zustand store and local persistence adapter. Keep serialization and restoration explicit so domain objects regain valid behavior.
- **Verify:** Store tests pass; build and landing screen still work; a saved session can be restored in a browser.

### 1.4 Lobby setup

- **TDD:** Add component tests for team/player setup, pack selection, configuration validation, and start-button enabled/disabled states. Add a Playwright journey for valid setup and validation errors.
- **Implement:** Build the Lobby screen and connect it to the store and local catalog.
- **Verify:** Users can configure at least two teams and select a pack; invalid setups cannot start; full setup journey passes; app remains runnable.

### 1.5 Ready screen and turn handoff

- **TDD:** Test the transition from lobby to ready, active-team/hummer selection, and starting the next round only from a valid ready state.
- **Implement:** Build the Ready screen with clear “pass the phone” instructions and a deliberate start-round action.
- **Verify:** Complete a lobby-to-ready-to-round transition with multiple teams; app remains runnable.

### 1.6 Round screen and actions

- **TDD:** Test visible current-card details, guessed/skip/unknown-song actions, skip-limit behavior, timer display and expiry, undo (if supported by the chosen action model), and prevention of actions after the round ends.
- **Implement:** Build the mobile-first Round screen with large accessible action buttons. Drive the display from domain/store state rather than duplicating game rules in components.
- **Verify:** A round can be played to timeout and the app remains responsive at mobile viewport sizes.

### 1.7 Round summary and score confirmation

- **TDD:** Test the summary’s guessed/skipped lists, changing an outcome, recalculated points, and committing a round exactly once.
- **Implement:** Build the Summary screen and connect confirmation to score updates and hummer rotation.
- **Verify:** Corrected scores persist; confirming advances to the next ready screen or finishes the game as appropriate.

### 1.8 Match completion and podium

- **TDD:** Test standings, ties, final-cycle behavior, target-score handling, host-end behavior if exposed in MVP, and final-session state.
- **Implement:** Build the final podium and basic match statistics.
- **Verify:** Playwright can complete a minimal game and reach the podium; a new game can be started without stale state.

### 1.9 Silent gameplay, feedback, and offline PWA

- **TDD:** Test that the round reveals only the song title and composer; test device feedback through fakes. Add an offline acceptance test for the app shell and bundled packs after first load.
- **Implement:** Do not play music, sound effects, or initiate searches. Show only title and composer so players can rely on what they know or search independently. Add a web feedback adapter and configure PWA manifest/service-worker caching. Expand bundled metadata-only packs with additional recognizable songs.
- **Verify:** No audio or automatic search is present during gameplay; the app shell and bundled catalog remain usable without a network connection; production build and PWA checks pass.

**MVP exit gate:** A player can launch the app, configure teams and packs, play a complete offline game, correct the round summary, see the final podium, and reload a persisted session. Unit, component, and critical Playwright flows pass.

## Phase 2 — Experience polish

### 2.1 Swipe gestures

- **TDD:** Test gesture-to-action mapping, thresholds, cancellation, and equivalent keyboard/button actions; ensure a swipe cannot submit twice.
- **Implement:** Add Framer Motion swipe interactions while retaining visible controls.
- **Verify:** Gesture and button routes produce the same outcomes; app remains usable without gestures and at mobile/desktop sizes.

### 2.2 Optional melody preview

- **TDD:** Test preview visibility against configuration, max duration, stop-on-navigation, and graceful reporting of playback failures using an audio fake.
- **Implement:** Add optional preview controls and connect them through the audio-service port.
- **Verify:** Preview is absent when disabled and never blocks the round; the app works without preview assets or network.

### 2.3 Custom packs

- **TDD:** Test pack creation/editing validation, persistence, selection, and deletion rules; test that custom cards participate in filtering and deck creation.
- **Implement:** Add a local custom-pack editor and storage. Validate content and clearly distinguish custom packs from bundled packs.
- **Verify:** A custom pack survives reload and can be used in a complete offline game.

### 2.4 Visual identity and accessibility refinement

- **TDD:** Add component/accessibility assertions for labels, focus, contrast-sensitive states where tooling permits, and reduced-motion behavior.
- **Implement:** Apply the Manguebeat/Recife visual system and refine responsive layouts, feedback, and reduced-motion support.
- **Verify:** Existing journeys still pass; keyboard and screen-reader labels remain usable; app stays runnable.

## Phase 3 — Native packaging

### 3.1 Capacitor shell and platform builds

- **TDD:** Keep domain and web tests unchanged; add adapter-selection tests and smoke checks for the native shell configuration.
- **Implement:** Add Capacitor configuration and Android project without changing the web app’s default run path. Build debug APKs in CI for validation.
- **Verify:** Web build and dev server continue to work; Android sync and debug builds pass in CI.

### 3.2 Native haptics and keep-awake

- **TDD:** Test that the application requests keep-awake only during active rounds, disables it on summary/finish, and maps feedback events correctly using plugin fakes.
- **Implement:** Add Capacitor feedback adapter and select it only on native platforms; retain the web adapter and safe behavior in browsers.
- **Verify:** State transitions enable/disable keep-awake correctly; web app remains runnable without native plugins.

### 3.3 Native release preparation

- **TDD:** Add configuration validation/smoke checks for app identifiers, required assets, and build flavors where supported.
- **Implement:** Add documented Android APK build steps and a tag-triggered GitHub Release that attaches the APK. Release APKs are debug-signed for initial testing; persistent signing is required for in-place upgrades.
- **Verify:** A version tag runs web and Android checks and publishes an installable APK; core web test/build gates remain green.

## Phase 4 — Online multiplayer

Online mode is additive: it must not become a dependency of Pass-and-Play or break the offline runnable checkpoint.

### 4.1 Room-sync contract and multiplayer state model

- **TDD:** Test room creation/joining, valid four-letter codes, host/player permissions, reconnect/state restoration, duplicate updates, and invalid or stale snapshots with a deterministic fake sync service.
- **Implement:** Define typed room snapshots and service errors in place of `unknown` where practical; add application-level multiplayer use cases.
- **Verify:** Multiplayer behavior can be exercised against the fake service; offline gameplay and build still work.

### 4.2 Supabase schema and synchronization adapter

- **TDD:** Test adapter behavior at the service boundary using mocked Supabase responses, including authorization failures, disconnects, and malformed payloads.
- **Implement:** Add database schema/migrations, policies, and Supabase Realtime adapter. Keep credentials in environment configuration and document local setup.
- **Verify:** Integration tests against a local/test Supabase instance pass; no credentials are required to run the offline web app.

### 4.3 Online room experience

- **TDD:** Add Playwright tests for host room creation, guest join, invalid code, player presence, and synchronized round/state updates. Include disconnect/reconnect coverage.
- **Implement:** Add online lobby/join screens and connect them through the room-sync port.
- **Verify:** Two browser contexts can complete the supported online flow; Pass-and-Play remains available without network access.

### 4.4 Cloud catalog synchronization

- **TDD:** Test local fallback, remote update validation, and conflict/failure handling through a repository fake and adapter tests.
- **Implement:** Add optional remote pack synchronization without removing bundled-pack availability.
- **Verify:** The app remains usable offline with cached/bundled packs and passes all previous runnable gates.

## Definition of done for every feature

- Its behavior is specified by a failing test written before implementation.
- Tests cover the important success path, invalid input, and relevant boundary/error behavior.
- Existing tests and type/build checks pass.
- The web app starts and its current primary flow remains functional before and after the increment.
- User-facing errors are clear; optional services fail explicitly without silently presenting success.
- Relevant documentation and run/test commands are updated in the same increment.
