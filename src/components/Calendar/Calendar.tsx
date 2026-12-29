import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Megaphone, RotateCcw } from 'lucide-react';
import { generateCalendarDays, formatDateKey, formatKoreanDate, getKoreanDayOfWeek, formatYearMonth } from '../../utils/date';
import { layoutWeekBars } from '../../utils/noteBars';
import { getHolidays } from '../../utils/holidays';
import { formatDistance } from '../../utils/distance';
import { CalendarNote, DailySummary } from '../../types/database';

interface CalendarProps {
  year: number;
  month: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  dailySummaries: Record<string, DailySummary>; // dateKey -> summary
  notes: CalendarNote[]; // notices and closures entered by the admin
}

const WEEK_HEADERS = ['일', '월', '화', '수', '목', '금', '토'];

/** "2026-12-28" -> "12/28(월)" */
const shortDate = (key: string) =>
  `${Number(key.slice(5, 7))}/${Number(key.slice(8))}(${getKoreanDayOfWeek(key, true)})`;

const LANE_HEIGHT = 20; // px, one row of notice bars

export const Calendar: React.FC<CalendarProps> = ({
  year,
  month,
  onPrevMonth,
  onNextMonth,
  onToday,
  dailySummaries,
  notes,
}) => {
  const { search } = useLocation();
  const calendarDays = generateCalendarDays(year, month);
  const weeks = Array.from({ length: calendarDays.length / 7 }, (_, i) => calendarDays.slice(i * 7, i * 7 + 7));
  const monthNotes = notes
    .filter((n) => n.start_date <= formatDateKey(year, month, 31) && n.end_date >= formatDateKey(year, month, 1))
    .sort((a, b) => a.start_date.localeCompare(b.start_date));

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
            className="flex items-center gap-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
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

      {monthNotes.length > 0 && (
        <ul aria-label="이달의 공지" className="space-y-1.5 border-b border-slate-100 bg-amber-50 px-4 py-3 sm:px-5">
          {monthNotes.map((n) => (
            <li key={n.id} className="flex items-start gap-2 text-sm">
              <Megaphone className={`mt-0.5 h-4 w-4 shrink-0 ${n.is_holiday ? 'text-rose-600' : 'text-amber-700'}`} />
              <span className="shrink-0 font-semibold text-slate-600">
                {shortDate(n.start_date)}
                {n.end_date !== n.start_date && ` ~ ${shortDate(n.end_date)}`}
              </span>
              <span className={`min-w-0 break-words font-bold ${n.is_holiday ? 'text-rose-600' : 'text-slate-900'}`}>
                {n.note}
              </span>
            </li>
          ))}
        </ul>
      )}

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
      <div className="divide-y divide-slate-100">
        {weeks.map((week) => {
          const bars = layoutWeekBars(week.map((day) => day.dateKey), notes);

          return (
            <div key={week[0].dateKey} className="relative grid grid-cols-7 divide-x divide-slate-100">
              {week.map((day, column) => {
                const lanes = Math.max(
                  0,
                  ...bars
                    .filter((bar) => bar.start <= column && column < bar.start + bar.span)
                    .map((bar) => bar.lane + 1)
                );
                const summary = dailySummaries[day.dateKey];
                const hasWorkout = summary && summary.total_distance > 0;
                const holiday = getHolidays(Number(day.dateKey.slice(0, 4)))[day.dateKey];
                const dayNotes = notes.filter((n) => n.start_date <= day.dateKey && day.dateKey <= n.end_date);
                const labels = [
                  ...(holiday ? [{ text: holiday, red: true, inBar: false }] : []),
                  ...dayNotes.map((n) => ({ text: n.note, red: n.is_holiday, inBar: n.end_date > n.start_date })),
                ];
                const isRed = day.dayOfWeek === 0 || labels.some((l) => l.red);
                const isSat = day.dayOfWeek === 6;

                return (
                  <Link
                    key={day.dateKey}
                    to={`/workouts/${day.dateKey}`}
                    state={{ from: search }}
                    aria-label={`${formatKoreanDate(day.dateKey)}, ${labels.map((l) => `${l.text}, `).join('')}${hasWorkout ? formatDistance(summary.total_distance) : '기록 없음'}`}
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

                    {lanes > 0 && <div className="shrink-0" style={{ height: lanes * LANE_HEIGHT + 4 }} />}

                    {labels.filter((label) => !label.inBar).map((label, i) => (
                      <span
                        key={i}
                        title={label.text}
                        className={`line-clamp-3 break-keep break-words px-0.5 text-center text-[10px] font-bold leading-tight sm:px-0 sm:text-left sm:text-xs ${
                          label.red ? 'text-rose-600' : 'text-amber-800'
                        }`}
                      >
                        {label.text}
                      </span>
                    ))}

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

              {/* Multi-day notices, drawn over the space each cell reserves under its day number.
                  Clicks pass through to the day; screen readers get the text from the day links. */}
              {bars.map((bar) => (
                <div
                  key={bar.note.id}
                  aria-hidden
                  className={`pointer-events-none absolute truncate px-1.5 text-[11px] font-bold leading-[18px] sm:text-xs sm:leading-[18px] ${
                    bar.note.is_holiday ? 'bg-rose-600 text-white' : 'bg-amber-200 text-amber-950'
                  } ${bar.isStart ? 'rounded-l-lg' : ''} ${bar.isEnd ? 'rounded-r-lg' : ''}`}
                  style={{
                    top: 34 + bar.lane * LANE_HEIGHT,
                    left: `calc(${(bar.start / 7) * 100}% + ${bar.isStart ? 2 : 0}px)`,
                    width: `calc(${(bar.span / 7) * 100}% - ${(bar.isStart ? 2 : 0) + (bar.isEnd ? 2 : 0)}px)`,
                  }}
                >
                  {bar.note.note}
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
};
