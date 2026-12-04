# Life OS

A local-first, modular personal operating system. The shell hosts focused
mini-applications ("modules"), starting with **Health**.

**Zero-server by design:** all user data lives on the device. No cloud
database, no auth server, no analytics, no telemetry.

## Status — Data layer + Health MVP UI

- [x] **Step 1 — Core OS + storage engine**
  - `BaseEntity` with `deletedAt` soft-delete support
  - `ModuleManifest` and `CrossModuleLink` contracts
  - `StorageRepository<T>` async interface
  - `LocalStorageAdapter<T>` namespaced under `lifeos:<collection>`
  - `BackupService` with full export / validated import (`merge` or `replace`)
- [x] **Step 2 — Health domain models** (all extend `BaseEntity`)
- [x] **Step 3 — Health repositories + explicit starter loaders**
  - `loadSampleFoodStaples()` and `loadSampleProtocols()` only run from user buttons
  - Existing user data is never overwritten
  - Common biomarker definitions for prefilling reports
- [x] **Step 4 — Zustand stores**
  - `useOSStore`: modules, active module, quick-add/backup triggers, toast queue,
    `lastBackupAt`, data + record revisions
  - `useHealthStore`: hydrate, logging actions, starter loaders, computed selectors
- [x] **Step 5 — Guided neumorphic OS shell + Health MVP**
  - Top bar: Life OS title, `On-Device • 100% Local` trust badge, backup reminder,
    Quick Add, Backup/Restore
  - Reusable `EmptyStateCard`, dismissible `InfoBanner`, auto-dismiss `ToastContainer`
  - Health “Today’s Focus” strip with tappable Vitals, Nutrition and Protocol status
  - Body & Vitals: guided baseline empty state, water quick-add buttons, trend chart
  - Nutrition & Macros: info banner, sample staples, targets/progress, snapshot logging
  - Medical Vault: guided empty state, biomarker helper copy, trend chart
  - Protocols & Notes: guided empty state, starter habits, 7-day check-in grid
- [x] `npm run typecheck` and `npm run build` pass with zero errors

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run typecheck  # strict TS check
npm run build      # typecheck + production build
```

## Project layout

```
src/
├── core/
│   ├── components/          # AppShell, trust badge, toasts, banners, empty states
│   ├── storage/
│   │   ├── StorageRepository.ts   # async repository contract
│   │   ├── LocalStorageAdapter.ts # Phase 1 localStorage adapter
│   │   ├── BackupService.ts       # export / validated import
│   │   └── index.ts
│   ├── store/useOSStore.ts  # global OS store
│   ├── types/index.ts       # BaseEntity, ModuleManifest, CrossModuleLink
│   └── utils/id.ts          # on-device UUID generation
├── modules/
│   └── health/
│       ├── components/      # HealthModule + four sub-module views
│       ├── data/            # repositories, samples/starters, pure computations
│       ├── store/           # useHealthStore (isolated slice)
│       ├── utils/format.ts  # local date/number helpers
│       ├── types.ts         # all health entities
│       └── index.ts         # module registration manifest
├── App.tsx
├── main.tsx
└── index.css
```

## Architecture rules

1. **Zero-server.** No backend APIs, cloud databases, external auth or analytics.
2. **Data layer first.** Domain types → repository interfaces → adapter → stores → UI.
3. **Swap-ready storage.** Every read/write goes through `StorageRepository<T>`;
   all methods are async so SQLite (OPFS / Capacitor) can replace localStorage
   without touching stores or components.
4. **Strict module isolation.** Health imports only `src/core/` contracts. Future
   modules (finance, vehicles) must do the same; shared relations use
   `CrossModuleLink`.
5. **Soft delete.** `softDelete(id)` stamps `deletedAt`; normal reads hide the row
   while backups preserve it.
6. **Macro snapshots.** `logMeal` copies staple macros (× servings) onto the meal,
   so editing a staple never rewrites history.
7. **Portable data.** Backups bundle every `lifeos:*` collection into one JSON file.
8. **Explicit samples.** Starter staples and protocols are inserted only through
   user-triggered buttons; existing names/titles are skipped, never overwritten.
9. **Shell metadata stays local.** Backup timestamps and dismissed UI hints use
   `lifeos-ui:*` keys and are not treated as health data.

## Storage keys

| Key                            | Entity           |
| ------------------------------ | ---------------- |
| `lifeos:health.vitals`         | `VitalLog`       |
| `lifeos:health.food_staples`   | `FoodStaple`     |
| `lifeos:health.meals`          | `MealLog`        |
| `lifeos:health.reports`        | `HealthReport`   |
| `lifeos:health.biomarkers`     | `BiomarkerEntry` |
| `lifeos:health.protocols`      | `HealthProtocol` |
| `lifeos:health.protocol_logs`  | `ProtocolLog`    |
| `lifeos:health.settings`       | `HealthSettings` |

## Backup format

```json
{
  "schemaVersion": 1,
  "exportedAt": "2026-12-04T00:00:00.000Z",
  "collections": {
    "health.vitals": [],
    "health.meals": []
  }
}
```

Import validates schema version, collection shapes and entity timestamps before
writing. `merge` upserts by id and keeps the newer `updatedAt`; `replace` clears
all `lifeos:*` keys first.

## Next steps

1. **Phase 2 storage** — SQLite adapter (OPFS web / Capacitor native) behind the
   existing `StorageRepository<T>` interface.
2. **Local file attachments** — store medical files in IndexedDB/OPFS and reference
   them via `HealthReport.localFileRef`.
3. **PWA + Capacitor packaging** — service worker, install prompt and native shells.
4. **Additional modules** — finance, vehicles, etc., each isolated under
   `src/modules/<name>/` and registered through a `ModuleManifest`.
