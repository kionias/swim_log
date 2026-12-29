import React from 'react';
import { IconRipple, IconRoute, IconStopwatch, IconSwimming, IconTrophy } from '@tabler/icons-react';
import { MonthlyStats } from '../../types/database';
import { formatDistance, formatDuration } from '../../utils/distance';

interface MonthSummaryProps {
  stats: MonthlyStats;
  monthName: string;
}

export const MonthSummary: React.FC<MonthSummaryProps> = ({ stats, monthName }) => {
  return (
    <div className="bg-white rounded-xl p-4 sm:p-5 border border-slate-200/80 shadow-xs mb-4">
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
          <span>{monthName} 요약</span>
        </h2>
        <div className="flex items-center gap-2 whitespace-nowrap text-xs font-semibold text-slate-500">
          <IconStopwatch className="h-4 w-4 text-ocean-600" />
          <span>운동 시간 <strong className="text-ocean-700 font-black">{formatDuration(stats.total_duration_minutes)}</strong></span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3">
        {/* Workout Count */}
        <div className="flex flex-col justify-center">
          <span className="flex items-center gap-1 text-xs font-bold tracking-wider text-slate-500">
            <IconSwimming className="h-4 w-4 text-ocean-600" />
            운동 횟수
          </span>
          <div className="mt-0.5 text-2xl font-black tracking-tight text-slate-900">
            {stats.workout_count}<span className="text-xs font-bold text-slate-500 ml-1">회</span>
          </div>
        </div>

        {/* Total Distance */}
        <div className="flex flex-col justify-center sm:border-l sm:border-slate-100 sm:pl-4">
          <span className="flex items-center gap-1 text-xs font-bold tracking-wider text-ocean-700">
            <IconRoute className="h-4 w-4 text-ocean-600" />
            총 거리
          </span>
          <div className="mt-0.5 text-2xl font-black tracking-tight text-ocean-600">
            {formatDistance(stats.total_distance)}
          </div>
        </div>

        {/* Average Distance */}
        <div className="flex flex-col justify-center sm:border-l sm:border-slate-100 sm:pl-4">
          <span className="flex items-center gap-1 text-xs font-bold tracking-wider text-slate-500">
            <IconRipple className="h-4 w-4 text-ocean-600" />
            평균 거리
          </span>
          <div className="mt-0.5 text-2xl font-black tracking-tight text-slate-900">
            {formatDistance(stats.avg_distance)}
          </div>
        </div>

        {/* Max Distance */}
        <div className="flex flex-col justify-center sm:border-l sm:border-slate-100 sm:pl-4">
          <span className="flex items-center gap-1 text-xs font-bold tracking-wider text-slate-500">
            <IconTrophy className="h-4 w-4 text-ocean-600" />
            최장 거리
          </span>
          <div className="mt-0.5 text-2xl font-black tracking-tight text-slate-900">
            {formatDistance(stats.max_distance)}
          </div>
        </div>
      </div>
    </div>
  );
};

