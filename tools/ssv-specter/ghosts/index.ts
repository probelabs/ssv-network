/**
 * SSV Specter — ghost conservation suite (TareGhostState port).
 */

export type {
  SsvClusterSnap,
  PackedEthAmount,
  DualDenomConflict,
  PhantomMigrateObs,
  SsvSnapshot,
  HardCheckResult,
  SoftCheckResult,
  GhostTelemetry,
} from "./types.ts";

export {
  SsvGhostState,
  VUNITS_PER_VALIDATOR,
  MIN_OPS,
  MAX_OPS,
  getSharedGhost,
  resetSharedGhost,
  setSharedGhost,
} from "./ssv-ghost-state.ts";
