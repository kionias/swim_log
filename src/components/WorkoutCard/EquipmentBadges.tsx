import React from 'react';
import { IconScubaMask } from '@tabler/icons-react';
import { WorkoutSet } from '../../types/database';

// Tabler has no swim fin, so this one is drawn on the same 24px grid and stroke.
const IconFin: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden
  >
    <path d="M9.5 3h5v5l4.5 11c-2 0 -2.5 2 -4.5 2s-1.5 -1.5 -2.5 -1.5s-.5 1.5 -2.5 1.5s-2.5 -2 -4.5 -2l4.5 -11z" />
    <path d="M9.5 8h5" />
    <path d="M12 12v4" />
  </svg>
);

export const EQUIPMENT = [
  { field: 'uses_fins', label: '오리발', Icon: IconFin },
  { field: 'uses_snorkel', label: '스노클', Icon: IconScubaMask },
] as const;

export const EquipmentBadges: React.FC<{ set: WorkoutSet }> = ({ set }) => {
  const used = EQUIPMENT.filter(({ field }) => set[field]);
  if (used.length === 0) return null;

  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {used.map(({ field, label, Icon }) => (
        <span
          key={field}
          className="inline-flex items-center gap-1 rounded-lg bg-cyan-100 px-1.5 py-0.5 text-xs font-bold text-cyan-800"
        >
          <Icon className="h-3.5 w-3.5" />
          {label}
        </span>
      ))}
    </span>
  );
};
