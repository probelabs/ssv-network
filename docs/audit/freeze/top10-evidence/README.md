# Top-10 evidence freeze (SSV Specter / audit closeout)

**What this is:** a **judge-facing freeze bundle skeleton** ported from Tare `top10-evidence` — **not** a list of 10 novel Highs.

**Policy (Tare):** freeze at honest residual inventory; **do not invent Highs** to fill a quota. Novel High count from Specter campaigns remains **0** unless a hard ghost + untrusted path is minimized into a ship KI.

## Bundle contents

| Artifact | Role |
|----------|------|
| [SUBMIT-SET-DECISION.md](./SUBMIT-SET-DECISION.md) | Authoritative ship / park / skip for SEC-SSV open residuals |
| [evidence-bindings.md](./evidence-bindings.md) | Link tests, digests, re-verify instructions |
| [prod-config-bind.md](./prod-config-bind.md) | Protocol + live config pin (Tare prod-snapshot port) |
| [specter-pentest.log](./specter-pentest.log) | How to capture (placeholder until freeze run) |
| [mcdc-req.md](./mcdc-req.md) | Pointer to proof / req MC-DC closeout |

## Freeze checklist

1. Run `bash scripts/ci-ssv-specter.sh full` (or at least `fast` + KI campaign 06).
2. Capture log → `specter-pentest.log` (see instructions inside that file).
3. Confirm SUBMIT-SET-DECISION matches open `proof/known-issues/SEC-SSV-*.yaml`.
4. Bind digests / gist URLs in `evidence-bindings.md`.
5. Point mCDC / frettish closeout at `proof/` (see `mcdc-req.md`).

## Related

- Immunefi gists: `docs/audit/immunefi/`
- Known issues: `proof/known-issues/`
- Specter CI: `scripts/ci-ssv-specter.sh`
- Tare learning: `docs/audit/learn-tare/05-methodology-and-porting.md` §2
