# Route map (mechanism → catalog class)

| Candidate | Mechanism words | Catalog hits |
|-----------|-----------------|--------------|
| C1 SSV uint64 overflow freeze | overflow, boundary, liveness | overflow_safety, boundary, permissionless_state_collection_liveness_reviewed |
| C2 ensureETHDefaults fee bypass | derived state, dual path, fee | dual_path_guards_equivalent, accrual_snapshot_before_state_update_reviewed, governance_parameter_bounds_reviewed |
| C3 Whitelist contract short-circuit | access control, enforcement identity | access_control_enforced, control_not_silently_disabled (**GAP**: no "enforcement identity" class) |
| C4 getBurnRateSSV truncation | view consistency, rounding | view_execution_consistency, fixed_point_rounding_reviewed |
| C5 commitRoot zero root | oracle, control fail-closed | oracle_source_trustworthy, control_not_silently_disabled, address_zero_checked (partial) |
| C6 capacity fill blocks reactivate | liveness, role | permissionless_state_collection_liveness_reviewed, role_transition_complete |
| FP-R whitelist reentrancy | reentrancy, callback | reentrancy_protected, callback_sandboxed — **expected FP** (view→STATICCALL) |
| KNOWN shared-pool unbacked | shared pool | shared_pool_liability_fully_backed (SEC-SSV-05 family) |
| KNOWN empty cSSV | empty liquidity | empty_liquidity_reward_time_reviewed (SEC-SSV-02) |
| KNOWN legacy fee execute | upgrade, fixed point | upgrade_version_state_managed, fixed_point_rounding_reviewed (SEC-SSV-01) |

## Catalog GAPs — FILLED + UPSTREAMED 2026-07-24
- "confused deputy" → **builtin** `confused_deputy_prevented` (CWE-441)
  native: `probelabs/reqproof` `pkg/catalog/data/domain/security/confused_deputy_prevented.yaml`
  catalog **v1.9.0** on **main** (`210c9cd`)
- "enforcement identity" → **builtin** `enforcement_identity_consistent` (CWE-863)
  native: `probelabs/reqproof` `pkg/catalog/data/domain/security/enforcement_identity_consistent.yaml`
- "fixed point" literal — use shipped `fixed_point_rounding_reviewed`

Distinct from existing `security_decision_matches_enforcement_identity`
(check-form vs resolve-form of the *same* resource).

Local overlay under `proof/catalog/domain/` remains until proof binary embeds ≥1.9.0.
