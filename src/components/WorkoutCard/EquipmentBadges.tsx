import React from 'react';
import { WorkoutSet } from '../../types/database';

export const EquipmentBadges: React.FC<{ set: WorkoutSet }> = ({ set }) => {
  const items = [set.uses_fins && '오리발', set.uses_snorkel && '스노클'].filter(Boolean);
  if (items.length === 0) return null;

  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {items.map((item) => (
        <span key={item as string} className="rounded bg-cyan-100 px-1.5 py-0.5 text-[11px] font-bold leading-none text-cyan-800">
          {item}
        </span>
      ))}
    </span>
  );
};
