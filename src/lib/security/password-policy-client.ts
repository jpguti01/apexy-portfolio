export type PasswordCheckResponse = {
  ok: boolean;
  code?: "password_too_short" | "password_too_simple" | "password_compromised";
};

export async function checkPasswordBeforeSubmit(password: string): Promise<PasswordCheckResponse> {
  const response = await fetch("/api/auth/password-check", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  const body = (await response.json().catch(() => ({}))) as PasswordCheckResponse;
  if (response.ok) return { ok: true };
  return { ok: false, code: body.code };
}
