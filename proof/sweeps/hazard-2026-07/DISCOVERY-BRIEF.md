# Hazard discovery brief (blind)

You are a BLIND discovery worker. Goal: surface REAL, NOVEL security defects.

## Doctrine (MANDATORY — load exact text, do not paraphrase)
Read and follow the exact role text at:
`/workspace/proof/sweeps/hazard-2026-07/hazard-analysis-role.txt`
(`proof role show hazard-analysis --format agent`)

## Method (worst-case-first — apply while reading SOURCE only)
1. **Structural-trust inversion**: For each trust assumption (oracle honesty, owner honesty within role bounds, operator fee honesty within caps, cluster owner self-interest, dual-book migration integrity, packed precision lossless, reentrancy boundaries, UUPS/module routing), invert it and ask what breaks.
2. **Consequence-sink backward-trace**: Start from value sinks (ETH transfer, SSV transfer, operator earnings withdraw, staker claim, liquidate seizure, fee accrual to DAO/stakers, balance underflow/orphan) and walk backward to who can influence inputs.
3. **Composition**: Chain ≥2 public or role-scoped capabilities (register→remove→migrate; stake→sync→claim; declare fee→upgrade window→execute; update EB→liquidate vs not; whitelist contract callback; dual SSV/ETH books).
4. **Re-inversion**: After a candidate path, flip remaining assumptions (honest liquidator, timely oracle, non-zero cSSV supply, non-empty cluster) and re-rate residual worst case.

## Scope rules
- Read ONLY production source under `contracts/**` for your assigned files (and directly called libraries they use).
- DO NOT read: `proof/known-issues/**`, `proof/residuals/**`, Immunefi notes, issue trackers, prior audit PDFs, agent notes about existing bugs.
- DO NOT modify any product source. Read-only.
- Prefer concrete `file:line` mechanisms. If unsure of line, give function + surrounding code quote.

## Output (JSON only as final answer)
Return:
```json
{
  "component": "<name>",
  "worker_id": "<id>",
  "files_read": ["..."],
  "findings": [
    {
      "title": "...",
      "mechanism": "path/to/File.sol:LINE functionName — ...",
      "worst_case": "what a realistic attacker achieves (value loss, permanent freeze, fee undercharge, theft, grief) with capability required",
      "severity": "low|medium|high|critical",
      "attacker_capability": "unprivileged|cluster_owner|operator_owner|oracle|dao_owner|anyone",
      "composition_notes": "optional multi-step chain"
    }
  ],
  "dead_paths_considered": ["brief list of inverted paths that failed to become defects"]
}
```
Max 6 findings. Prefer fewer high-confidence real defects over many speculative. Empty findings is valid only after thorough source read with dead_paths_considered filled.
