export type PayoutBreakdown = {
  platformFee: number;
  platformFeeGst: number;
  baseForTds: number;
  tds: number;
  netToExpert: number;
};

export function computePayout(amount: number, opts: { tdsRate?: number }): PayoutBreakdown {
  // Use environment variables for fees and rates, with defaults
  const platformFeePercent = Number(process.env.PLATFORM_FEE_PERCENT ?? '15'); // % - Default 15%
  const gstPercent = Number(process.env.PLATFORM_FEE_GST_PERCENT ?? '18'); // % - Default 18%
  
  // TDS rate: use provided rate, or environment variable, or default based on PAN status
  // If opts.tdsRate is provided, use it; otherwise use env var or calculate from PAN status
  const tdsRate = opts.tdsRate ?? Number(process.env.TDS_RATE_PERCENT ?? '10') / 100; // Convert % to decimal

  // Calculate platform fee and GST
  const platformFee = round2(amount * (platformFeePercent / 100));
  const platformFeeGst = round2(platformFee * (gstPercent / 100));
  
  // Base for TDS calculation (amount after platform fee and GST)
  const baseForTds = round2(amount - platformFee - platformFeeGst);
  
  // Calculate TDS (always deducted from expert payout)
  const tds = round2(baseForTds * tdsRate);
  
  // Net amount to expert (after platform fee, GST, and TDS)
  const netToExpert = round2(baseForTds - tds);

  return { platformFee, platformFeeGst, baseForTds, tds, netToExpert };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}


