import { prisma } from '@/lib/prisma';

export interface BillingValidationResult {
  isValid: boolean;
  missingFields: string[];
  message: string;
}

/**
 * Validates if a provider has completed their billing and banking details
 * Required fields:
 * - Billing Address: street, city, state, zipCode, country
 * - Bank Info: bankName, accountNumberLast4, routingNumberLast4, accountType, currency
 */
export async function validateProviderBillingDetails(userId: string): Promise<BillingValidationResult> {
  try {
    const billingInfo = await prisma.billingInfo.findUnique({
      where: { userId },
    });

    if (!billingInfo) {
      return {
        isValid: false,
        missingFields: ['billing_address', 'bank_info'],
        message: 'Please complete your billing address and bank information in Settings before accepting projects.',
      };
    }

    const missingFields: string[] = [];
    const billingAddress = billingInfo.billingAddress as Record<string, any> | null;
    const bankInfo = billingInfo.bankInfo as Record<string, any> | null;

    // Check billing address
    if (!billingAddress) {
      missingFields.push('billing_address');
    } else {
      if (!billingAddress.street || billingAddress.street.trim() === '') {
        missingFields.push('billing_address.street');
      }
      if (!billingAddress.city || billingAddress.city.trim() === '') {
        missingFields.push('billing_address.city');
      }
      if (!billingAddress.state || billingAddress.state.trim() === '') {
        missingFields.push('billing_address.state');
      }
      if (!billingAddress.zipCode || billingAddress.zipCode.trim() === '') {
        missingFields.push('billing_address.zipCode');
      }
      if (!billingAddress.country || billingAddress.country.trim() === '') {
        missingFields.push('billing_address.country');
      }
    }

    // Check bank info
    if (!bankInfo) {
      missingFields.push('bank_info');
    } else {
      if (!bankInfo.bankName || bankInfo.bankName.trim() === '') {
        missingFields.push('bank_info.bankName');
      }
      if (!bankInfo.accountNumberLast4 || bankInfo.accountNumberLast4.trim() === '') {
        missingFields.push('bank_info.accountNumber');
      }
      if (!bankInfo.routingNumberLast4 || bankInfo.routingNumberLast4.trim() === '') {
        missingFields.push('bank_info.routingNumber');
      }
      if (!bankInfo.accountType || bankInfo.accountType.trim() === '') {
        missingFields.push('bank_info.accountType');
      }
      if (!bankInfo.currency || bankInfo.currency.trim() === '') {
        missingFields.push('bank_info.currency');
      }
    }

    if (missingFields.length > 0) {
      const hasBillingIssues = missingFields.some(f => f.startsWith('billing_address'));
      const hasBankIssues = missingFields.some(f => f.startsWith('bank_info'));

      let message = 'Please complete your ';
      if (hasBillingIssues && hasBankIssues) {
        message += 'billing address and bank information';
      } else if (hasBillingIssues) {
        message += 'billing address';
      } else {
        message += 'bank information';
      }
      message += ' in Settings before accepting projects. This is required to process payments.';

      return {
        isValid: false,
        missingFields,
        message,
      };
    }

    return {
      isValid: true,
      missingFields: [],
      message: 'Billing and banking details are complete.',
    };
  } catch (error) {
    console.error('Error validating billing details:', error);
    return {
      isValid: false,
      missingFields: ['validation_error'],
      message: 'Unable to validate billing details. Please try again.',
    };
  }
}

