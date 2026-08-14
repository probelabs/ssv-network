# Role run: hazard-analysis (full 51-REQ corpus)

**Date:** 2026-07-22  
**Actor:** agent:hazard-analysis  
**Catalog:** 1.7.0 (project pin)

## Preconditions
- Spec-review exit green (ambiguity, decomposition_reviewed, annotation, numbering, req_type, evidence tags).
- All 51 REQs had stakeholder obligations where required; 42 review REQs lacked hazard_review.

## Work performed
Five parallel product-surface campaigns + orchestrator close-out:

| Batch | Surfaces |
|-------|----------|
| Staking | STK-STK1, SYS-STA1/CMR1, SW-STK1/CSV1, INT-SCS1 |
| Operators | STK-0PR1, SYS-FEE1/ERN1/REG1/WHT1, SW-OPS1/OPB1/WHT1, INT-OWL1 |
| Oracle+Gov | STK-0RC1/G0V1, SYS-RBT1/EBX1/NWF1/PRM1, SW-DAO1/PRL1, INT-ORC1 |
| Clusters | STK-71Q1, SYS-DEP1/WDW1/QDT1/REA1/MGT1, SW-CLS1/CLB1/PKG1/PRX1, INT-EBR1/PRX1 |
| Validators | SYS-VREG/VRMV/VEXT, SW-VAL1/VLB1, INT-VCL1 |

Per REQ:
1. `catalog suggest` (embed) prioritized candidates; judgment via applies_when.
2. ACCEPT with `--worst-case` + `--severity` grades.
3. SUPPRESS non-fits with ≥32-char concrete rationales (AMM/swap/bridge/CLMM noise, language non-fits).
4. Stamp `hazard_review` four categories @ 1.7.0.
5. High/critical → hunt vectors (new + existing closed-null / closed-ki).

### Baseline resolution
`oracle_bound_manipulation_reviewed` ACCEPTed on STK-0RC1, STK-G0V1, SYS-RBT1, SYS-EBX1, INT-ORC1, INT-EBR1, SW-DAO1.

### Decomposition close-out
- Leaf REQs received `implemented_by` overlay traces to production modules/libs.
- STK-71Q1 scenario classes (nominal/error_handling/boundary) pushed to SYS-QDT1.
- `obligation_decomposition_complete`: **434 obligations on 51 REQs covered**.

### Residual honest debt (not suppressed)
- SEC-SSV-01..05 KnownIssues remain open where previously filed.
- Empty cSSV reward orphan: SEC-SSV-02 / V-STK-REWARD-INDEX closed-ki.
- Sticky EB: SEC-SSV-03/05 with closed-ki vectors.

## Exit condition
```
proof audit --check obligation_baseline --check obligation_decomposition_complete \
  --check obligation_suppression_rationale --check obligation_suppression_reviewer \
  --check code_signal_obligations_reviewed --check unresearched_p0_vectors \
  --check high_severity_obligation_without_vector --check vector_campaign_hygiene
```
**Result: 0 errors / 0 warnings** (plus hazard_review_current clean).

## Next role
**coverage** — evidence triples + MC/DC for every accepted obligation under `evidence_strict`.
