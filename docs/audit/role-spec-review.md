# Role run: spec-review (full 51-REQ corpus)

**Date:** 2026-07-22  
**Actor:** agent:spec-review  
**Corpus:** 51 REQs (6 STK / 23 SYS / 14 SW / 8 INT)

## Preconditions
- Onboard corpus complete at 51 REQs after thin 9-REQ overlay rejected.
- Role loaded via `proof role show spec-review --format agent`.

## Work performed
1. **Layering / decomposition**
   - Confirmed STK → SYS → SW/INT parent links for product surfaces.
   - Recorded honest `decomposition` gap reviews for parent FRETish ownership on:
     - `SYS-REQ-260709-DA01` (`dao_parameter_bounds`)
     - `SYS-REQ-260709-STK` (`cssv_staking_conserved`)
     - `SYS-REQ-260709-VA01` (`validator_lifecycle_bound`)
   - Pattern matches existing C7S1/0PS1: parent atom owned at SYS; children refine module/lib interfaces with distinct FRETish atoms.
   - Gap score: 6/6 parents decomposed (100%).

2. **Ambiguity**
   - `ambiguity_reviewed`: 0 ambiguous pairs (57 pairs checked).
   - Tightened STK descriptions to shall + precise outcomes for the five product-surface stakeholder REQs.

3. **Obligation declarations (stakeholder)**
   - Declared honest obligation checklists on all STK REQs (not empty):
     - STK-REQ-260709-SSV1: 11 (pre-existing umbrella)
     - STK-REQ-260722-STK1: 12 (staking/cSSV/rewards)
     - STK-REQ-260722-0PR1: 12 (operator fees/earnings)
     - STK-REQ-260722-0RC1: 10 (oracle EB)
     - STK-REQ-260722-71Q1: 12 (liquidation)
     - STK-REQ-260722-G0V1: 10 (governance)
   - SYS/SW/INT full catalog ACCEPT/SUPPRESS deferred to **hazard-analysis** (role routing).

4. **FRETish / domain**
   - Formalized all 13 SW-REQ-260722-CS71-* and 6 INT-REQ-260722-EBR1-* with component-scoped bool output atoms + `proof var add`.
   - SYS-REQ-260722-DEP1-* already had FRETish atoms from onboard.
   - Domain auxiliaries added: `validators.operator_set_size` [4,13], `clusters.max/default_eb_per_validator_eth`, `packed_lib` digit scales.

5. **Hygiene**
   - numbering tombstones, evidence tags, req_type vs description, annotation_validity: clean.

## Exit condition (role)
```
proof audit --check ambiguity_reviewed --check decomposition_reviewed \
  --check annotation_validity --check spec_lint_numbering_gaps_has_tombstone \
  --check spec_lint_evidence_tag_exists --check spec_lint_req_type_vs_description
```
**Result: Errors: 0  Warnings: 0**

## Hand judgment (role requires)
- Every stakeholder REQ now declares obligation classes it actually carries.
- Spec is well-formed, not complete or proven — hazard-analysis + coverage next.
- Residual formalization "unknown" on STK REQs is intentional (`formalization_strategy: informal` stakeholder stories).

## Next role
**hazard-analysis** — walk every REQ against catalog 1.7.0; ACCEPT / SUPPRESS / DEFER / DRAFT with decisions.
