'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';

function roundedCoordinate(value: number) {
  return Number(value.toFixed(3));
}

export function ReadinessHero() {
  return (
    <div className="flex w-full flex-col items-center justify-center">
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
        className="relative aspect-square w-full max-w-[320px]"
      >
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 50% 55%, rgba(212,245,106,0.28) 0%, rgba(156,200,74,0.14) 38%, rgba(156,200,74,0) 70%)',
            filter: 'blur(8px)',
          }}
          animate={{ opacity: [0.7, 1, 0.7], scale: [0.98, 1.03, 0.98] }}
          transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
        />

        <svg viewBox="0 0 320 320" className="absolute inset-0 h-full w-full" aria-hidden>
          <defs>
            <linearGradient id="readinessRingGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#d4f56a" stopOpacity="0.86" />
              <stop offset="100%" stopColor="#9cc84a" stopOpacity="0.46" />
            </linearGradient>
          </defs>

          <motion.circle
            cx="160"
            cy="160"
            r="148"
            fill="none"
            stroke="url(#readinessRingGrad)"
            strokeWidth="1"
            strokeDasharray="2 6"
            initial={{ rotate: 0 }}
            animate={{ rotate: 360 }}
            transition={{ duration: 90, repeat: Infinity, ease: 'linear' }}
            style={{ transformOrigin: '160px 160px' }}
            opacity="0.6"
          />
          <circle cx="160" cy="160" r="118" fill="none" stroke="url(#readinessRingGrad)" strokeWidth="1.2" opacity="0.5" />
          <motion.circle
            cx="160"
            cy="160"
            r="96"
            fill="none"
            stroke="#d4f56a"
            strokeWidth="1.5"
            animate={{ opacity: [0.42, 0.78, 0.42], scale: [1, 1.03, 1] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
            style={{ transformOrigin: '160px 160px' }}
          />

          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180;
            const x1 = roundedCoordinate(160 + Math.cos(angle) * 148);
            const y1 = roundedCoordinate(160 + Math.sin(angle) * 148);
            const x2 = roundedCoordinate(160 + Math.cos(angle) * 140);
            const y2 = roundedCoordinate(160 + Math.sin(angle) * 140);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="rgba(148, 197, 214, 0.35)"
                strokeWidth="1"
              />
            );
          })}

          {[
            { x: 92, y: 88, r: 2.5, delay: 0 },
            { x: 228, y: 96, r: 2, delay: 0.8 },
            { x: 70, y: 168, r: 1.6, delay: 1.4 },
            { x: 252, y: 172, r: 2.2, delay: 2.1 },
            { x: 108, y: 252, r: 1.8, delay: 0.4 },
            { x: 212, y: 248, r: 2, delay: 1.6 },
            { x: 160, y: 62, r: 1.4, delay: 2.4 },
          ].map((p, i) => (
            <motion.g
              key={i}
              initial={{ opacity: 0.25 }}
              animate={{
                opacity: [0.25, 0.9, 0.25],
                y: [0, -10, 0],
              }}
              transition={{
                duration: 3.2,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: p.delay,
              }}
            >
              <circle cx={p.x} cy={p.y} r={p.r} fill="#d4f56a" />
            </motion.g>
          ))}
        </svg>

        <motion.div
          className="absolute inset-[15%] overflow-hidden rounded-full shadow-[0_22px_70px_rgba(212,245,106,0.22)] ring-1 ring-brand-primary/30"
          animate={{ y: [0, -4, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Image
            src="/onboarding/anatomy-front-transparent.png"
            alt=""
            fill
            priority
            unoptimized
            sizes="224px"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_44%,transparent_58%,rgba(212,245,106,0.13)_100%)]" />
        </motion.div>

        <div className="absolute inset-[15%] rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08),inset_0_-18px_42px_rgba(0,0,0,0.10)]" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.35 }}
        className="mt-6 flex items-center gap-2 rounded-full border border-border-subtle bg-app-bg2 px-4 py-2"
      >
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-accent" />
        <p className="text-xs font-medium tracking-wide text-text-muted">
          Seu melhor começa agora
        </p>
      </motion.div>
    </div>
  );
}
