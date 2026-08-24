'use client';

import { useState } from 'react';
import Image from 'next/image';
import { AlertTriangle } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import type { Region } from './body-focus-selector';

type AnatomyView = 'front' | 'back';

type Props = {
  view: AnatomyView;
  selected: Region[];
  warningRegions?: ReadonlySet<Region>;
  onToggle: (region: Region) => void;
  labelFor: (region: Region) => string;
};

type AnatomyPath = {
  id: string;
  region: Exclude<Region, 'corpo_todo'>;
  d: string;
  marker: [number, number];
};

// The back PNG silhouette is 14.5px left of the canvas center; align overlays to it.
const BACK_OVERLAY_OFFSET_X = -14.5;

const FRONT_PATHS: AnatomyPath[] = [
  {
    id: 'ombros-front-left',
    region: 'ombros',
    d: 'M511 190 C486 190 459 205 446 232 C436 254 439 280 456 300 C480 289 498 263 510 228 C515 213 518 199 511 190 Z',
    marker: [471, 247],
  },
  {
    id: 'ombros-front-right',
    region: 'ombros',
    d: 'M673 190 C698 190 725 205 738 232 C748 254 745 280 728 300 C704 289 686 263 674 228 C669 213 666 199 673 190 Z',
    marker: [713, 247],
  },
  {
    id: 'peito-front-left',
    region: 'peito',
    d: 'M510 212 C536 193 570 198 590 219 C591 238 588 262 578 277 C552 288 524 281 508 262 C498 247 499 226 510 212 Z',
    marker: [539, 247],
  },
  {
    id: 'peito-front-right',
    region: 'peito',
    d: 'M674 212 C648 193 614 198 594 219 C593 238 596 262 606 277 C632 288 660 281 676 262 C686 247 685 226 674 212 Z',
    marker: [645, 247],
  },
  {
    id: 'biceps-front-left',
    region: 'biceps',
    d: 'M474 252 C489 246 503 255 506 272 C502 294 488 318 470 333 C464 314 466 292 473 274 C476 263 475 256 474 252 Z',
    marker: [486, 292],
  },
  {
    id: 'biceps-front-right',
    region: 'biceps',
    d: 'M710 252 C695 246 681 255 678 272 C682 294 696 318 714 333 C720 314 718 292 711 274 C708 263 709 256 710 252 Z',
    marker: [698, 292],
  },
  {
    id: 'antebraco-front-left',
    region: 'antebraco',
    d: 'M461 325 C478 334 486 359 481 389 C475 417 463 435 448 440 C438 421 438 390 445 361 C449 343 454 331 461 325 Z',
    marker: [462, 383],
  },
  {
    id: 'antebraco-front-right',
    region: 'antebraco',
    d: 'M723 325 C706 334 698 359 703 389 C709 417 721 435 736 440 C746 421 746 390 739 361 C735 343 730 331 723 325 Z',
    marker: [722, 383],
  },
  {
    id: 'core-front-left',
    region: 'core',
    d: 'M520 296 C536 315 546 354 550 405 C540 427 525 444 508 454 C501 419 501 371 509 331 C512 316 516 305 520 296 Z',
    marker: [525, 381],
  },
  {
    id: 'core-front-right',
    region: 'core',
    d: 'M664 296 C648 315 638 354 634 405 C644 427 659 444 676 454 C683 419 683 371 675 331 C672 316 668 305 664 296 Z',
    marker: [659, 381],
  },
  {
    id: 'abdomen-front-upper',
    region: 'abdomen',
    d: 'M558 291 C571 286 613 286 626 291 C635 326 635 390 621 432 C610 446 574 446 563 432 C549 390 549 326 558 291 Z',
    marker: [592, 354],
  },
  {
    id: 'abdomen-front-lower',
    region: 'abdomen',
    d: 'M563 430 C575 445 609 445 621 430 C617 447 608 463 592 478 C576 463 567 447 563 430 Z',
    marker: [592, 446],
  },
  {
    id: 'pernas-front-left-thigh',
    region: 'pernas',
    d: 'M501 452 C527 445 564 449 586 463 C589 511 581 577 563 626 C550 637 529 631 516 604 C505 577 497 507 501 452 Z',
    marker: [545, 539],
  },
  {
    id: 'pernas-front-right-thigh',
    region: 'pernas',
    d: 'M683 452 C657 445 620 449 598 463 C595 511 603 577 621 626 C634 637 655 631 668 604 C679 577 687 507 683 452 Z',
    marker: [639, 539],
  },
];

const BACK_PATHS: AnatomyPath[] = [
  {
    id: 'ombros-back-left',
    region: 'ombros',
    d: 'M503 196 C478 197 458 211 449 232 C445 247 451 263 462 276 C482 269 500 244 512 216 C513 207 510 200 503 196 Z',
    marker: [470, 238],
  },
  {
    id: 'ombros-back-right',
    region: 'ombros',
    d: 'M681 196 C706 197 726 211 735 232 C739 247 733 263 722 276 C702 269 684 244 672 216 C671 207 674 200 681 196 Z',
    marker: [714, 238],
  },
  {
    id: 'trapezio-back',
    region: 'trapezio',
    d: 'M554 145 C563 165 575 178 592 184 C609 178 621 165 630 145 C635 170 648 191 674 206 C647 216 617 211 592 199 C567 211 537 216 510 206 C536 191 549 170 554 145 Z',
    marker: [592, 190],
  },
  {
    id: 'costas-back-complete',
    region: 'costas',
    d: 'M522 217 C546 203 571 211 592 232 C613 211 638 203 662 217 C671 267 663 335 641 380 C627 401 607 407 592 394 C577 407 557 401 543 380 C521 335 513 267 522 217 Z',
    marker: [592, 304],
  },
  {
    id: 'triceps-back-left',
    region: 'triceps',
    d: 'M448 235 C471 224 501 233 513 257 C510 292 492 327 462 346 C450 326 441 303 426 294 C428 270 436 247 448 235 Z',
    marker: [465, 289],
  },
  {
    id: 'triceps-back-right',
    region: 'triceps',
    d: 'M736 235 C713 224 683 233 671 257 C674 292 692 327 722 346 C734 326 743 303 758 294 C756 270 748 247 736 235 Z',
    marker: [719, 289],
  },
  {
    id: 'gluteos-back-left',
    region: 'gluteos',
    d: 'M506 394 C532 383 569 393 589 418 C587 448 572 476 544 493 C523 490 506 472 500 445 C498 423 501 406 506 394 Z',
    marker: [544, 446],
  },
  {
    id: 'gluteos-back-right',
    region: 'gluteos',
    d: 'M678 394 C652 383 615 393 595 418 C597 448 612 476 640 493 C661 490 678 472 684 445 C686 423 683 406 678 394 Z',
    marker: [640, 447],
  },
  {
    id: 'posterior-back-left-thigh',
    region: 'posteriores',
    d: 'M506 492 C529 500 560 501 583 493 C581 535 572 587 558 623 C545 628 535 607 532 574 C526 600 515 621 502 621 C502 574 503 529 506 492 Z',
    marker: [545, 557],
  },
  {
    id: 'posterior-back-right-thigh',
    region: 'posteriores',
    d: 'M678 492 C655 500 624 501 601 493 C603 535 612 587 626 623 C639 628 649 607 652 574 C658 600 669 621 682 621 C682 574 681 529 678 492 Z',
    marker: [639, 557],
  },
  {
    id: 'panturrilha-back-left',
    region: 'panturrilha',
    d: 'M523 626 C541 616 565 622 574 649 C572 680 561 706 548 718 C532 702 521 669 523 626 Z',
    marker: [548, 671],
  },
  {
    id: 'panturrilha-back-right',
    region: 'panturrilha',
    d: 'M661 626 C643 616 619 622 610 649 C612 680 623 706 636 718 C652 702 663 669 661 626 Z',
    marker: [636, 671],
  },
];

const LABEL_REGIONS: Record<AnatomyView, Exclude<Region, 'corpo_todo'>[]> = {
  front: ['ombros', 'peito', 'biceps', 'antebraco', 'core', 'abdomen', 'pernas'],
  back: ['trapezio', 'ombros', 'costas', 'triceps', 'gluteos', 'posteriores', 'panturrilha'],
};

function isActive(region: Region, selected: Region[]) {
  return selected.includes(region) || selected.includes('corpo_todo');
}

function labelWithDetail(regionLabel: string, pathId: string) {
  if (pathId.includes('left')) return `${regionLabel} esquerdo`;
  if (pathId.includes('right')) return `${regionLabel} direito`;
  if (pathId.includes('upper')) return `${regionLabel} superior`;
  if (pathId.includes('lower')) return `${regionLabel} inferior`;
  return regionLabel;
}

export function BodyAnatomyFigure({ view, selected, warningRegions = new Set(), onToggle, labelFor }: Props) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const paths = view === 'front' ? FRONT_PATHS : BACK_PATHS;
  const imageSrc =
    view === 'front'
      ? '/onboarding/anatomy-front-transparent.png'
      : '/onboarding/anatomy-back-transparent.png';
  const testId = view === 'front' ? 'body-front' : 'body-back';
  const firstPathForRegion = new Set<Region>();

  function handleKeyDown(event: KeyboardEvent<SVGGElement>, region: Exclude<Region, 'corpo_todo'>) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onToggle(region);
  }

  return (
    <div
      data-testid={testId}
      className="relative mx-auto aspect-[4/5] w-full max-w-[940px] overflow-hidden rounded-[18px] bg-transparent sm:aspect-[1184/864]"
    >
      <div
        aria-hidden
        className="absolute inset-[7%] rounded-full bg-[radial-gradient(circle_at_50%_48%,rgba(212,245,106,0.14),rgba(156,200,74,0.07)_36%,transparent_69%)] blur-2xl"
      />
      <div className="absolute left-1/2 top-1/2 aspect-[1184/864] w-full -translate-x-1/2 -translate-y-1/2 scale-[1.6] sm:scale-[1.2]">
        <Image
          src={imageSrc}
          alt={view === 'front' ? 'Anatomia muscular frontal' : 'Anatomia muscular posterior'}
          fill
          priority
          unoptimized
          sizes="(min-width: 1024px) 940px, 100vw"
          className="select-none object-contain drop-shadow-[0_22px_42px_rgba(0,0,0,0.42)]"
          draggable={false}
        />

        <svg
        className="absolute inset-0 z-10 h-full w-full"
        viewBox="0 0 1184 864"
        preserveAspectRatio="none"
        aria-hidden={false}
        style={{
          WebkitMaskImage: `url(${imageSrc})`,
          maskImage: `url(${imageSrc})`,
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
        }}
      >
        <g transform={view === 'back' ? `translate(${BACK_OVERLAY_OFFSET_X} 0)` : undefined}>
        {paths.map((path) => {
          const wholeBodyActive = selected.includes('corpo_todo');
          const active = isActive(path.region, selected);
          const hovered = hoveredId === path.id;
          const showStroke = hovered || (active && !wholeBodyActive);
          const shouldExposeTestId = !firstPathForRegion.has(path.region);
          firstPathForRegion.add(path.region);
          const label = labelWithDetail(labelFor(path.region), path.id);

          return (
            <g
              key={path.id}
              role="button"
              tabIndex={0}
              data-testid={shouldExposeTestId ? `region-${path.region}` : undefined}
              data-state={active ? 'selected' : 'idle'}
              aria-label={label}
              aria-pressed={active}
              className="cursor-pointer outline-none"
              onClick={() => onToggle(path.region)}
              onKeyDown={(event) => handleKeyDown(event, path.region)}
              onMouseEnter={() => setHoveredId(path.id)}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(path.id)}
              onBlur={() => setHoveredId(null)}
            >
              <path
                d={path.d}
                fill="rgb(212 245 106)"
                fillOpacity={active ? (wholeBodyActive ? 0.3 : 0.36) : hovered ? 0.2 : 0}
                stroke={showStroke ? 'rgb(165 243 252)' : 'transparent'}
                strokeOpacity={active && !wholeBodyActive ? 0.72 : 0.5}
                strokeWidth={active && !wholeBodyActive ? 1.25 : 1}
                vectorEffect="non-scaling-stroke"
                pointerEvents="all"
                className="transition-[stroke,stroke-opacity,stroke-width] duration-150"
              />
              <circle
                cx={path.marker[0]}
                cy={path.marker[1]}
                r={active ? 5.1 : 3.7}
                fill="rgb(212 245 106)"
                fillOpacity={active ? 1 : 0.72}
                stroke="rgb(207 250 254)"
                strokeWidth={active ? 2.2 : 1.4}
                vectorEffect="non-scaling-stroke"
                className="pointer-events-none transition-[r,fill-opacity,stroke-width] duration-150"
              />
              {warningRegions.has(path.region) && shouldExposeTestId && (
                <foreignObject
                  x={path.marker[0] + 8}
                  y={path.marker[1] - 18}
                  width="28"
                  height="28"
                  className="pointer-events-none overflow-visible"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-amber-300/70 bg-app-bg/90 text-amber-300 shadow-lg">
                    <AlertTriangle size={13} />
                  </span>
                </foreignObject>
              )}
            </g>
          );
        })}
        </g>
        </svg>
      </div>

      <div className="sr-only">
        {LABEL_REGIONS[view].map((region) => (
          <button
            key={region}
            type="button"
            data-testid={`label-${region}`}
            onClick={() => onToggle(region)}
          >
            {labelFor(region)}
          </button>
        ))}
      </div>
    </div>
  );
}
