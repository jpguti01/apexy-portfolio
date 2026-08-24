#!/usr/bin/env bash
# Scan rápido por chaves vazadas no código versionado.
# Uso:
#   bash scripts/check-secrets.sh           # scan dos arquivos staged + working tree
#   bash scripts/check-secrets.sh --all     # scan de todo o histórico do git
#
# Exit code: 0 limpo, 1 encontrou possível segredo.

set -uo pipefail

# Padrões conhecidos. Adicione novos provedores aqui conforme integrar.
PATTERNS=(
  'sk-ant-api[0-9a-zA-Z_-]+'                           # Anthropic
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]{20,}'  # JWT (Supabase, etc.)
  '\$aact_[a-zA-Z0-9_-]+'                              # Asaas
  'whsec_[A-Za-z0-9_-]{20,}'                           # Webhooks (Svix, Stripe, Asaas)
  'AIza[0-9A-Za-z_-]{35}'                              # Google API
  'sk_live_[0-9a-zA-Z]+'                               # Stripe live
  'AKIA[0-9A-Z]{16}'                                   # AWS access key
)

# Arquivos que ESPERAMOS conter padrões (templates, docs, fixtures de teste).
ALLOWLIST=(
  '\.env\.example$'
  'scripts/check-secrets\.sh$'
  '\.gitignore$'
  '\.test\.(ts|tsx|js|jsx)$'
  '\.spec\.(ts|tsx|js|jsx)$'
  '__tests__/'
  '__fixtures__/'
)

is_allowlisted() {
  local file="$1"
  for pat in "${ALLOWLIST[@]}"; do
    [[ "$file" =~ $pat ]] && return 0
  done
  return 1
}

scope_args=()
if [[ "${1:-}" == "--all" ]]; then
  echo "→ Escaneando todo o histórico do git…"
  scope="HISTORY"
else
  echo "→ Escaneando working tree (excluindo gitignored)…"
  scope="TREE"
fi

found=0

for pattern in "${PATTERNS[@]}"; do
  if [[ "$scope" == "HISTORY" ]]; then
    # git grep --all-match em todos os commits
    matches=$(git log --all -p 2>/dev/null | grep -nE "$pattern" || true)
  else
    # Arquivos versionados ou staged, respeitando gitignore
    matches=$(git ls-files -co --exclude-standard 2>/dev/null \
      | while read -r f; do
          [[ -f "$f" ]] || continue
          is_allowlisted "$f" && continue
          grep -nHE "$pattern" "$f" 2>/dev/null || true
        done)
  fi

  if [[ -n "$matches" ]]; then
    echo
    echo "✗ Padrão encontrado: $pattern"
    echo "$matches" | head -20
    found=1
  fi
done

if [[ "$found" -eq 0 ]]; then
  echo "✓ Nenhum segredo conhecido encontrado."
  exit 0
else
  echo
  echo "✗ Possíveis segredos vazados. Verifique cada match acima."
  echo "  Falsos positivos? Adicione ao ALLOWLIST em scripts/check-secrets.sh."
  exit 1
fi
