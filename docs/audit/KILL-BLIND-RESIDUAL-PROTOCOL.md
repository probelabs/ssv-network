# Kill-blind residual pass (SSV Specter)

**Port of:** Tare `KILL-BLIND-PASS-PROTOCOL.md` + isolated role memory (R5)  
**Purpose:** Force residual surfaces **without** preloading SEC-SSV writeups as attack cookbooks.  
**Anti-goal:** Rediscover known issues and polish them as novel Highs.

---

## 1. When to run

- After freeze / ship-set decision is stable
- When a subagent claims a “new Medium/High”
- After major Specter instrument changes (new grammar terminal, new ghost)

**Do not** run multi-day open discovery after freeze without a reopen gate.

---

## 2. Kill-blind rules (I1)

1. **Cold start:** Do **not** open `proof/known-issues/SEC-SSV-*.yaml` or Immunefi gists as step-by-step attack recipes during the hunt frame.
2. **Surface force:** Pick one surface from the role list below; drive sticky grammar / twin / lattice / oracle only via **instruments**, not KI prose.
3. **Hard accept or discard in one session:**
   - Accept only with **e2e chain PoC** + new root assumption
   - Else write residual refuse code and stop (no polish)
4. **Integrator merge:** A separate frame (not the hunter) de-dupes against SEC-SSV-01..05 and `proof/residuals/_INDEX.md`.

---

## 3. Isolated role frames (R5)

Run frames **separately** (no shared kill-note groupthink). Integrator merges.

| Frame | Actor | Primary instruments | Untrusted root? |
|-------|-------|---------------------|-----------------|
| F-CLUSTER | Cluster owner | sticky, deposit/wdw/liq, shadow-diff | Yes (own funds) |
| F-OPERATOR | Operator owner | fee declare/execute, earnings, whitelist | Semi (approval-class) |
| F-STAKER | SSV staker | stake/unstake/claim, cSSV transfer | Yes (own stake) |
| F-ORACLE | Single oracle key | commitRoot coalition, EB bounds | Semi (quorum trust) |
| F-LIQUIDATOR | Permissionless liquidator | liquidate, stale EB twin | Yes |
| F-DAO | Owner / upgrade admin | network fee, oracle replace, upgrade | Trusted (OOS unless third-party harm) |

**Hard-fail only on:** G* break or unexplained untrusted net theft (SpicyOracles).  
**Soft:** Lazy dilution, spice scores, catalog completeness.

---

## 4. Refuse-before-polish

If the session ends without new root:

```yaml
status: closed
refuse_code: EXHAUSTED_NULL  # or OOS_TRUST / KNOWN_ISSUE / …
reopen_if:
  - assumption: "…"
```

Do **not** open a draft Immunefi report “to revisit later.”

---

## 5. Dual-track ledger

| Track | Contents |
|-------|----------|
| **A — Ship** | Confirmed KIs with live PoCs only (SEC-SSV-01..05 as documented) |
| **B — Residuals** | Refuse-coded closes; soft Lazy residuals; structural holes H1–H5 |

Never launder Track B into Track A under a new name.

---

## 6. Session checklist

- [ ] Role frame named; instruments listed
- [ ] No KI cookbook open during hunt
- [ ] Ghost hard after steps; walk dump on fail
- [ ] Integrator de-dupe against residual index
- [ ] Accept with e2e **or** refuse code YAML
- [ ] Update freeze submit-set only if ship decision changes
