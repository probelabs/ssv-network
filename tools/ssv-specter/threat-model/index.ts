/**
 * SSV Specter — Threat model layer (Tare threat_model port)
 */

export {
  HAZARDS,
  CATALOG_SIZE,
  hazardById,
  hazardsByImpact,
  hazardsByMinSpice,
  topSpice,
  hardImpacts,
  catalogReportMd,
  type ActorClass,
  type ImpactClass,
  type Hazard,
} from "./catalog.ts";

export {
  BPS,
  positionValueEth,
  assertNoUntrustedNetTheft,
  softUnderchargeBps,
  softLazyDilutionBps,
  scoreSpice,
  campaignOracleGate,
  huntPriorityHazards,
  type Position,
  type DiffReport,
  type SpiceInputs,
  type SpiceScore,
} from "./spicy-oracles.ts";

export {
  HAZARD_TEMPLATES,
  templateById,
  templatesForTopSpice,
  templateCoverageReport,
  type HazardTemplate,
} from "./hazard-templates.ts";
