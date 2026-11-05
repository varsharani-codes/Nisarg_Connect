/**
 * NisargConnect: Eco-Actions Deployment & Transition Configuration
 *
 * Controls whether eco-action submissions use the trusted Supabase RPC
 * `record_eco_action` or the temporary legacy direct INSERT bridge.
 *
 * IMPORTANT:
 * - Kept strictly as `false` in Stage 1 because the RPC is not yet deployed.
 * - In Stage 2/3, after the database migration deploys `record_eco_action`
 *   and revokes direct INSERT privileges, this flag is switched to `true`.
 * - When `true`, legacy fallback is permanently disabled and runtime errors
 *   fail safely without falling back to direct table inserts.
 */
export const ECO_ACTIONS_CONFIG = {
  USE_RECORD_ECO_ACTION_RPC: true,
};

