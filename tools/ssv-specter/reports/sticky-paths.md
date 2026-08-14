# Sticky-State Grammar Paths

## STICKY-SSV-EMPTY-MIGRATE-PHANTOM
STICKY-SSV-EMPTY-MIGRATE-PHANTOM: REG → EB_HIGH → MINE → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: SSV empty-remove leaves sticky explicit vUnits; migrate injects phantom operator/DAO deviation (SEC-SSV-05).
- KI: SEC-SSV-05
- watch: operatorEthVUnits, daoEarnings, clusterEB.vUnits

## STICKY-ETH-EMPTY-RESET-UNDERCHARGE
STICKY-ETH-EMPTY-RESET-UNDERCHARGE: REG → EB_MAX → MINE → EMPTY → REG → MINE → SNAPSHOT

- hypothesis: ETH empty-remove resets explicit EB to implicit 32; re-register undercharges fees (SEC-SSV-03).
- KI: SEC-SSV-03
- watch: feeBurn, explicitVUnits, implicitBaseline

## STICKY-LIQ-STALE-EB
STICKY-LIQ-STALE-EB: REG → EB_HIGH → MINE → WDW → LIQ → SNAPSHOT

- hypothesis: Liquidation without fresh root may use stale low EB (SEC-SSV-04) — underpay period fees.
- KI: SEC-SSV-04
- watch: liquidatable, vUnitsAtLiq

## STICKY-MIGRATE-THEN-EMPTY
STICKY-MIGRATE-THEN-EMPTY: REG → EB_HIGH → MIGRATE → MINE → EMPTY → SNAPSHOT

- hypothesis: ETH path after migrate should clear sticky units on empty; residual is bug.
- KI: SEC-SSV-05, SEC-SSV-03
- watch: operatorEthVUnits, clusterEB

## STICKY-DOUBLE-EMPTY-CYCLE
STICKY-DOUBLE-EMPTY-CYCLE: REG → EB_HIGH → EMPTY → REG → EB_MAX → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Two empty cycles with escalating EB maximize sticky residual before migrate.
- KI: SEC-SSV-05
- watch: phantomVUnits

## STICKY-REACT-STALE-EB
STICKY-REACT-STALE-EB: REG → EB_HIGH → LIQ → REACT → MINE → SNAPSHOT

- hypothesis: Reactivate with stale high EB: solvency checked on stale snapshot; first post-react EB update may auto-liq.
- KI: —
- watch: active, autoLiquidated, balanceVsThreshold

## GEN-STICKY-c1-EB_HIGH-0
GEN-STICKY-c1-EB_HIGH-0: REG → EB_HIGH → MINE → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 1×(REG·EB_HIGH·MINE) then EMPTY→MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c1-EB_HIGH-1
GEN-STICKY-c1-EB_HIGH-1: REG → EB_HIGH → MINE → EMPTY → REG → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 1×(REG·EB_HIGH·MINE) then EMPTY→REG·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c1-EB_HIGH-2
GEN-STICKY-c1-EB_HIGH-2: REG → EB_HIGH → MINE → EMPTY → MIGRATE → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 1×(REG·EB_HIGH·MINE) then EMPTY→MIGRATE·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c1-EB_HIGH-3
GEN-STICKY-c1-EB_HIGH-3: REG → EB_HIGH → MINE → EMPTY → REG → EB_HIGH → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 1×(REG·EB_HIGH·MINE) then EMPTY→REG·EB_HIGH·EMPTY·MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c2-EB_HIGH-4
GEN-STICKY-c2-EB_HIGH-4: REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 2×(REG·EB_HIGH·MINE) then EMPTY→MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c2-EB_HIGH-5
GEN-STICKY-c2-EB_HIGH-5: REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → EMPTY → REG → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 2×(REG·EB_HIGH·MINE) then EMPTY→REG·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c2-EB_HIGH-6
GEN-STICKY-c2-EB_HIGH-6: REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → EMPTY → MIGRATE → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 2×(REG·EB_HIGH·MINE) then EMPTY→MIGRATE·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c2-EB_HIGH-7
GEN-STICKY-c2-EB_HIGH-7: REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → EMPTY → REG → EB_HIGH → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 2×(REG·EB_HIGH·MINE) then EMPTY→REG·EB_HIGH·EMPTY·MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c3-EB_HIGH-8
GEN-STICKY-c3-EB_HIGH-8: REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 3×(REG·EB_HIGH·MINE) then EMPTY→MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c3-EB_HIGH-9
GEN-STICKY-c3-EB_HIGH-9: REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → EMPTY → REG → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 3×(REG·EB_HIGH·MINE) then EMPTY→REG·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c3-EB_HIGH-10
GEN-STICKY-c3-EB_HIGH-10: REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → EMPTY → MIGRATE → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 3×(REG·EB_HIGH·MINE) then EMPTY→MIGRATE·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c3-EB_HIGH-11
GEN-STICKY-c3-EB_HIGH-11: REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → REG → EB_HIGH → MINE → EMPTY → REG → EB_HIGH → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 3×(REG·EB_HIGH·MINE) then EMPTY→REG·EB_HIGH·EMPTY·MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c1-EB_MAX-12
GEN-STICKY-c1-EB_MAX-12: REG → EB_MAX → MINE → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 1×(REG·EB_MAX·MINE) then EMPTY→MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c1-EB_MAX-13
GEN-STICKY-c1-EB_MAX-13: REG → EB_MAX → MINE → EMPTY → REG → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 1×(REG·EB_MAX·MINE) then EMPTY→REG·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c1-EB_MAX-14
GEN-STICKY-c1-EB_MAX-14: REG → EB_MAX → MINE → EMPTY → MIGRATE → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 1×(REG·EB_MAX·MINE) then EMPTY→MIGRATE·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c1-EB_MAX-15
GEN-STICKY-c1-EB_MAX-15: REG → EB_MAX → MINE → EMPTY → REG → EB_HIGH → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 1×(REG·EB_MAX·MINE) then EMPTY→REG·EB_HIGH·EMPTY·MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c2-EB_MAX-16
GEN-STICKY-c2-EB_MAX-16: REG → EB_MAX → MINE → REG → EB_MAX → MINE → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 2×(REG·EB_MAX·MINE) then EMPTY→MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c2-EB_MAX-17
GEN-STICKY-c2-EB_MAX-17: REG → EB_MAX → MINE → REG → EB_MAX → MINE → EMPTY → REG → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 2×(REG·EB_MAX·MINE) then EMPTY→REG·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c2-EB_MAX-18
GEN-STICKY-c2-EB_MAX-18: REG → EB_MAX → MINE → REG → EB_MAX → MINE → EMPTY → MIGRATE → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 2×(REG·EB_MAX·MINE) then EMPTY→MIGRATE·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c2-EB_MAX-19
GEN-STICKY-c2-EB_MAX-19: REG → EB_MAX → MINE → REG → EB_MAX → MINE → EMPTY → REG → EB_HIGH → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 2×(REG·EB_MAX·MINE) then EMPTY→REG·EB_HIGH·EMPTY·MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c3-EB_MAX-20
GEN-STICKY-c3-EB_MAX-20: REG → EB_MAX → MINE → REG → EB_MAX → MINE → REG → EB_MAX → MINE → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 3×(REG·EB_MAX·MINE) then EMPTY→MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c3-EB_MAX-21
GEN-STICKY-c3-EB_MAX-21: REG → EB_MAX → MINE → REG → EB_MAX → MINE → REG → EB_MAX → MINE → EMPTY → REG → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 3×(REG·EB_MAX·MINE) then EMPTY→REG·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c3-EB_MAX-22
GEN-STICKY-c3-EB_MAX-22: REG → EB_MAX → MINE → REG → EB_MAX → MINE → REG → EB_MAX → MINE → EMPTY → MIGRATE → MINE → SNAPSHOT

- hypothesis: Generated sticky stress: 3×(REG·EB_MAX·MINE) then EMPTY→MIGRATE·MINE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn

## GEN-STICKY-c3-EB_MAX-23
GEN-STICKY-c3-EB_MAX-23: REG → EB_MAX → MINE → REG → EB_MAX → MINE → REG → EB_MAX → MINE → EMPTY → REG → EB_HIGH → EMPTY → MIGRATE → SNAPSHOT

- hypothesis: Generated sticky stress: 3×(REG·EB_MAX·MINE) then EMPTY→REG·EB_HIGH·EMPTY·MIGRATE·SNAPSHOT
- KI: SEC-SSV-03, SEC-SSV-05
- watch: clusterEB, operatorEthVUnits, feeBurn
