# Kill-blind residual pass — 2026-07-22

**Protocol:** `docs/audit/KILL-BLIND-RESIDUAL-PROTOCOL.md`  
**Frame:** F-OPERATOR + F-CLUSTER (whitelist / register surface)  
**Rule:** No SEC-SSV cookbooks as attack recipes during hunt; integrator de-dupes after.

## Surface forced

1. **Private operator whitelist dual-path** (bitmap + contract) — unprivileged register without grant?
2. **Whitelisting contract staticcall** — reentrancy / bypass?
3. **registerValidator without nonReentrant** — CEI / double-register?

## Instruments used (domain only)

- Source: `OperatorLib.updateClusterOperatorsOnRegistration`, `SSVOperatorsWhitelist.sol`, `SSVValidators.registerValidator`
- Existing unit/access tests as regression, not recipe

## Attempts & outcomes

| Attempt | Result |
|---------|--------|
| Register on private op without whitelist | Reverts (bitmap/legacy/contract checks) — **closed-null** |
| Whitelisting contract is staticcall | Cannot mutate / reenter withdraw — **closed-null** |
| setOperatorsWhitelistingContract leaves old EOA in bitmap | **Ops footgun / self-harm** if operator misconfigures; not third-party bypass without prior grant — **APPROVAL_CLASS / Info** |
| Unguarded register ETH path | No external mutable call on happy path; **closed-null** for Med+ |

## Disposition

| Field | Value |
|-------|--------|
| status | null |
| novelHigh | false |
| refuse_code | EXHAUSTED_NULL |
| residual | `proof/residuals/R-hunt-round3-null.yaml` (extended) |

## Accept criteria

No new e2e chain PoC with untrusted principal/yield theft. **Do not file KI.**

## Integrator de-dupe

Against SEC-SSV-01…05: no overlap. Whitelist footgun already in near-miss tables (`role-auditor`, operator hunt).
