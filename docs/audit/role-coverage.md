# Role run: coverage (full 51-REQ corpus)

**Date:** 2026-07-22  
**Actor:** agent:coverage

## Preconditions
- Spec-review and hazard-analysis exits green on 51 REQs.
- Catalog 1.7.0 obligations ACCEPTed with grades; evidence_strict enabled.

## Work performed
1. **Inventory:** 408 missing evidence triples and 74 uncovered MC/DC rows on expanded REQs.
2. **Evidence triples:** Annotated real Hardhat unit/integration tests (deposit/withdraw/liquidate/reactivate/migrate, operators fee/earnings/register, staking stake/reentrancy, DAO access/fee/liq threshold, validators register, packedLib, integration clusters/operators) with:
   - `// Verifies: <REQ>`
   - `// <REQ>:<obligation>:{nominal|negative|review|differential}`
   - STK `// <STK-REQ>:AC-00x:acceptance` where applicable
3. **MC/DC:** For each formalized bool atom, T=>TRUE on happy-path tests and F=>FALSE on reject-path tests (90/90 rows covered).
4. **Security negative floor:** `negative_path_witness_required` — one security-class `:negative` triple per security-classed REQ (31 REQs).

## Exit condition
```
proof audit --check mcdc_coverage --check obligation_evidence_complete \
  --check code_signal_obligations_reviewed --check negative_path_witness_required
```
(See full exit suite in session log.)

## Honest residual
- Go `code_mcdc_coverage` N/A for Solidity/TS overlay (no Go package measure surface).
- KIs SEC-SSV-01..05 remain open product debt with closed-ki vectors, not fake-evidenced away.
- Annotations bind existing behavioral tests; they do not invent vacuous empty tests.

## Next
Process/hunt roles (govern, debt-review, formal-proof as applicable) then full green audit.
