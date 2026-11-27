import { describe, expect, it } from "vitest";
import { PASSWORD_REGEX, errMsg, formatMoney, humanize, newIdempotencyKey } from "./format";

describe("formatMoney", () => {
  it("shows minor units with the currency's decimals", () => {
    expect(formatMoney(123456, { symbol: "₹", decimals: 2 })).toBe("₹1,234.56");
    expect(formatMoney(500, { symbol: "¥", decimals: 0 })).toBe("¥500.00".replace(".00", ""));
  });
  it("never shows NaN for missing values", () => {
    expect(formatMoney(undefined, { symbol: "$", decimals: 2 })).toBe("$0.00");
    expect(formatMoney(null, undefined)).toBe("0.00");
  });
});

describe("PASSWORD_REGEX (same rule as the server)", () => {
  it.each(["Passw0rd!x", "Abcdef1!", "Zz9#zzzzzzzz"])("accepts %s", (p) => expect(PASSWORD_REGEX.test(p)).toBe(true));
  it.each(["Sh0rt!a", "alllowercase1!", "ALLUPPERCASE1!", "NoNumbers!!", "NoSymbol123", "", "Aa1!".repeat(20)])(
    "rejects %s", (p) => expect(PASSWORD_REGEX.test(p)).toBe(false));
});

describe("newIdempotencyKey", () => {
  it("is unique and uses only safe characters", () => {
    const keys = new Set(Array.from({ length: 200 }, newIdempotencyKey));
    expect(keys.size).toBe(200);
    for (const k of keys) expect(k).toMatch(/^[A-Za-z0-9_-]+$/);
  });
});

describe("errMsg / humanize", () => {
  it("prefers the first validation detail, then the message, then the fallback", () => {
    expect(errMsg({ response: { data: { details: [{ message: "Bad amount" }], message: "Invalid" } } })).toBe("Bad amount");
    expect(errMsg({ response: { data: { message: "Nope" } } })).toBe("Nope");
    expect(errMsg({}, "fallback")).toBe("fallback");
  });
  it("makes status words readable", () => {
    expect(humanize("in_progress")).toBe("In Progress");
    expect(humanize(undefined)).toBe("—");
  });
});
