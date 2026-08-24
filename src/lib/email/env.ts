import 'server-only';

export interface EmailEnv {
  fromSecurity: string;
  fromProduct: string;
  fromMarketing: string;
  legal: { name: string; cnpj: string; address: string };
  baseUrl: string;
}

const PLACEHOLDER_PATTERNS = ['__CNPJ_PENDENTE__', '__ENDERECO_PENDENTE__', '__ENDEREÇO_PENDENTE__'];

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} missing in environment`);
  return v;
}

export function getEmailEnv(): EmailEnv {
  return {
    fromSecurity: required('APEX_FROM_SECURITY'),
    fromProduct: required('APEX_FROM_PRODUCT'),
    fromMarketing: required('APEX_FROM_MARKETING'),
    legal: {
      name: required('APEX_LEGAL_NAME'),
      cnpj: required('APEX_LEGAL_CNPJ'),
      address: required('APEX_LEGAL_ADDRESS'),
    },
    baseUrl: required('APEX_BASE_URL'),
  };
}

export function isLegalConfigPending(): boolean {
  const cnpj = process.env.APEX_LEGAL_CNPJ ?? '';
  const addr = process.env.APEX_LEGAL_ADDRESS ?? '';
  return PLACEHOLDER_PATTERNS.some((p) => cnpj.includes(p) || addr.includes(p));
}
