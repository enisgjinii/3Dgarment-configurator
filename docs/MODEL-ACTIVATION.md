# Model Activation and Available Models

This document describes how models are discovered, activated, and surfaced to the 3D configurator.

1. Source of truth

- `public/available-models.json` contains the list of all model combinations that the configurator can render. These identifiers are of the form `neck-<x>_sleeve-<y>_skirt-<z>` (no extension).
- `model_settings` is a Supabase table that contains metadata for each model (model_id, model_name, category, `is_enabled`). The admin UI uses this table to enable/disable models.

2. Admin sync

- The admin route `POST /api/admin/sync-models` will scan `public/models` for `.glb` files and upsert them into `model_settings`. By default inserted models are `is_enabled: true`.

3. Frontend filtering (what we implemented)

- The configurator component uses `lib/hooks/use-available-models.ts` to load `available-models.json`.
- We added a new API endpoint `GET /api/models/active` that returns an array of `model_id` values where `is_enabled` is `true`.
- `use-available-models` now intersects the static available-models list with the active list returned by the API, so only enabled models are shown in the UI.

4. How to add or remove models

- Add a `.glb` file to `public/models` and run the sync endpoint (admin only) or the admin "sync" action in the dashboard to insert it into `model_settings`.
- In the admin dashboard go to Models and toggle the model to Disabled to hide it from the public configurator.

5. Troubleshooting

- If a model is enabled but does not show up in the configurator, ensure its identifier exists in `available-models.json` (it must match the neck/sleeve/skirt combination format).
- Confirm `model_settings.model_id` matches the base identifier used in `available-models.json` (no extensions).

---
