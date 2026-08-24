"use client";
import { Star } from "lucide-react";

interface DisplayProps {
  value: number;
  size?: number;
  className?: string;
}

interface InputProps {
  value: number;
  onChange: (v: number) => void;
  size?: number;
  className?: string;
}

/** Display read-only de estrelas (preenchidas/vazias). */
export function StarRatingDisplay({ value, size = 14, className = "" }: DisplayProps) {
  return (
    <span className={`inline-flex gap-0.5 ${className}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          className={n <= value ? "fill-yellow-400 text-yellow-400" : "text-white/20"}
        />
      ))}
    </span>
  );
}

/** Input clicável de estrelas. */
export function StarRatingInput({ value, onChange, size = 28, className = "" }: InputProps) {
  return (
    <div className={`inline-flex gap-1 ${className}`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-label={`${n} estrela${n > 1 ? "s" : ""}`}
          className="hover:scale-110 transition-transform"
        >
          <Star
            size={size}
            className={n <= value ? "fill-yellow-400 text-yellow-400" : "text-white/30 hover:text-yellow-300"}
          />
        </button>
      ))}
    </div>
  );
}
