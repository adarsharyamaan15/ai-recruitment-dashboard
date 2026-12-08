export const MIN_PASSWORD_LENGTH = 8;

export type PasswordStrength = "weak" | "medium" | "strong";

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  strength: PasswordStrength;
}

/**
 * Client-side password policy, kept in sync with the server-side checks in
 * the sign-up and reset-password routes (minimum length plus a letter and a digit).
 */
export function validatePassword(password: string): PasswordValidationResult {
  const errors: string[] = [];
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.push(`At least ${MIN_PASSWORD_LENGTH} characters`);
  }
  if (!/[A-Za-z]/.test(password)) errors.push("At least one letter");
  if (!/[0-9]/.test(password)) errors.push("At least one number");

  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  let strength: PasswordStrength = "weak";
  if (errors.length === 0) {
    strength = password.length >= 12 && classes >= 3 ? "strong" : "medium";
  }

  return { isValid: errors.length === 0, errors, strength };
}

export function getPasswordStrengthColor(strength: string) {
  switch (strength) {
    case "weak":
      return "text-red-500";
    case "medium":
      return "text-yellow-500";
    case "strong":
      return "text-green-500";
    default:
      return "text-gray-500";
  }
}

export function getPasswordStrengthText(strength: string) {
  switch (strength) {
    case "weak":
      return "Weak";
    case "medium":
      return "Medium";
    case "strong":
      return "Strong";
    default:
      return "Unknown";
  }
} 