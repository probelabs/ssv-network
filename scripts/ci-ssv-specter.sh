#!/usr/bin/env bash
# Permanent regression CI for SSV Specter + pen-test stack (Tare ci-domain-fuzzer port).
#
# Tiers:
#   fast      (default / PR CI) — validation + cx + hunt + selftest + campaigns 06/07/08/09
#                                 + sticky-grammar + canary + ghost-hard + anti-fuzzer + threat
#   extended  — fast + campaigns 01–05 (executeSample surfaces)
#   nightly   — extended + SPECTER_MAX_CELLS=24 fuller sample matrices
#   full      — nightly + SPECTER_STRICT=1
#
# Intentionally NEVER runs infinite invariant loops / multi-hour Foundry invariant_*.
#
# Usage (from repo root):
#   bash scripts/ci-ssv-specter.sh              # fast
#   bash scripts/ci-ssv-specter.sh fast
#   bash scripts/ci-ssv-specter.sh extended
#   bash scripts/ci-ssv-specter.sh nightly
#   bash scripts/ci-ssv-specter.sh full
#
# See: tools/ssv-specter/README.md · test/pentest/README.md

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

TIER="${1:-fast}"
export NO_GAS_ENFORCE="${NO_GAS_ENFORCE:-true}"

HH=(npx hardhat test)

run_phase() {
  local name="$1"
  shift
  echo
  echo "════════════════════════════════════════════════════════════════"
  echo " ssv-specter CI · tier=${TIER} · phase: ${name}"
  echo " cmd: $*"
  echo "════════════════════════════════════════════════════════════════"
  "$@"
}

count_tests() {
  # Best-effort: hardhat/mocha prints "N passing" on success
  true
}

case "$TIER" in
  fast|ci)
    run_phase "specter_selftest" \
      npx tsx tools/ssv-specter/cli.ts selftest

    # Offline instruments (shadow / twin / lattice / walks / threat / metrics)
    run_phase "validation" \
      "${HH[@]}" \
      test/pentest/validation/framework-honesty.test.ts \
      test/pentest/validation/canary-detector.test.ts \
      test/pentest/validation/walk-recorder.test.ts \
      test/pentest/validation/ghost-hard.test.ts \
      test/pentest/validation/anti-fuzzer-holes.test.ts \
      test/pentest/validation/threat-catalog.test.ts \
      test/pentest/specter-shadow.test.ts

    # Hunt NULL cards (anti-dilution — never invent Highs)
    run_phase "hunt_null" \
      "${HH[@]}" \
      test/pentest/hunt/hunt-null.test.ts \
      test/pentest/hunt/cold-path-killblind.test.ts

    # Minimized CX counterexamples (no long discovery)
    # Naming: CX_<ID>_<ShortName>.test.ts (+ legacy offline sticky CX)
    run_phase "cx" \
      "${HH[@]}" \
      test/pentest/cx/CX_SEC_SSV_05_PhantomMigrate.test.ts \
      test/pentest/cx/CX_SEC_SSV_03_EbReset.test.ts \
      test/pentest/cx/CX_MutationGuards.test.ts \
      test/pentest/cx/cx-sec-ssv-sticky.test.ts

    # Forced residual + coupling + twin-policy + sticky live (not full 01–05 matrices)
    run_phase "campaigns_fast" \
      "${HH[@]}" \
      test/pentest/campaigns/06-ki-regression.campaign.test.ts \
      test/pentest/campaigns/07-contaminated.campaign.test.ts \
      test/pentest/campaigns/08-coupling-bus.campaign.test.ts \
      test/pentest/campaigns/09-twin-policy.campaign.test.ts \
      test/pentest/campaigns/sticky-grammar.campaign.test.ts
    ;;

  extended)
    bash "$0" fast
    run_phase "campaigns_01_05" \
      "${HH[@]}" \
      test/pentest/campaigns/01-cluster-value.campaign.test.ts \
      test/pentest/campaigns/02-operator-fee.campaign.test.ts \
      test/pentest/campaigns/03-staking-cssv.campaign.test.ts \
      test/pentest/campaigns/04-oracle-eb.campaign.test.ts \
      test/pentest/campaigns/05-composition-matrix.campaign.test.ts
    ;;

  nightly)
    export SPECTER_MAX_CELLS="${SPECTER_MAX_CELLS:-24}"
    echo "SPECTER_MAX_CELLS=${SPECTER_MAX_CELLS}"
    bash "$0" extended
    echo
    echo "NOTE: invariant infinite loops / multi-hour Foundry campaigns are intentionally omitted."
    echo "      Prefer SPECTER_STRICT=1 full tier for skip-budget gates."
    ;;

  full|manual)
    export SPECTER_MAX_CELLS="${SPECTER_MAX_CELLS:-24}"
    export SPECTER_STRICT=1
    echo "SPECTER_STRICT=1 SPECTER_MAX_CELLS=${SPECTER_MAX_CELLS}"
    echo "WARNING: full tier enables strict skip budgets — expect longer wall clock than fast."
    bash "$0" nightly
    ;;

  help|-h|--help)
    cat <<EOF
Usage: $0 [fast|extended|nightly|full]

  fast       PR/CI permanent regression (default)
  extended   fast + campaigns 01–05 executeSample
  nightly    extended + SPECTER_MAX_CELLS=24 sample matrices
  full       nightly + SPECTER_STRICT=1 (manual / release)

Never runs infinite invariant loops.

Examples:
  $0
  $0 fast
  npm run test:pentest:fast
  just specter-ci
  just specter-ci-extended
EOF
    exit 0
    ;;

  *)
    cat >&2 <<EOF
error: unknown tier '${TIER}'

Usage: $0 [fast|extended|nightly|full]
EOF
    exit 2
    ;;
esac

echo
echo "ssv-specter CI · tier=${TIER} · OK"
count_tests
