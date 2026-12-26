import { useId } from "react";

// A single crest with tier-specific metal, wing count and center stone.
const wings = { Silver: 1, Gold: 2, Platinum: 3, Diamond: 3 };

export default function TierEmblem({ tier }) {
  const id = useId();
  const metal = `url(#${id}-metal)`;
  const core = `url(#${id}-core)`;
  return <svg aria-hidden="true" className="tier-emblem" data-tier={tier} viewBox="0 0 128 112">
    <defs>
      <linearGradient id={id + "-metal"} x2="0.3" y2="1">
        <stop stopColor="var(--metal-light)" />
        <stop offset=".35" stopColor="var(--metal)" />
        <stop offset=".54" stopColor="var(--metal-deep)" />
        <stop offset=".58" stopColor="var(--metal-light)" />
        <stop offset="1" stopColor="var(--metal)" />
      </linearGradient>
      <linearGradient id={id + "-core"} x2="0" y2="1">
        <stop stopColor="var(--metal-deep)" />
        <stop offset="1" stopColor="var(--crest-ink)" />
      </linearGradient>
    </defs>
    {[false, true].map(mirror => <g key={String(mirror)} transform={mirror ? "translate(128 0) scale(-1 1)" : undefined}>
      {Array.from({ length: wings[tier] }, (_, index) =>
        <g key={index} transform={`translate(${index * 7} ${index * 15})`}>
          <path fill={metal} stroke="var(--metal-deep)" d="M44 38 4 22 13 44 43 61Z" />
          <path fill="var(--metal-light)" d="M44 38 4 22 13 31 44 45Z" />
        </g>)}
    </g>)}
    <path fill={metal} stroke="var(--metal-deep)" strokeWidth="2" d="M64 7 99 28 95 72 64 104 33 72 29 28Z" />
    <path fill="var(--metal-light)" d="M30 28 64 7 98 28 64 16Z" />
    <path fill={core} stroke="var(--crest-ink)" strokeWidth="2" d="M64 17 91 33 87 68 64 92 41 68 37 33Z" />
    <path fill={metal} d="M44 66 64 78 84 66 64 88Z" />
    {tier === "Diamond" ? <>
      <path fill={metal} d="M41 45 52 33H76L87 45 64 72Z" />
      <path fill="var(--metal-light)" d="M41 45 52 33 56 45 64 33 72 45 76 33 87 45Z" />
      <path fill="var(--metal)" d="M56 45H72L64 72Z" />
    </> : <>
      <path fill={metal} d="M64 27 71 41 87 43 75 54 78 70 64 62 50 70 53 54 41 43 57 41Z" />
      <path fill="var(--metal-light)" d="M64 27V50L57 41 41 43 53 54 64 50 87 43 71 41Z" />
      <path fill="var(--metal-deep)" d="M64 50 78 70 64 62 50 70Z" />
    </>}
  </svg>;
}
