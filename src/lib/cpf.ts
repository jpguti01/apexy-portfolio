/** Remove tudo que não for dígito. */
export function unmaskCpf(value: string): string {
  return value.replace(/\D/g, "");
}

/** Aplica máscara progressiva 000.000.000-00. */
export function maskCpf(value: string): string {
  const digits = unmaskCpf(value).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

/** Valida CPF pelos dígitos verificadores. Aceita formatado ou não. */
export function isValidCpf(value: string): boolean {
  const cpf = unmaskCpf(value);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  for (let t = 9; t < 11; t++) {
    let sum = 0;
    for (let i = 0; i < t; i++) sum += parseInt(cpf[i], 10) * (t + 1 - i);
    let dv = (sum * 10) % 11;
    if (dv === 10) dv = 0;
    if (dv !== parseInt(cpf[t], 10)) return false;
  }
  return true;
}
