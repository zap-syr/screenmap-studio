# ScreenMap Studio

App for LED and projection technicians: test patterns and pixel maps drawn on an HTML5 Canvas, output maps for media servers, signal and power cabling plans, projection surfaces, exported as PNG at native resolution and as PDF drawings. One code base for the browser and the Electron desktop app (Windows, macOS).

This file holds only what rarely changes: rules, workflow, domain model, conventions. Progress is not recorded here: the current state is in `HANDOVER.md`, stages, decisions and checklists are in `PLAN.md` of the notes repository (see below).

## Agent docs and workflow

- The knowledge base is the private repository `screenmap-studio-notes`, cloned next to this checkout (`../screenmap-studio-notes`): `HANDOVER.md` (current state and next steps, read it first in a new session), `PLAN.md` (development plan, decisions, stage checklists, future tasks - read it before starting a task and keep it up to date), `guides/`, `design/`, `tools/`, `archive/` (see its `README.md`). All helper files for agents go there, never into this repository.
- The main agent is the orchestrator: plans, delegates to subagents (usually `sonnet`, effort chosen by task complexity), verifies, updates `PLAN.md` in the notes repository and reports. Subagents get a complete brief (files, rules from this file, acceptance criteria); two subagents never edit the same file at once.
- Pipeline for every work package:
  1. **Coder** subagents work in separate git worktrees, each on its own branch (`feat/...`, `fix/...`). Worktrees do not contain the notes repository: pass its absolute path.
  2. **Tester** subagent once per pull request, on the finished branch, not after each coder: reviews the diff for bugs and rule violations, runs `tsc`, lint, tests and build, exercises the app in the browser with unusual user behavior (odd input, fast repeated actions, undo of half-done gestures, extreme sizes, empty states, keyboard only) and reports findings. An error or a duplicate key warning of React in the console is a finding. Findings go back to the coder; the recheck covers the findings and what the fixes touch.
  3. **Merge** code only through a pull request into `main`. Show the owner the exact title and body and wait for the go-ahead before pushing. Then open the pull request and turn on auto-merge (`gh pr merge <n> --auto --squash`): GitHub merges when the check "Types, lint, tests, build" is green. The ruleset of the repository names this check, so renaming the CI job needs the ruleset changed too. Documents alone (this file, README and the like) may go straight to `main`.
  4. **Designer** subagent reviews every larger UI change in `src/`. `guides/agent-orchestration.md` in the notes repository was written for Gemini model tiers; where it differs on commits, the commit rule below wins.
     **Constancy of elements is a mandatory check:** an element that exists in several views or states (export button, zoom toolbar, status bar, section headers, list rows) keeps the same position and size when switching views, selecting, exporting or showing a message. The designer measures every such element with `getBoundingClientRect` in each view, both densities, normal and short windows, and reports any difference, even 1 px, as a must-fix defect. The brief of every designer run must include this rule.
- Subagents are used sparingly: `guides/agent-economy.md` in the notes repository. A check in a real Electron window needs the owner's desktop: ask before each run.

## Stack

React 19, Vite, TypeScript (strict, `noUncheckedIndexedAccess`), Tailwind CSS 4 (dark UI), lucide-react, konva + react-konva (interactive canvas), pdfmake (PDF export), pdfjs-dist (PDF preview), Electron and electron-builder (desktop app), vitest, oxlint. No state library: `useReducer` plus React contexts.

## Commands

- `npm run dev` - dev server (port 5173)
- `npm test` - vitest (unit tests of pure logic and reducers)
- `npm run lint` - oxlint
- `npm run build` - `tsc -b` and the production build
- `npm run electron:dev` - the desktop app on the dev server
- `npm run dist:win`, `npm run dist:mac` - installers

Before finishing a task run `npx tsc -b`, `npm run lint`, `npm test` (and `npm run build` for larger changes). One existing oxlint warning in `PatternCanvas.tsx` (`previewPattern` in the effect deps) is intentional.

Release: the version in `package.json` and `package-lock.json` and a section `## [X.Y.Z] - date` in `CHANGELOG.md`, then a tag `vX.Y.Z`. Pushing the tag publishes the release: only after a separate explicit go-ahead. `gh workflow run release.yml` builds the installers without a release.

## Project rules

- **Language:** chat with the user in Russian. Everything in the project is English: UI text, code, comments, exception messages, the notes repository, docs.
- **Punctuation:** plain ASCII. A hyphen instead of a long dash, commas (or `|` or `/`) instead of the middle dot between values, no typographic ellipsis or curly quotes.
- **File edits:** use the Edit and Write tools only. Do not change files with shell scripts (python, sed, heredocs). The shell is for running commands (build, git, dev server).
- **Commits:** Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`). No signature and no `Co-Authored-By` lines. **Never commit right after a change:** the user tests the implementation first and either confirms or sends remarks to fix. Commit only after an explicit go-ahead. Exception approved by the owner for the subagent pipeline: coders commit on their own feature branches. Push code only as part of an agreed pull request.
- **Browser:** never download or save files from the browser without the user's permission. Do not click export buttons; the user verifies exported files (PNG, project, PDF) themselves.
- **Comments:** short, explain why, match the density of the surrounding code.

## Domain model

- `PatternConfig` (`types/pattern.ts`): screen name, `cols x rows` panels, panel resolution in px, physical panel size in mm, color theme, `removedPanels` (keys `"row,col"`, 1-based, like the labels).
- Final resolution = `cols * panelResX` by `rows * panelResY`; exported PNGs are always pixel-exact. Physical screen size = panel size * count.
- The generator preview draws a "virtual" geometry (`getPreviewPanelRes`) so only the cells follow the panel proportions in mm; circles and texts are never distorted.
- Removed panels are transparent in output; the preview marks them with a hatched hole. Resolution and size stay those of the full grid.
- Canvases (`types/canvas.ts`): items reference patterns by id, each pattern at most once per canvas. TL offset is the position relative to the top-left of the canvas bounds and is computed, never stored.
- Output maps (`types/outputMap.ts`): the physical outputs of a media server, with slices of LED screens placed in them on whole panels.
- Cabling (`types/cabling.ts`): chains of panels per port (signal) and per circuit (power), with the limits of the controller and of the supply. Figures of controllers and panels come from the manufacturer or are marked as unverified; never add one without its source.
- Surfaces (`types/surface.ts`): projection surfaces in meters, for a split surface with a grid of projectors, overlap and blend ramps.
- Lengths are stored in m or mm and weights in kg. Feet and pounds (`lib/units.ts`) exist only in what is shown, typed and printed.
- Project file (`types/project.ts`, `lib/projectFile.ts`): `{name}.smstudio`, JSON text. A part that an older app would drop at its next save raises the file version (`getProjectFileVersion`). Files of the former name (`.pixelmap`, app id `pixelmap-studio`) are read, never written. Hand-written validation, invalid fields fall back to defaults with warnings. Autosave to `localStorage`, its pictures to IndexedDB: a new field with picture data goes through `lib/projectPictures.ts`.

## Structure

Only the folders and what is not obvious from the code; do not list single files here.

- `src/lib/` - pure logic, covered by tests. `src/types/` - shared types.
- `src/services/` - PDF export: document definition, images, pdfmake in a web worker, pages of the live preview.
- `src/store/` - `projectReducer` delegates to one reducer per part of the project and keeps the undo history; the contexts are provided by `ProjectProvider`. UI state that must survive a switch of the view lives in the UI providers or at module level, because the sidebars unmount.
- `src/components/` - Screens view and shared parts at the top level, the other views (lazy) and the large dialogs in their own folders, status bar and zoom toolbar of all viewports in `viewport/`, shared controls in `ui/`.
- `electron/` - main process and preload. The page reaches it only through `lib/platform.ts` (types in `types/desktop.ts`).
- `ListSection` and `ExportFooter` are shared by the sidebars on purpose: this keeps lists, headers and the export button at identical positions. Do not fork them per view.

## Conventions

- Keep drawing and calculation logic in `lib/` as pure functions with unit tests; components stay thin.
- State changes go through reducer actions; add a reducer test for every new action.
- When a new field changes how a pattern is drawn, update `patternTexture` cache key, the project file validation and the tests.
- Use the controls from `components/ui/` instead of native selects, native `title` tooltips or ad hoc controls. All UI uses the design tokens from `src/index.css`; Tailwind's default palette colors (gray, sky, red and so on) are not used. Konva colors come from the `--canvas-*` tokens.
- One place per fact: do not show the same value twice in one view.
- Commands of the menus come from one list, `lib/appCommands.ts` (File from `lib/fileCommands.ts`), for the menu bar, the keyboard and the system menu of macOS. Shortcuts with letters go through `lib/shortcuts.ts`, which also handles non-Latin keyboard layouts.
- Files are saved through `saveBlob` or `downloadBatch` (`lib/exportPng.ts`), never through an own download link. What is saved with a delay registers with `onFlush` (`lib/flush.ts`).
- Dialogs use `ui/Dialog.tsx`; one opened from inside a sidebar or a bar over the stage is rendered into `document.body`. A dialog that fills the window has the class `app-modal-layer`, which keeps it below the window buttons of the desktop app.
- Mouse gestures: wheel zooms, middle button pans (all viewports), two fingers on a touchpad pan and a pinch zooms, left drag on empty canvas space draws the marquee, `Alt` disables snapping, `Ctrl+click` removes or restores a panel in the generator preview.
- Heavy optional dependencies (konva, pdfmake and its fonts, pdfjs-dist) must be lazy-loaded so they stay out of the initial bundle.
