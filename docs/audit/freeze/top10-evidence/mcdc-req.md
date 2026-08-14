# mCDC / req closeout note

Tare freeze included `mcdc-req-closeout.log` + an honest **code mCDC blocked** memo when the engine layout did not match `src/`.

## SSV pointer

- **Proof config:** `/workspace/proof.yaml`
- **Requirements / variables:** `/workspace/specs/**`
- **Vectors / residuals:** `/workspace/proof/vectors/`, `/workspace/proof/known-issues/`, `/workspace/proof/reviews/`
- **Known residual evidence:** `/workspace/proof/evidence/`

## What to run (when proof tooling is available)

```bash
# Project-specific proof audit (if installed in environment):
# proof audit
# proof frettish / mcdc — follow repo proof.yaml conventions
```

If full code mCDC is blocked by layout (Hardhat `contracts/` vs engine expectations), **document-and-stop** — do not fake coverage. Prefer:

1. Req-side frettish / vector coverage for SYS-REQ / STK-REQ linked from SEC-SSV YAMLs.
2. Specter + Hardhat PoCs as executable evidence for residual KIs.
3. This freeze folder as the ship/skip receipt.

## Status (skeleton)

| Item | Status |
|------|--------|
| Req inventory linked from SEC-SSV | Present in `proof/known-issues/*.yaml` `affected_requirements` |
| Full mCDC engine run | _Not captured in this skeleton — attach log at freeze_ |
| Honest stop memo | Use this file; do not invent 100% code mCDC |
