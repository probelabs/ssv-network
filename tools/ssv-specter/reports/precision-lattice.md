# Precision Lattice

```json
{
  "entrypoints": 9,
  "totalPoints": 255,
  "rejectExpected": 168,
  "acceptExpected": 87
}
```

## Cross-scale poison
- poison:10000000: ethOk=true ssvOk=true
- poison:100000: ethOk=true ssvOk=false
- poison:10000001: ethOk=false ssvOk=false
- poison:300001: ethOk=false ssvOk=false
- poison:1778800000: ethOk=true ssvOk=false
- poison:10000000000: ethOk=true ssvOk=true

## Entrypoints
### clusters.deposit(ETH) (ETH) — 30 points
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈0:res=1 value=1 ok=false
- ETH:base≈0:res=99999 value=99999 ok=false
- ETH:base≈0:res=50000 value=50000 ok=false
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈1000000000000000:res=0 value=1000000000000000 ok=true
- ETH:base≈1000000000000000:res=1 value=1000000000000001 ok=false
- ETH:base≈1000000000000000:res=99999 value=1000000000099999 ok=false
### clusters.withdraw(ETH) (ETH) — 30 points
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈0:res=1 value=1 ok=false
- ETH:base≈0:res=99999 value=99999 ok=false
- ETH:base≈0:res=50000 value=50000 ok=false
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈1000000000000000:res=0 value=1000000000000000 ok=true
- ETH:base≈1000000000000000:res=1 value=1000000000000001 ok=false
- ETH:base≈1000000000000000:res=99999 value=1000000000099999 ok=false
### operators.declareOperatorFee (ETH) — 30 points
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈0:res=1 value=1 ok=false
- ETH:base≈0:res=99999 value=99999 ok=false
- ETH:base≈0:res=50000 value=50000 ok=false
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈1000000000000000:res=0 value=1000000000000000 ok=true
- ETH:base≈1000000000000000:res=1 value=1000000000000001 ok=false
- ETH:base≈1000000000000000:res=99999 value=1000000000099999 ok=false
### operators.reduceOperatorFee (ETH) — 30 points
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈0:res=1 value=1 ok=false
- ETH:base≈0:res=99999 value=99999 ok=false
- ETH:base≈0:res=50000 value=50000 ok=false
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈1000000000000000:res=0 value=1000000000000000 ok=true
- ETH:base≈1000000000000000:res=1 value=1000000000000001 ok=false
- ETH:base≈1000000000000000:res=99999 value=1000000000099999 ok=false
### dao.updateNetworkFee (ETH) — 30 points
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈0:res=1 value=1 ok=false
- ETH:base≈0:res=99999 value=99999 ok=false
- ETH:base≈0:res=50000 value=50000 ok=false
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈1000000000000000:res=0 value=1000000000000000 ok=true
- ETH:base≈1000000000000000:res=1 value=1000000000000001 ok=false
- ETH:base≈1000000000000000:res=99999 value=1000000000099999 ok=false
### dao.updateMinimumLiquidationCollateral (ETH) — 30 points
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈0:res=1 value=1 ok=false
- ETH:base≈0:res=99999 value=99999 ok=false
- ETH:base≈0:res=50000 value=50000 ok=false
- ETH:base≈0:res=0 value=0 ok=true
- ETH:base≈1000000000000000:res=0 value=1000000000000000 ok=true
- ETH:base≈1000000000000000:res=1 value=1000000000000001 ok=false
- ETH:base≈1000000000000000:res=99999 value=1000000000099999 ok=false
### staking.stake(SSV) (SSV) — 25 points
- SSV:base≈0:res=0 value=0 ok=true
- SSV:base≈0:res=1 value=1 ok=false
- SSV:base≈0:res=9999999 value=9999999 ok=false
- SSV:base≈0:res=5000000 value=5000000 ok=false
- SSV:base≈0:res=100000 value=100000 ok=false
- SSV:base≈1000000000:res=0 value=1000000000 ok=true
- SSV:base≈1000000000:res=1 value=1000000001 ok=false
- SSV:base≈1000000000:res=9999999 value=1009999999 ok=false
### legacy.depositSSV (SSV) — 25 points
- SSV:base≈0:res=0 value=0 ok=true
- SSV:base≈0:res=1 value=1 ok=false
- SSV:base≈0:res=9999999 value=9999999 ok=false
- SSV:base≈0:res=5000000 value=5000000 ok=false
- SSV:base≈0:res=100000 value=100000 ok=false
- SSV:base≈1000000000:res=0 value=1000000000 ok=true
- SSV:base≈1000000000:res=1 value=1000000001 ok=false
- SSV:base≈1000000000:res=9999999 value=1009999999 ok=false
### operators.withdrawOperatorEarningsSSV (SSV) — 25 points
- SSV:base≈0:res=0 value=0 ok=true
- SSV:base≈0:res=1 value=1 ok=false
- SSV:base≈0:res=9999999 value=9999999 ok=false
- SSV:base≈0:res=5000000 value=5000000 ok=false
- SSV:base≈0:res=100000 value=100000 ok=false
- SSV:base≈1000000000:res=0 value=1000000000 ok=true
- SSV:base≈1000000000:res=1 value=1000000001 ok=false
- SSV:base≈1000000000:res=9999999 value=1009999999 ok=false