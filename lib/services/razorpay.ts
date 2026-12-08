import type { NextRequest } from 'next/server';
import crypto from 'crypto';

type CreateOrderParams = {
  amountInPaise: number;
  currency?: string;
  receipt?: string;
  notes?: Record<string, string>;
};

export type CreateOrderResult = {
  id: string;
  amount: number;
  currency: string;
};

export function getRazorpayCreds() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) {
    throw new Error('Razorpay credentials missing');
  }
  return { key_id, key_secret };
}

export async function createOrder(params: CreateOrderParams): Promise<CreateOrderResult> {
  const { key_id, key_secret } = getRazorpayCreds();
  const res = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
    },
    body: JSON.stringify({
      amount: params.amountInPaise,
      currency: params.currency ?? 'INR',
      receipt: params.receipt,
      notes: params.notes,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to create Razorpay order: ${res.status} ${text}`);
  }
  const json = await res.json();
  return { id: json.id, amount: json.amount, currency: json.currency };
}

export function verifyPaymentSignature(opts: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): boolean {
  const { key_secret } = getRazorpayCreds();
  const hmac = crypto
    .createHmac('sha256', key_secret)
    .update(`${opts.razorpay_order_id}|${opts.razorpay_payment_id}`)
    .digest('hex');
  return hmac === opts.razorpay_signature;
}

export function verifyWebhookSignature(payload: string, signature: string): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) throw new Error('RAZORPAY_WEBHOOK_SECRET missing');
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export async function createTransfer(params: {
  paymentId: string;
  account: string; // linked account id
  amountInPaise: number;
  currency?: string;
  notes?: Record<string, string>;
}): Promise<{ id: string }>
{
  const { key_id, key_secret } = getRazorpayCreds();
  const res = await fetch(`https://api.razorpay.com/v1/payments/${params.paymentId}/transfers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
    },
    body: JSON.stringify({
      transfers: [
        {
          account: params.account,
          amount: params.amountInPaise,
          currency: params.currency ?? 'INR',
          notes: params.notes,
        },
      ],
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to create transfer: ${res.status} ${text}`);
  }
  const json = await res.json();
  const tr = Array.isArray(json.items) ? json.items[0] : json;
  return { id: tr.id };
}

/**
 * Create multiple transfers from a payment (e.g., platform fee + expert payout)
 * @param params - Transfer parameters including multiple transfer destinations
 */
export async function createMultipleTransfers(params: {
  paymentId: string;
  transfers: Array<{
    account: string; // linked account id or 'self' for platform account
    amountInPaise: number;
    currency?: string;
    notes?: Record<string, string>;
  }>;
}): Promise<Array<{ id: string }>>
{
  const { key_id, key_secret } = getRazorpayCreds();
  const res = await fetch(`https://api.razorpay.com/v1/payments/${params.paymentId}/transfers`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
    },
    body: JSON.stringify({
      transfers: params.transfers.map(t => ({
        account: t.account,
        amount: t.amountInPaise,
        currency: t.currency ?? 'INR',
        notes: t.notes,
      })),
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to create transfers: ${res.status} ${text}`);
  }
  const json = await res.json();
  return Array.isArray(json.items) ? json.items : [json];
}

export type CreateCustomerParams = {
  name: string;
  email: string;
  contact?: string;
  billingAddress?: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    zipcode: string;
    country: string;
  };
  notes?: Record<string, string>;
};

export type CustomerResult = {
  id: string;
  name: string;
  email: string;
  contact?: string;
};

export async function createCustomer(params: CreateCustomerParams): Promise<CustomerResult> {
  const { key_id, key_secret } = getRazorpayCreds();
  const res = await fetch('https://api.razorpay.com/v1/customers', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
    },
    body: JSON.stringify({
      name: params.name,
      email: params.email,
      contact: params.contact,
      billing_address: params.billingAddress ? {
        line1: params.billingAddress.line1,
        ...(params.billingAddress.line2 && params.billingAddress.line2.trim() ? { line2: params.billingAddress.line2 } : {}),
        city: params.billingAddress.city,
        state: params.billingAddress.state,
        zipcode: params.billingAddress.zipcode,
        country: params.billingAddress.country,
      } : undefined,
      notes: params.notes,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to create Razorpay customer: ${res.status} ${text}`);
  }
  const json = await res.json();
  return {
    id: json.id,
    name: json.name,
    email: json.email,
    contact: json.contact,
  };
}

export async function updateCustomer(
  customerId: string,
  params: Partial<CreateCustomerParams>
): Promise<CustomerResult> {
  const { key_id, key_secret } = getRazorpayCreds();
  const updateData: any = {};
  if (params.name) updateData.name = params.name;
  if (params.email) updateData.email = params.email;
  if (params.contact) updateData.contact = params.contact;
  if (params.billingAddress) {
    updateData.billing_address = {
      line1: params.billingAddress.line1,
      ...(params.billingAddress.line2 && params.billingAddress.line2.trim() ? { line2: params.billingAddress.line2 } : {}),
      city: params.billingAddress.city,
      state: params.billingAddress.state,
      zipcode: params.billingAddress.zipcode,
      country: params.billingAddress.country,
    };
  }
  if (params.notes) updateData.notes = params.notes;

  const res = await fetch(`https://api.razorpay.com/v1/customers/${customerId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
    },
    body: JSON.stringify(updateData),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to update Razorpay customer: ${res.status} ${text}`);
  }
  const json = await res.json();
  return {
    id: json.id,
    name: json.name,
    email: json.email,
    contact: json.contact,
  };
}

/**
 * Razorpay Route API - Create linked account for payouts
 * Used for experts to receive payments
 */
export type CreateLinkedAccountParams = {
  email: string;
  phone: string;
  name: string;
  /**
   * Optional reference used on Razorpay to uniquely identify this account on your side.
   * If not provided we will fall back to email.
   */
  referenceId?: string;
  /**
   * Optional legal business name. If not provided we will fall back to `name`.
   */
  legalBusinessName?: string;
  /**
   * Optional business type for the linked account.
   * Example values from Razorpay docs: "individual", "proprietorship", "partnership", etc.
   */
  bankAccount: {
    name: string; // Account holder name
    ifsc: string; // IFSC code
    accountNumber: string; // Full account number
    accountType?: 'savings' | 'current' | 'nre' | 'nro';
  };
  businessType?: string;
  pan?: string; // PAN number
  gstin?: string; // GSTIN (optional)
  /**
   * Optional high-level business category & subcategory required by Razorpay.
   * If omitted we will fall back to "others".
   */
  category?: string;
  subcategory?: string;
  /**
   * Optional free-text description of the business model.
   */
  businessModel?: string;
  /**
   * Optional addresses object following Razorpay structure.
   * We keep this loose to avoid over-constraining the shape.
   */
  addresses?: Record<string, any>;
};

export type LinkedAccountResult = {
  id: string; // Linked account ID
  status: string;
  kycStatus?: string;
};

export async function createLinkedAccount(params: CreateLinkedAccountParams): Promise<LinkedAccountResult> {
  const { key_id, key_secret } = getRazorpayCreds();

  // Razorpay Route linked accounts are created via the v2 Accounts API
  // Docs: https://razorpay.com/docs/api/payments/route/create-linked-account/

  // Ensure we always send a valid addresses object with required fields like street2,
  // since some Route configurations enforce this strictly.
  const defaultAddresses = {
    registered: {
      street1: 'NA',
      street2: 'NA',
      city: 'NA',
      state: 'NA',
      postal_code: '000000',
      country: 'IN',
    },
  };
  const effectiveAddresses = params.addresses ?? defaultAddresses;

  // Razorpay enforces a max length of 20 characters for the reference/code field
  // and expects a restricted character set. We:
  // - start from referenceId or email
  // - strip non-alphanumerics
  // - ensure it starts with a letter
  // - clamp length to 20 chars
  let referenceBase = params.referenceId || params.email || 'expert';
  // Remove non-alphanumeric characters
  referenceBase = referenceBase.replace(/[^a-zA-Z0-9]/g, '');
  if (!referenceBase) {
    referenceBase = 'expert';
  }
  // Ensure it starts with a letter
  if (!/^[A-Za-z]/.test(referenceBase)) {
    referenceBase = `E${referenceBase}`;
  }
  const safeReferenceId = referenceBase.substring(0, 20);

  const requestBody: any = {
    type: 'route',
    reference_id: safeReferenceId,
    email: params.email,
    phone: params.phone,
    legal_business_name: params.legalBusinessName || params.name,
    business_type: params.businessType || 'individual',
    profile: {
      category: params.category || 'others',
      subcategory: params.subcategory || 'others',
      ...(params.businessModel ? { business_model: params.businessModel } : {}),
      addresses: effectiveAddresses,
    },
    // PAN / GSTIN should be passed inside the legal_info block per Razorpay docs
    ...((params.pan || params.gstin)
      ? {
          legal_info: {
            // For business_type = 'individual', company PAN is not valid.
            // Razorpay expects individual PAN at stakeholder level instead.
            ...(params.pan && params.businessType && params.businessType !== 'individual'
              ? { pan: params.pan.toUpperCase() }
              : {}),
            ...(params.gstin ? { gst: params.gstin.toUpperCase() } : {}),
          },
        }
      : {}),
  };

  const res = await fetch('https://api.razorpay.com/v2/accounts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
    },
    body: JSON.stringify(requestBody),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to create Razorpay linked account: ${res.status} ${text}`);
  }

  const json = await res.json();
  return {
    id: json.id,
    status: json.status || 'created',
    kycStatus: json.kyc_status || 'pending',
  };
}

/**
 * Update existing linked account
 */
export async function updateLinkedAccount(
  accountId: string,
  params: Partial<CreateLinkedAccountParams>
): Promise<LinkedAccountResult> {
  const { key_id, key_secret } = getRazorpayCreds();

  const updateData: any = {};

  if (params.email) updateData.email = params.email;
  if (params.phone) updateData.phone = params.phone;
  if (params.legalBusinessName || params.name) {
    updateData.legal_business_name = params.legalBusinessName || params.name;
  }
  if (params.pan || params.gstin) {
    updateData.legal_info = {
      ...(params.pan && params.businessType && params.businessType !== 'individual'
        ? { pan: params.pan.toUpperCase() }
        : {}),
      ...(params.gstin ? { gst: params.gstin.toUpperCase() } : {}),
    };
  }
  if (params.businessType) updateData.business_type = params.businessType;

  const res = await fetch(`https://api.razorpay.com/v2/accounts/${accountId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
    },
    body: JSON.stringify(updateData),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to update Razorpay linked account: ${res.status} ${text}`);
  }

  const json = await res.json();
  return {
    id: json.id,
    status: json.status || 'updated',
    kycStatus: json.kyc_status || 'pending',
  };
}

/**
 * Fetch linked account details
 */
export async function getLinkedAccount(accountId: string): Promise<any> {
  const { key_id, key_secret } = getRazorpayCreds();

  const res = await fetch(`https://api.razorpay.com/v2/accounts/${accountId}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
    },
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Failed to fetch Razorpay linked account: ${res.status} ${text}`);
  }

  return await res.json();
}

/**
 * Razorpay Route - List products for a linked account
 * Used to locate an existing Route product for pre-existing accounts.
 */
export async function getRouteProducts(accountId: string): Promise<any[]> {
  const { key_id, key_secret } = getRazorpayCreds();

  const res = await fetch(
    `https://api.razorpay.com/v2/accounts/${accountId}/products`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization:
          'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
      },
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Failed to list Razorpay Route products: ${res.status} ${text}`
    );
  }

  const json = await res.json();
  // Some accounts return an array, others a wrapper; normalize to array
  if (Array.isArray(json)) return json;
  if (Array.isArray(json.items)) return json.items;
  return [];
}

/**
 * Razorpay Route - Create Route product for a linked account
 * This is required before configuring settlements/bank details.
 */
export type CreateRouteProductResult = {
  id: string;
  status: string;
};

export async function createRouteProduct(
  accountId: string
): Promise<CreateRouteProductResult> {
  const { key_id, key_secret } = getRazorpayCreds();

  const res = await fetch(
    `https://api.razorpay.com/v2/accounts/${accountId}/products`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization:
          'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
      },
      body: JSON.stringify({
        product_name: 'route',
        // Per docs, we must explicitly accept T&C when requesting product configuration
        tnc_accepted: true,
      }),
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Failed to create Razorpay Route product: ${res.status} ${text}`
    );
  }

  const json = await res.json();
  return {
    id: json.id,
    status: json.status || 'created',
  };
}

/**
 * Razorpay Route - Configure bank/settlement details for a Route product
 * Once configured and verified by Razorpay, payouts can be made to the expert.
 */
export async function configureRouteBankDetails(params: {
  accountId: string;
  productId: string;
  accountNumber: string;
  ifsc: string;
  beneficiaryName: string;
}): Promise<void> {
  const { key_id, key_secret } = getRazorpayCreds();

  const res = await fetch(
    `https://api.razorpay.com/v2/accounts/${params.accountId}/products/${params.productId}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization:
          'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
      },
      body: JSON.stringify({
        // Per latest Route docs, settlements fields are at the top level under settlements
        // and we should also accept T&C here if needed.
        settlements: {
          account_number: params.accountNumber,
          ifsc_code: params.ifsc.toUpperCase(),
          beneficiary_name: params.beneficiaryName,
        },
        tnc_accepted: true,
      }),
    }
  );

  if (!res.ok) {
    const text = await res.text();
    let errorMessage = `Failed to configure Razorpay Route bank details: ${res.status} ${text}`;
    
    // Try to parse and extract useful error details
    try {
      const errorJson = JSON.parse(text);
      if (errorJson.error) {
        errorMessage += ` | Error: ${JSON.stringify(errorJson.error)}`;
      }
      if (errorJson.description) {
        errorMessage += ` | Description: ${errorJson.description}`;
      }
    } catch {
      // If parsing fails, use the raw text
    }
    
    const error = new Error(errorMessage);
    (error as any).response = text;
    throw error;
  }
}

/**
 * Razorpay Route - Create a Stakeholder for a linked account
 * Required for KYC verification before Route product can be fully activated.
 * Note: Route products can only have ONE stakeholder.
 */
export type CreateStakeholderParams = {
  accountId: string;
  name: string;
  email: string;
  phone?: string;
  pan?: string; // PAN for individual stakeholders (4th digit should be 'P')
  addresses?: {
    residential?: {
      street: string;
      city: string;
      state: string;
      postal_code: string;
      country: string;
    };
  };
};

export type StakeholderResult = {
  id: string; // stakeholder_id, e.g. sth_GLGgm8fFCKc92m
  entity: string;
  name?: string;
  email?: string;
};

export async function createStakeholder(
  params: CreateStakeholderParams
): Promise<StakeholderResult> {
  const { key_id, key_secret } = getRazorpayCreds();

  const requestBody: any = {
    email: params.email,
  };

  // Add optional fields
  if (params.name) {
    requestBody.name = params.name;
  }

  if (params.phone) {
    requestBody.phone = {
      primary: params.phone.replace(/\D/g, '').slice(-10), // Get last 10 digits
    };
  }

  // PAN for KYC - must be individual PAN (4th char = 'P')
  if (params.pan) {
    requestBody.kyc = {
      pan: params.pan.toUpperCase(),
    };
  }

  // Residential address
  if (params.addresses?.residential) {
    requestBody.addresses = {
      residential: {
        street: params.addresses.residential.street || 'NA',
        city: params.addresses.residential.city || 'NA',
        state: params.addresses.residential.state || 'NA',
        postal_code: params.addresses.residential.postal_code || '000000',
        country: params.addresses.residential.country || 'IN',
      },
    };
  }

  // Set relationship - typically executive for individual experts
  requestBody.relationship = {
    executive: true,
  };

  const res = await fetch(
    `https://api.razorpay.com/v2/accounts/${params.accountId}/stakeholders`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization:
          'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Failed to create Razorpay stakeholder: ${res.status} ${text}`
    );
  }

  const json = await res.json();
  return {
    id: json.id,
    entity: json.entity || 'stakeholder',
    name: json.name,
    email: json.email,
  };
}

/**
 * Razorpay Route - Update an existing Stakeholder
 */
export async function updateStakeholder(
  accountId: string,
  stakeholderId: string,
  params: Partial<Omit<CreateStakeholderParams, 'accountId'>>
): Promise<StakeholderResult> {
  const { key_id, key_secret } = getRazorpayCreds();

  const updateBody: any = {};

  if (params.name) updateBody.name = params.name;
  if (params.email) updateBody.email = params.email;

  if (params.phone) {
    updateBody.phone = {
      primary: params.phone.replace(/\D/g, '').slice(-10),
    };
  }

  if (params.pan) {
    updateBody.kyc = {
      pan: params.pan.toUpperCase(),
    };
  }

  if (params.addresses?.residential) {
    updateBody.addresses = {
      residential: {
        street: params.addresses.residential.street || 'NA',
        city: params.addresses.residential.city || 'NA',
        state: params.addresses.residential.state || 'NA',
        postal_code: params.addresses.residential.postal_code || '000000',
        country: params.addresses.residential.country || 'IN',
      },
    };
  }

  const res = await fetch(
    `https://api.razorpay.com/v2/accounts/${accountId}/stakeholders/${stakeholderId}`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization:
          'Basic ' + Buffer.from(`${key_id}:${key_secret}`).toString('base64'),
      },
      body: JSON.stringify(updateBody),
    }
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      `Failed to update Razorpay stakeholder: ${res.status} ${text}`
    );
  }

  const json = await res.json();
  return {
    id: json.id,
    entity: json.entity || 'stakeholder',
    name: json.name,
    email: json.email,
  };
}
