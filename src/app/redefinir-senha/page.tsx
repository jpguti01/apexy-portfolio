'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { ApexySymbol } from '@/components/brand/apexy-logo';
import { PasswordStrengthMeter } from '@/components/auth/password-strength-meter';
import { checkPasswordBeforeSubmit } from '@/lib/security/password-policy-client';
import { PASSWORD_MIN_LENGTH } from '@/lib/security/password-strength';

export default function RedefinirSenhaPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const passwordPolicy = await checkPasswordBeforeSubmit(password);
    if (!passwordPolicy.ok) {
      const messages = {
        password_too_short: 'Sua senha precisa ter pelo menos 12 caracteres.',
        password_too_simple: 'Use maiuscula, minuscula, numero, simbolo e evite sequencias obvias.',
        password_compromised: 'Essa senha apareceu em vazamentos conhecidos. Escolha uma senha exclusiva.',
      } as const;
      setError(passwordPolicy.code ? messages[passwordPolicy.code] : 'Não foi possível validar a senha. Tente novamente.');
      setLoading(false);
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas não conferem.');
      setLoading(false);
      return;
    }

    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    setSuccess(true);
    setLoading(false);
    setTimeout(() => router.push('/'), 1500);
  }

  const inputCls =
    'w-full bg-app-bg2 border px-4 py-3.5 text-sm text-text-primary placeholder:text-text-muted outline-none transition-all duration-200 rounded-[var(--radius-input)]';
  const inputStyle = { borderColor: 'rgba(255,255,255,0.08)' };

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6 py-12"
      style={{ background: 'var(--color-bg)' }}
    >
      <div className="flex flex-col items-center mb-10">
        <ApexySymbol size={64} />
        <p
          className="text-text-muted mt-4 font-syne font-medium uppercase"
          style={{ fontSize: '9px', letterSpacing: '0.3em' }}
        >
          Performance & Saúde
        </p>
      </div>

      <div className="w-full max-w-sm">
        <h2
          className="font-syne font-bold text-text-primary mb-1"
          style={{ fontSize: '1.25rem', lineHeight: 1.2 }}
        >
          Defina sua nova senha
        </h2>
        <p className="text-sm text-text-muted mb-7">
          Use 12 ou mais caracteres, com maiuscula, minuscula, numero e simbolo.
        </p>

        {success ? (
          <div
            className="px-5 py-5 text-sm text-center"
            style={{
              background: 'rgba(212,245,106,0.08)',
              border: '1px solid rgba(212,245,106,0.25)',
              borderRadius: 'var(--radius-card)',
              color: '#d4f56a',
            }}
          >
            Senha redefinida. Redirecionando…
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Nova senha"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={PASSWORD_MIN_LENGTH}
                autoComplete="new-password"
                aria-describedby="reset-password-strength"
                className={`${inputCls} pr-11`}
                style={inputStyle}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <PasswordStrengthMeter
              id="reset-password-strength"
              password={password}
              confirmPassword={confirmPassword}
            />
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="Confirmar nova senha"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={PASSWORD_MIN_LENGTH}
                autoComplete="new-password"
                className={`${inputCls} pr-11`}
                style={inputStyle}
              />
            </div>

            {error && (
              <p
                className="text-xs font-medium"
                style={{ color: 'var(--color-danger)' }}
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full text-app-bg font-syne font-semibold py-4 text-sm transition-all duration-200 active:scale-[0.97] disabled:opacity-50"
              style={{
                background: '#d4f56a',
                borderRadius: 'var(--radius-input)',
              }}
            >
              {loading ? 'Salvando…' : 'Redefinir senha'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
