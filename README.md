# Life OS

A local-first, modular personal operating system. The shell hosts focused
mini-applications ("modules"), starting with **Health**.

**Zero-server by design:** all user data lives on the device. No cloud
database, no auth server, no telemetry.

## Status — Foundation build

This pass establishes the architecture only (no feature screens yet):

- [x] Vite + React 19 + TypeScript (strict) + Tailwind CSS (neumorphic tokens)
- [x] Zustand core OS store (module registry, launcher, quick-add & backup toggles)
- [x] Core contracts: `BaseEntity`, `ModuleDefinition`, `CrossModuleLink`, `BackupSource`
- [x] Repository pattern with a working **localStorage adapter** (Phase 1)
- [x] JSON backup engine: export, validate, download, and restore
- [x] Full health domain types (vitals, staples, meals, reports, biomarkers, protocols, logs)
- [x] Health repository wiring + isolated `useHealthStore` slice + module manifest
- [x] Minimal shell with module launcher and functional backup dialog
- [ ] Feature views: vitals, nutrition, records, protocols (next passes)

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
│   ├── components/      # OS shell + neumorphic UI primitives (Button, Card, Input)
│   ├── storage/         # Repository interface, LocalRepository adapter, JSON backup engine
│   ├── store/           # Core OS Zustand store
│   ├── types/           # BaseEntity, ModuleDefinition, CrossModuleLink, BackupSource
│   └── utils/           # On-device id generation
├── modules/
│   └── health/
│       ├── components/  # Feature views (next passes)
│       ├── data/        # Repositories + default food staples seed
│       ├── store/       # useHealthStore (isolated Zustand slice)
│       ├── types.ts     # All health entities
│       └── index.ts     # Module registration manifest
├── App.tsx
├── main.tsx
└── index.css
```

## Architecture rules

1. **Core owns the contracts.** Modules expose only a `ModuleDefinition` manifest;
   they never import another module's internal state.
2. **All data access goes through `Repository<T>`.** Methods are async so the
   localStorage adapter can be replaced by SQLite (OPFS / Capacitor) without
   touching UI code.
3. **Snapshots over references.** Meal logs store macro values at creation time,
   so editing a food staple never rewrites history.
4. **Data is portable.** The backup engine snapshots every registered collection
   into one JSON file and restores only known collections.

## Storage keys

Collections are stored as JSON arrays under the `lifeos:` prefix:

| Key                        | Entity        |
| -------------------------- | ------------- |
| `lifeos:health.vitals`     | `VitalRecord` |
| `lifeos:health.food_staples` | `FoodStaple` |
| `lifeos:health.meals`      | `MealLog`     |
| `lifeos:health.reports`    | `HealthReport`|
| `lifeos:health.biomarkers` | `Biomarker`   |
| `lifeos:health.protocols`  | `Protocol`    |
| `lifeos:health.protocol_logs` | `ProtocolLog` |

## Next steps

1. **Vitals view** — entry form + trend charts (weight, sleep, water, resting HR).
2. **Nutrition view** — daily targets, staple picker, meal log with snapshot macros.
3. **Medical Vault** — reports + biomarkers with local file references.
4. **Protocols** — schedules, checklists and daily completion logs.
5. **Phase 2 storage** — SQLite adapter (OPFS web / Capacitor native) behind the
   existing repository interface.
6. **PWA + Capacitor packaging** — manifest is in place; add service worker and
   native shells after feature work.
# LIFEOS
