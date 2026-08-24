import { forwardRef, type SVGProps } from "react";

interface ApexClinicoIconProps extends Omit<SVGProps<SVGSVGElement>, "ref"> {
  size?: number | string;
}

/**
 * Ícone do módulo Apex Clínico: dois picos concêntricos.
 * Drop-in compatível com a interface LucideIcon — pode ser usado diretamente
 * em nav-config.ts, command-palette, sidebar, etc.
 *
 * Acessibilidade: segue o padrão da própria lucide-react — quando o consumidor
 * NÃO passa `aria-label` ou `aria-labelledby`, o ícone é tratado como decorativo
 * (`aria-hidden="true"`) pra evitar leitura duplicada quando aparece ao lado de
 * texto visível. Pra usar standalone, passe `aria-label="..."` explicitamente.
 */
export const ApexClinicoIcon = forwardRef<SVGSVGElement, ApexClinicoIconProps>(
  function ApexClinicoIcon({ size = 24, strokeWidth = 1.8, ...props }, ref) {
    const hasAriaLabel = "aria-label" in props || "aria-labelledby" in props;
    return (
      <svg
        ref={ref}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden={hasAriaLabel ? undefined : true}
        {...props}
      >
        <path d="M12 3 L21 19 L3 19 Z" />
        <path d="M12 9 L17 19 L7 19 Z" fill="currentColor" fillOpacity={0.18} />
      </svg>
    );
  }
);
