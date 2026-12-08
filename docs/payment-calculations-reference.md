# Payment Calculations Quick Reference

## Formula Summary

### For Payment Amount: ₹X

```
Platform Fee = X × (PLATFORM_FEE_PERCENT / 100)
Platform Fee GST = Platform Fee × (GST_PERCENT / 100)
Base for TDS = X - Platform Fee - Platform Fee GST
TDS = Base for TDS × TDS_RATE
Net to Expert = Base for TDS - TDS
```

---

## Calculation Examples

### Example 1: ₹100,000 Payment (Verified PAN)

**Inputs**:
- Payment Amount: ₹100,000
- Platform Fee: 15%
- GST: 18%
- TDS Rate: 10% (Verified PAN)

**Calculations**:
```
Platform Fee = ₹100,000 × 0.15 = ₹15,000
Platform Fee GST = ₹15,000 × 0.18 = ₹2,700
Base for TDS = ₹100,000 - ₹15,000 - ₹2,700 = ₹82,300
TDS = ₹82,300 × 0.10 = ₹8,230
Net to Expert = ₹82,300 - ₹8,230 = ₹74,070
```

**Summary**:
- Client Pays: ₹100,000
- Platform Receives: ₹17,700 (₹15,000 + ₹2,700)
- TDS Deducted: ₹8,230
- Expert Receives: ₹74,070

---

### Example 2: ₹100,000 Payment (Unverified PAN)

**Inputs**:
- Payment Amount: ₹100,000
- Platform Fee: 15%
- GST: 18%
- TDS Rate: 20% (Unverified PAN)

**Calculations**:
```
Platform Fee = ₹100,000 × 0.15 = ₹15,000
Platform Fee GST = ₹15,000 × 0.18 = ₹2,700
Base for TDS = ₹100,000 - ₹15,000 - ₹2,700 = ₹82,300
TDS = ₹82,300 × 0.20 = ₹16,460
Net to Expert = ₹82,300 - ₹16,460 = ₹65,840
```

**Summary**:
- Client Pays: ₹100,000
- Platform Receives: ₹17,700
- TDS Deducted: ₹16,460
- Expert Receives: ₹65,840

---

### Example 3: ₹50,000 Payment (Verified PAN)

**Inputs**:
- Payment Amount: ₹50,000
- Platform Fee: 15%
- GST: 18%
- TDS Rate: 10% (Verified PAN)

**Calculations**:
```
Platform Fee = ₹50,000 × 0.15 = ₹7,500
Platform Fee GST = ₹7,500 × 0.18 = ₹1,350
Base for TDS = ₹50,000 - ₹7,500 - ₹1,350 = ₹41,150
TDS = ₹41,150 × 0.10 = ₹4,115
Net to Expert = ₹41,150 - ₹4,115 = ₹37,035
```

**Summary**:
- Client Pays: ₹50,000
- Platform Receives: ₹8,850
- TDS Deducted: ₹4,115
- Expert Receives: ₹37,035

---

## Security Deposit Calculation

### Formula

```
Base Amount = Project Budget × 0.10 (10%)
GST = Base Amount × 0.18 (18%)
Total = Base Amount + GST
```

### Example: ₹500,000 Project Budget

```
Base Amount = ₹500,000 × 0.10 = ₹50,000
GST = ₹50,000 × 0.18 = ₹9,000
Total Security Deposit = ₹50,000 + ₹9,000 = ₹59,000
```

---

## Timesheet Payment Calculation

### Formula

```
Base Amount = Deliverable Amount
GST = Base Amount × 0.18 (18%)
Total Client Pays = Base Amount + GST
```

### Example: ₹80,000 Deliverable

```
Base Amount = ₹80,000
GST = ₹80,000 × 0.18 = ₹14,400
Total Client Pays = ₹80,000 + ₹14,400 = ₹94,400
```

**Then apply payout calculation on ₹94,400**:
```
Platform Fee = ₹94,400 × 0.15 = ₹14,160
Platform Fee GST = ₹14,160 × 0.18 = ₹2,548.80
Base for TDS = ₹94,400 - ₹14,160 - ₹2,548.80 = ₹77,691.20
TDS (10%) = ₹77,691.20 × 0.10 = ₹7,769.12
Net to Expert = ₹77,691.20 - ₹7,769.12 = ₹69,922.08
```

---

## TDS Rate Matrix

| PAN Status | TDS Rate | Example (₹100K payment) |
|------------|----------|-------------------------|
| VERIFIED | 10% | ₹8,230 TDS |
| PENDING | 20% | ₹16,460 TDS |
| ABSENT | 20% | ₹16,460 TDS |

**Note**: TDS is calculated on `Base for TDS` (amount after platform fee and GST)

---

## Platform Fee Matrix

| Payment Amount | Platform Fee (15%) | GST (18%) | Total Platform Fee |
|----------------|-------------------|-----------|-------------------|
| ₹10,000 | ₹1,500 | ₹270 | ₹1,770 |
| ₹25,000 | ₹3,750 | ₹675 | ₹4,425 |
| ₹50,000 | ₹7,500 | ₹1,350 | ₹8,850 |
| ₹100,000 | ₹15,000 | ₹2,700 | ₹17,700 |
| ₹250,000 | ₹37,500 | ₹6,750 | ₹44,250 |
| ₹500,000 | ₹75,000 | ₹13,500 | ₹88,500 |

---

## Net Payout Matrix (Verified PAN - 10% TDS)

| Payment Amount | Platform Fee | TDS | Net to Expert |
|----------------|--------------|-----|---------------|
| ₹10,000 | ₹1,770 | ₹823 | ₹7,407 |
| ₹25,000 | ₹4,425 | ₹2,057.50 | ₹18,517.50 |
| ₹50,000 | ₹8,850 | ₹4,115 | ₹37,035 |
| ₹100,000 | ₹17,700 | ₹8,230 | ₹74,070 |
| ₹250,000 | ₹44,250 | ₹20,575 | ₹185,175 |
| ₹500,000 | ₹88,500 | ₹41,150 | ₹370,350 |

---

## Net Payout Matrix (Unverified PAN - 20% TDS)

| Payment Amount | Platform Fee | TDS | Net to Expert |
|----------------|--------------|-----|---------------|
| ₹10,000 | ₹1,770 | ₹1,646 | ₹6,584 |
| ₹25,000 | ₹4,425 | ₹4,115 | ₹18,460 |
| ₹50,000 | ₹8,850 | ₹8,230 | ₹32,920 |
| ₹100,000 | ₹17,700 | ₹16,460 | ₹65,840 |
| ₹250,000 | ₹44,250 | ₹41,150 | ₹164,600 |
| ₹500,000 | ₹88,500 | ₹82,300 | ₹329,200 |

---

## Percentage Breakdown

### For Verified PAN (10% TDS)

| Component | Percentage of Payment | Example (₹100K) |
|-----------|----------------------|-----------------|
| Platform Fee | 15% | ₹15,000 |
| Platform Fee GST | 2.7% | ₹2,700 |
| TDS | 8.23% | ₹8,230 |
| Net to Expert | 74.07% | ₹74,070 |

### For Unverified PAN (20% TDS)

| Component | Percentage of Payment | Example (₹100K) |
|-----------|----------------------|-----------------|
| Platform Fee | 15% | ₹15,000 |
| Platform Fee GST | 2.7% | ₹2,700 |
| TDS | 16.46% | ₹16,460 |
| Net to Expert | 65.84% | ₹65,840 |

---

## Rounding Rules

All calculations use **2 decimal place rounding**:
- Function: `round2(n) = Math.round(n * 100) / 100`
- Example: ₹8,230.456 → ₹8,230.46

---

## Environment Variable Overrides

### Default Values
```env
PLATFORM_FEE_PERCENT=15
PLATFORM_FEE_GST_PERCENT=18
TDS_RATE_PERCENT=10  # Optional override
```

### Custom Configuration Example
```env
PLATFORM_FEE_PERCENT=20    # 20% platform fee
PLATFORM_FEE_GST_PERCENT=18 # 18% GST (unchanged)
TDS_RATE_PERCENT=15         # 15% TDS (overrides PAN-based rate)
```

**Note**: If `TDS_RATE_PERCENT` is set, it overrides the PAN-based TDS calculation.

---

## Quick Calculation Tool

### JavaScript Function

```javascript
function calculatePayout(amount, tdsRate = 0.10, platformFeePercent = 15, gstPercent = 18) {
  const round2 = (n) => Math.round(n * 100) / 100;
  
  const platformFee = round2(amount * (platformFeePercent / 100));
  const platformFeeGst = round2(platformFee * (gstPercent / 100));
  const baseForTds = round2(amount - platformFee - platformFeeGst);
  const tds = round2(baseForTds * tdsRate);
  const netToExpert = round2(baseForTds - tds);
  
  return {
    grossAmount: amount,
    platformFee,
    platformFeeGst,
    totalPlatformFee: round2(platformFee + platformFeeGst),
    baseForTds,
    tds,
    netToExpert,
    breakdown: {
      platformFeePercent: (platformFee / amount * 100).toFixed(2) + '%',
      tdsPercent: (tds / amount * 100).toFixed(2) + '%',
      netPercent: (netToExpert / amount * 100).toFixed(2) + '%'
    }
  };
}

// Example usage
const result = calculatePayout(100000, 0.10); // ₹100K, 10% TDS
console.log(result);
```

---

## Key Takeaways

1. **Platform Fee**: Always 15% of payment amount
2. **GST on Platform Fee**: Always 18% of platform fee
3. **TDS Base**: Payment amount minus platform fee and GST
4. **TDS Rate**: 10% (verified PAN) or 20% (unverified/absent PAN)
5. **Net to Expert**: Base for TDS minus TDS
6. **Client Pays**: Deliverable amount + 18% GST
7. **Security Deposit**: 10% of budget + 18% GST

---

## Compliance Notes

- All amounts rounded to 2 decimal places
- TDS always deducted from expert payout
- Platform fee calculated before TDS
- GST applied to platform fee, not to TDS base
- Security deposit is separate from deliverable payments
