/**
 * Hole → forced specialized suite map.
 *
 * Each structural hole in holes.ts MUST have a suite file that exists on disk.
 * Fast CI (`npm run test:pentest:fast`) always runs the in-process pen-test
 * forced set (validation, threat, hunt, CX, sticky, campaigns 06–09). Specialized
 * suites for H1/H2/H5 may live outside that job (integration / fork) but remain
 * the authoritative cover for the hole.
 *
 * TARE port: anti_fuzzer forced suites + ci-domain-fuzzer.sh fast phase.
 */

import { HOLES, type StructuralHole } from "./holes.ts";

/** Repo-relative suite path for a hole. */
export type ForcedSuitePath = string;

/**
 * Explicit map hole id → forced suite path (mirrors holes[].forced_suite).
 * Prefer reading HOLES; this object is for call sites that want a plain Record.
 */
export const FORCED_SUITES: Readonly<Record<string, ForcedSuitePath>> =
  Object.freeze(
    Object.fromEntries(HOLES.map((h) => [h.id, h.forced_suite])) as Record<
      string,
      ForcedSuitePath
    >,
  );

/**
 * Suites that MUST appear in `npm run test:pentest:fast` (in-process Hardhat).
 * Specialized H1/H2/H5 suites that need full network / fork / long integration
 * stay indexed in HOLES but are not duplicated here.
 */
export const FAST_FORCED_SUITE_GLOBS: readonly string[] = [
  "test/pentest/validation/**/*.test.ts",
  "test/pentest/cx/**/*.test.ts",
  "test/pentest/hunt/**/*.test.ts",
  "test/pentest/specter-shadow.test.ts",
  "test/pentest/campaigns/sticky-grammar.campaign.test.ts",
  "test/pentest/campaigns/06-ki-regression.campaign.test.ts",
  "test/pentest/campaigns/07-contaminated.campaign.test.ts",
  "test/pentest/campaigns/08-coupling-bus.campaign.test.ts",
  "test/pentest/campaigns/09-twin-policy.campaign.test.ts",
] as const;

/** All unique forced_suite paths from the hole index. */
export function allForcedSuitePaths(): string[] {
  return [...new Set(HOLES.map((h) => h.forced_suite))];
}

/** Lookup forced suite for a hole id. */
export function forcedSuiteFor(holeId: string): ForcedSuitePath | undefined {
  return FORCED_SUITES[holeId];
}

/** Holes whose forced suite path is under test/pentest (fast-tier compatible). */
export function pentestForcedHoles(): StructuralHole[] {
  return HOLES.filter((h) => h.forced_suite.startsWith("test/pentest/"));
}

/** Holes whose cover is integration or fork (specialized jobs). */
export function specializedJobHoles(): StructuralHole[] {
  return HOLES.filter((h) => !h.forced_suite.startsWith("test/pentest/"));
}
