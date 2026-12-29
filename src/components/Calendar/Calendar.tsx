import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { generateCalendarDays, formatKoreanDate, formatYearMonth } from '../../utils/date';
import { getHolidays } from '../../utils/holidays';
import { formatDistance } from '../../utils/distance';
import { DailySummary } from '../../types/database';

interface CalendarProps {
  year: number;
  month: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  dailySummaries: Record<string, DailySummary>; // dateKey -> summary
}

const WEEK_HEADERS = ['일', '월', '화', '수', '목', '금', '토'];

export const Calendar: React.FC<CalendarProps> = ({
  year,
  month,
  onPrevMonth,
  onNextMonth,
  onToday,
  dailySummaries,
}) => {
  const { search } = useLocation();
  const calendarDays = generateCalendarDays(year, month);

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      {/* Calendar Header with navigation */}
      <div className="p-4 sm:p-5 flex items-center justify-between border-b border-slate-100">
        <div>
          <span className="text-xs font-semibold text-ocean-600 uppercase tracking-wider block">
            MONTHLY VIEW
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {formatYearMonth(year, month)}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onToday}
            className="flex items-center gap-1 px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>오늘</span>
          </button>
          <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
            <button
              onClick={onPrevMonth}
              aria-label="이전 달"
              className="p-2.5 text-slate-600 hover:bg-slate-100 transition border-r border-slate-200"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={onNextMonth}
              aria-label="다음 달"
              className="p-2.5 text-slate-600 hover:bg-slate-100 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Weekday labels */}
      <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/70 text-center py-2 text-xs font-bold">
        {WEEK_HEADERS.map((day, idx) => {
          const isSun = idx === 0;
          const isSat = idx === 6;
          return (
            <div
              key={day}
              className={
                isSun
                  ? 'text-rose-500'
                  : isSat
                  ? 'text-ocean-600'
                  : 'text-slate-500'
              }
            >
              {day}
            </div>
          );
        })}
      </div>

      {/* Calendar Days Grid */}
      <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
        {calendarDays.map((day) => {
          const summary = dailySummaries[day.dateKey];
          const hasWorkout = summary && summary.total_distance > 0;
          const holiday = getHolidays(Number(day.dateKey.slice(0, 4)))[day.dateKey];
          const isRed = day.dayOfWeek === 0 || Boolean(holiday);
          const isSat = day.dayOfWeek === 6;

          return (
            <Link
              key={day.dateKey}
              to={`/workouts/${day.dateKey}`}
              state={{ from: search }}
              aria-label={`${formatKoreanDate(day.dateKey)}, ${holiday ? `${holiday}, ` : ''}${hasWorkout ? formatDistance(summary.total_distance) : '기록 없음'}`}
              aria-current={day.isToday ? 'date' : undefined}
              className={`min-h-[72px] sm:min-h-[105px] py-1.5 sm:p-2 flex flex-col justify-between transition-all select-none group relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ocean-600 ${
                !day.isCurrentMonth
                  ? 'bg-slate-50/30 opacity-35'
                  : hasWorkout
                  ? 'bg-ocean-50 hover:bg-ocean-100'
                  : 'bg-white hover:bg-slate-50'
              }`}
            >
              {/* Day number top bar */}
              <div className="flex items-center justify-between px-0.5 sm:px-0">
                <span
                  className={`text-xs sm:text-sm font-extrabold leading-none inline-flex items-center justify-center w-6 h-6 rounded-full transition-transform group-hover:scale-105 ${
                    day.isToday
                      ? 'bg-ocean-600 text-white shadow-xs font-black'
                      : isRed
                      ? 'text-rose-600'
                      : isSat
                      ? 'text-ocean-600'
                      : 'text-slate-800'
                  }`}
                >
                  {day.dayNumber}
                </span>

                {/* Blue dot / workout count indicator */}
                {hasWorkout && (
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-ocean-600 inline-block" />
                    {summary.workout_count > 1 && (
                      <span className="text-[10px] font-black text-ocean-700">
                        {summary.workout_count}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {holiday && (
                <span className="px-0.5 text-center text-[10px] font-bold leading-tight text-rose-600 sm:px-0 sm:text-left sm:text-xs">
                  {holiday}
                </span>
              )}

              {/* Distance content */}
              <div className="mt-auto text-center">
                {hasWorkout && (
                  <span className="block py-1 text-[11px] sm:text-sm font-black text-ocean-700 tracking-tighter sm:tracking-tight">
                    {formatDistance(summary.total_distance)}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
