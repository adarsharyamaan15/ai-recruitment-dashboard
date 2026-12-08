import { describe, expect, it } from "vitest";
import { normalizeEmail, validateEmail } from "@/lib/email-validation";
import { MIN_PASSWORD_LENGTH, validatePassword } from "@/lib/password-validation";
import { containsPhoneNumber } from "@/lib/phone-number-validator";
import { sanitizeJobHtml } from "@/lib/jobs/sanitizeHtml";

describe("email validation", () => {
  it("normalises case and whitespace", () => {
    expect(normalizeEmail("  Jane.Doe@Example.COM ")).toBe("jane.doe@example.com");
    expect(normalizeEmail(undefined as unknown as string)).toBe("");
  });

  it("rejects malformed addresses and suggests fixes for common typos", () => {
    expect(validateEmail("not-an-email").isValid).toBe(false);
    expect(validateEmail("").isValid).toBe(false);
    const typo = validateEmail("someone@gmial.com");
    expect(typo.isValid).toBe(true);
    expect(typo.suggestions[0]).toContain("gmail.com");
  });
});

describe("validatePassword", () => {
  it("enforces minimum length, a letter and a digit", () => {
    expect(validatePassword("short1").isValid).toBe(false);
    expect(validatePassword("onlyletters").errors).toContain("At least one number");
    expect(validatePassword("12345678").errors).toContain("At least one letter");
    expect(validatePassword("a".repeat(MIN_PASSWORD_LENGTH - 1) + "1").isValid).toBe(true);
  });

  it("grades strength", () => {
    expect(validatePassword("abc").strength).toBe("weak");
    expect(validatePassword("password12").strength).toBe("medium");
    expect(validatePassword("Correct-Horse-42").strength).toBe("strong");
  });
});

describe("containsPhoneNumber", () => {
  it("detects phone numbers shared in chat messages", () => {
    expect(containsPhoneNumber("call me on 9876543210")).toBe(true);
    expect(containsPhoneNumber("+1 (415) 555-0134 works")).toBe(true);
    expect(containsPhoneNumber("the sprint is 2 weeks long")).toBe(false);
  });
});

describe("sanitizeJobHtml", () => {
  it("strips scripts, iframes, inline handlers and javascript: URLs", () => {
    const dirty =
      '<p onclick="steal()">Hi</p><script>alert(1)</script><iframe src="x"></iframe><a href="javascript:alert(1)">x</a>';
    const clean = sanitizeJobHtml(dirty);
    expect(clean).not.toMatch(/<script|<iframe|onclick|javascript:/i);
    expect(clean).toContain("<p>Hi</p>");
  });
});
