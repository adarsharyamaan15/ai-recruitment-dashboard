# Payment System & Compliance Overview

## Executive Summary

The platform uses **Razorpay** as the payment gateway with **Razorpay Route** for payouts. The system implements a comprehensive escrow-based payment flow with mandatory KYC verification, TDS compliance, and GST handling. All payments are held in escrow before release to ensure compliance with Indian payment merchant laws.

---

## Payment Flow Architecture

### 1. Payment Types

#### A. Security Deposit Payment
- **Purpose**: Client pays 10% of project budget as security deposit before chat unlock
- **Calculation**: 
  - Base Amount = 10% of project budget
  - GST = 18% of base amount
  - Total = Base Amount + GST
- **Status Flow**: `CREATED` → `CAPTURED` → (held in escrow)
- **Location**: `app/api/projects/[id]/security-payment/intent/route.ts`

#### B. Timesheet/Deliverable Payment
- **Purpose**: Client pays for approved deliverables/timesheets
- **Calculation**:
  - Base Amount = Deliverable amount
  - GST = 18% of base amount
  - Total = Base Amount + GST
- **Status Flow**: `CREATED` → `CAPTURED` → `HELD` → `RELEASED`
- **Location**: `app/api/timesheets/[id]/approve-intent/route.ts`

---

## Payment Calculation Breakdown

### Core Calculation Function
**Location**: `lib/services/payouts.ts`

```typescript
computePayout(amount: number, opts: { tdsRate?: number }): PayoutBreakdown
```

### Calculation Formula

For a payment amount `X`:

1. **Platform Fee** = `X × (PLATFORM_FEE_PERCENT / 100)`
   - Default: 15% (configurable via `PLATFORM_FEE_PERCENT` env var)

2. **Platform Fee GST** = `Platform Fee × (GST_PERCENT / 100)`
   - Default: 18% (configurable via `PLATFORM_FEE_GST_PERCENT` env var)

3. **Base for TDS** = `X - Platform Fee - Platform Fee GST`
   - This is the amount on which TDS is calculated

4. **TDS** = `Base for TDS × TDS_RATE`
   - **PAN VERIFIED**: 10% TDS
   - **PAN NOT VERIFIED**: 20% TDS
   - Can be overridden by `TDS_RATE_PERCENT` env var

5. **Net to Expert** = `Base for TDS - TDS`
   - Final amount transferred to expert's bank account

### Example Calculation

**Scenario**: Payment of ₹100,000 with verified PAN

```
Gross Payment Amount: ₹100,000

Platform Fee (15%): ₹15,000
Platform Fee GST (18%): ₹2,700
Total Platform Fee: ₹17,700

Base for TDS: ₹100,000 - ₹17,700 = ₹82,300
TDS (10%): ₹8,230

Net to Expert: ₹82,300 - ₹8,230 = ₹74,070
```

**Summary**:
- Client pays: ₹100,000 (includes 18% GST on deliverable)
- Platform receives: ₹17,700 (fee + GST)
- TDS deducted: ₹8,230
- Expert receives: ₹74,070

---

## Payment Status Lifecycle

### GatewayPaymentStatus Enum

1. **CREATED**: Order created, payment not initiated
2. **CAPTURED**: Payment captured from client
3. **HELD**: Payment held in escrow (compliance requirement)
4. **RELEASED**: Payment released to expert after client approval
5. **REFUNDED**: Payment refunded to client
6. **FAILED**: Payment failed

### Payment Flow States

```
Client Initiates Payment
    ↓
CREATED (Order created)
    ↓
Client Completes Payment
    ↓
CAPTURED (Payment captured)
    ↓
HELD (Escrow - mandatory compliance)
    ↓
Client Releases Payment
    ↓
RELEASED (Transferred to expert)
```

---

## Compliance Measures

### 1. KYC (Know Your Customer) Verification

**Location**: `prisma/schema.prisma` - `ExpertBanking` model

**Requirements**:
- Expert must have approved KYC status before receiving payments
- KYC verification handled by Razorpay Route
- Status stored: `approved`, `pending`, `rejected`

**Implementation**:
- KYC check performed in `app/api/payments/release/route.ts` (line 70)
- Payment cannot be released if KYC status is not `approved`

### 2. PAN Verification

**Status Values**:
- `VERIFIED`: PAN verified by Razorpay
- `PENDING`: PAN submitted, verification in progress
- `ABSENT`: No PAN provided

**TDS Impact**:
- **VERIFIED PAN**: 10% TDS
- **UNVERIFIED/ABSENT PAN**: 20% TDS

**Storage**:
- Only masked PAN stored: `AB******34` (first 2 + last 2 characters)
- Full PAN never stored in database (sent only to Razorpay)

### 3. Escrow Holding (Mandatory Compliance)

**Why**: Compliance with Indian payment merchant laws

**Implementation**:
- All payments automatically held in `HELD` status after capture
- Client must explicitly release payment via `/api/payments/release`
- Payment cannot be auto-transferred to expert

**Code Reference**: `app/api/payments/verify/route.ts` (line 38-45)

### 4. TDS (Tax Deducted at Source) Compliance

**TDS Ledger Model**: `TDSLedger` in schema
- Tracks TDS per expert per financial year
- Enables Form 16A generation
- Fields: `totalTdsDeducted`, `tdsRemitted`, `tdsPending`

**TDS Calculation**:
- Always deducted from expert payout
- Calculated on amount after platform fee and GST
- Rate based on PAN verification status

### 5. GST (Goods and Services Tax) Compliance

**GST Applied To**:
1. **Platform Fee**: 18% GST on 15% platform fee
2. **Security Deposit**: 18% GST on security deposit amount
3. **Timesheet Payments**: 18% GST on deliverable amount

**GSTIN Storage**:
- Optional field in `ExpertBanking` model
- Used for GST compliance reporting

### 6. Data Privacy & Security

**Bank Account Information**:
- **Never stored**: Full account number
- **Stored**: Last 4 digits only (`last4` field)
- **Stored**: IFSC code (public information)
- Full details sent only to Razorpay Route API

**PAN Information**:
- **Never stored**: Full PAN number
- **Stored**: Masked PAN (`AB******34` format)
- Full PAN sent only to Razorpay for verification

**Implementation**: `app/api/provider/settings/route.ts` (lines 312-345)

---

## Razorpay Integration

### Payment Gateway: Razorpay

**Credentials**:
- `RAZORPAY_KEY_ID`: Public key
- `RAZORPAY_KEY_SECRET`: Private key
- `RAZORPAY_WEBHOOK_SECRET`: Webhook signature verification

**Location**: `lib/services/razorpay.ts`

### Payout System: Razorpay Route

**Purpose**: Transfer funds to expert bank accounts

**Linked Account Creation**:
- Expert creates linked account via Razorpay Route
- Stores: `razorpayLinkedAccountId` in `ExpertBanking` table
- KYC verification handled by Razorpay

**Transfer Process**:
- Uses Razorpay Route API for transfers
- Supports multiple transfers per payment (platform fee + expert payout)
- Platform account ID: `RAZORPAY_PLATFORM_ACCOUNT_ID` (optional)

---

## Payment Release Process

### Prerequisites for Release

1. ✅ Payment status must be `HELD`
2. ✅ Expert KYC status must be `approved`
3. ✅ Expert must have `razorpayLinkedAccountId`
4. ✅ Payment must have `paymentId` (captured)

### Release Flow

**Location**: `app/api/payments/release/route.ts`

**Steps**:
1. Validate payment status and expert KYC
2. Calculate TDS rate based on PAN status
3. Compute payout breakdown using `computePayout()`
4. Create transfers:
   - Platform fee transfer (if `RAZORPAY_PLATFORM_ACCOUNT_ID` set)
   - Expert payout transfer (always)
5. Update payment status to `RELEASED`
6. Mark deliverable as `PAID`
7. Check if all deliverables paid → mark project as `COMPLETED`
8. Trigger Pusher notifications

---

## Database Schema

### Key Models

#### GatewayPayment
- Tracks all payment orders and statuses
- Links: Project, Timesheet, Deliverable
- Stores: Order ID, Payment ID, Amount, Status

#### Transfer
- Records actual transfers to experts
- Stores: Gross amount, Platform fee, GST, TDS, Net amount
- Links to GatewayPayment and Expert

#### ExpertBanking
- Stores minimal, PII-safe banking info
- KYC status, PAN status, Linked account ID
- Only masked data stored

#### TDSLedger
- Aggregated TDS tracking per financial year
- Enables Form 16A generation

#### SecurityPayment
- Tracks security deposit payments
- Separate from deliverable payments

---

## Environment Variables

### Payment Configuration

```env
# Platform Fees
PLATFORM_FEE_PERCENT=15          # Default: 15%
PLATFORM_FEE_GST_PERCENT=18     # Default: 18%

# TDS Configuration
TDS_RATE_PERCENT=10              # Override default TDS rate (optional)

# Razorpay Credentials
RAZORPAY_KEY_ID=rzp_xxx
RAZORPAY_KEY_SECRET=xxx
RAZORPAY_WEBHOOK_SECRET=xxx
RAZORPAY_PLATFORM_ACCOUNT_ID=acc_xxx  # Optional: for platform fee transfers
```

---

## Security Measures

### 1. Payment Signature Verification

**Location**: `lib/services/razorpay.ts` - `verifyPaymentSignature()`

- Uses HMAC SHA-256
- Verifies: `order_id|payment_id` with secret key
- Prevents payment tampering

### 2. Webhook Signature Verification

**Location**: `lib/services/razorpay.ts` - `verifyWebhookSignature()`

- Uses HMAC SHA-256 with webhook secret
- Verifies all incoming webhook events
- Prevents unauthorized webhook calls

### 3. Authorization Checks

- Only client or admin can release payments
- Only client can approve timesheets
- Session-based authentication required

### 4. Transaction Safety

- Database transactions ensure atomicity
- Payment status updates are transactional
- Prevents partial state updates

---

## Payment Tracking & Reporting

### Expert Earnings API

**Location**: `app/api/provider/earnings/route.ts`

**Metrics Provided**:
- Total earnings (sum of all released transfers)
- Current month earnings
- Last month earnings
- Growth percentage
- Monthly earnings breakdown (12 months)
- Recent invoices and bookings
- Performance metrics

### Admin Payments API

**Location**: `app/api/admin/payments/route.ts`

**Features**:
- View all payments across platform
- Filter by status, date range
- Payment details with expert/client info
- TDS and fee breakdowns

---

## Compliance Checklist

### ✅ Implemented

- [x] KYC verification mandatory before payout
- [x] PAN verification with TDS rate adjustment
- [x] Escrow holding for all payments
- [x] TDS calculation and deduction
- [x] GST compliance (18% on fees and payments)
- [x] PII-safe data storage (masked PAN, last 4 digits only)
- [x] Payment signature verification
- [x] Webhook signature verification
- [x] TDS ledger for Form 16A generation
- [x] Transaction safety (atomic updates)
- [x] Authorization checks (client/admin only)

### 🔄 Future Enhancements

- [ ] Automatic TDS remittance tracking
- [ ] Form 16A generation API
- [ ] GST invoice generation
- [ ] Payment reconciliation reports
- [ ] Refund processing automation
- [ ] Multi-currency support

---

## Payment Flow Diagrams

### Security Deposit Flow

```
Client → Create Project → Security Deposit Required
    ↓
Client Pays 10% + 18% GST
    ↓
Payment Captured → Status: CAPTURED
    ↓
Chat Unlocked → Project Proceeds
```

### Deliverable Payment Flow

```
Expert Submits Timesheet → Client Approves
    ↓
Client Initiates Payment (Deliverable Amount + 18% GST)
    ↓
Payment Captured → Status: HELD (Escrow)
    ↓
Client Releases Payment
    ↓
Calculate: Platform Fee (15%) + GST (18%) + TDS (10%/20%)
    ↓
Transfer Platform Fee (if account set)
    ↓
Transfer Net Amount to Expert
    ↓
Status: RELEASED → Deliverable: PAID
```

---

## Error Handling

### Common Error Scenarios

1. **KYC Not Approved**
   - Error: `Cannot release payment. Expert KYC not approved.`
   - Status: `pending_kyc`
   - Action: Expert must complete KYC

2. **Payment Not Held**
   - Error: `Payment cannot be released. Current status: {status}`
   - Action: Payment must be in HELD status

3. **Missing Payment ID**
   - Error: `Payment ID not found`
   - Action: Payment must be captured first

4. **Invalid Signature**
   - Error: `Invalid signature`
   - Action: Payment verification failed

---

## Testing & Validation

### Test Scenarios

1. ✅ Payment creation and order generation
2. ✅ Payment capture and escrow holding
3. ✅ Payment release with KYC check
4. ✅ TDS calculation (verified vs unverified PAN)
5. ✅ Platform fee and GST calculations
6. ✅ Multiple transfer creation
7. ✅ Payment signature verification
8. ✅ Webhook event processing

---

## Summary

The payment system is a **comprehensive, compliance-first** implementation that:

1. **Ensures Security**: Escrow holding, signature verification, PII-safe storage
2. **Maintains Compliance**: KYC, PAN verification, TDS, GST
3. **Provides Transparency**: Detailed breakdowns, tracking, reporting
4. **Protects Users**: Authorization checks, transaction safety, error handling

All calculations are transparent, auditable, and compliant with Indian tax and payment regulations.
