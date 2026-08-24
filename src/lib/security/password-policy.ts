import "server-only";

import { createHash } from "node:crypto";
import {
  PASSWORD_MIN_LENGTH,
  getLocalPasswordPolicyFailure,
} from "./password-strength";

export { PASSWORD_MIN_LENGTH };

export type PasswordPolicyCode =
  | "password_too_short"
  | "password_too_simple"
  | "password_compromised";

export type PasswordPolicyResult = {
  ok: boolean;
  code?: PasswordPolicyCode;
  breachCount?: number;
  breachCheckUnavailable?: boolean;
};

function localPasswordPolicy(password: string): PasswordPolicyResult {
  const failure = getLocalPasswordPolicyFailure(password);
  return failure ? { ok: false, code: failure } : { ok: true };
}

export async function checkPasswordPolicy(password: string): Promise<PasswordPolicyResult> {
  const local = localPasswordPolicy(password);
  if (!local.ok) return local;

  const hash = createHash("sha1").update(password, "utf8").digest("hex").toUpperCase();
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);

  try {
    const response = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: {
        "Add-Padding": "true",
        "User-Agent": "Apexy-Password-Security",
      },
      signal: AbortSignal.timeout(4000),
      next: { revalidate: 60 * 60 * 24 },
    });
    if (!response.ok) throw new Error(`Pwned Passwords returned ${response.status}`);

    const match = (await response.text())
      .split(/\r?\n/)
      .map((line) => line.split(":"))
      .find(([candidate]) => candidate === suffix);
    const breachCount = match ? Number(match[1] || 0) : 0;

    return breachCount > 0
      ? { ok: false, code: "password_compromised", breachCount }
      : { ok: true };
  } catch (error) {
    // Local strength remains enforced if the external range service is down.
    console.warn("[password-policy] breach check unavailable", error);
    return { ok: true, breachCheckUnavailable: true };
  }
}
