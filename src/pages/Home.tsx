import React, { useState, useEffect } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { MonthSummary } from '../components/Calendar/MonthSummary';
import { ClassFilter } from '../components/Calendar/ClassFilter';
import { Calendar } from '../components/Calendar/Calendar';
import { SEOHead } from '../components/SEOHead';
import { workoutService } from '../services/workoutService';
import { CalendarNote, ClassInfo, DailySummary, MonthlyStats, WorkoutWithDetails } from '../types/database';
import { formatKoreanDate, formatYearMonth } from '../utils/date';
import { formatDistance } from '../utils/distance';
import { CalendarDays, Clock, List, Loader2 } from 'lucide-react';
import { IconPool, IconSwimming } from '@tabler/icons-react';

export const Home: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { search } = useLocation();
  // Month, filter and view live in the URL so back/refresh/share keep them.
  const today = new Date();
  const monthParam = searchParams.get('month') || '';
  const [year, month] = /^\d{4}-(0[1-9]|1[0-2])$/.test(monthParam)
    ? monthParam.split('-').map(Number)
    : [today.getFullYear(), today.getMonth() + 1];
  const selectedFilter = searchParams.get('class') || 'all';
  const viewMode = searchParams.get('view') === 'list' ? 'list' : 'calendar';

  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [calendarNotes, setCalendarNotes] = useState<CalendarNote[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutWithDetails[]>([]);
  const [dailySummaries, setDailySummaries] = useState<Record<string, DailySummary>>({});
  const [monthlyStats, setMonthlyStats] = useState<MonthlyStats>({
    workout_count: 0,
    total_distance: 0,
    avg_distance: 0,
    max_distance: 0,
    total_duration_minutes: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    workoutService.getClasses().then(setClasses).catch(console.error);
    workoutService.getCalendarNotes().then(setCalendarNotes).catch(console.error);
  }, []);

  const updateParam = (key: string, value: string | null) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value) {
      nextParams.set(key, value);
    } else {
      nextParams.delete(key);
    }
    setSearchParams(nextParams, { replace: true, preventScrollReset: true });
  };

  const handleClassFilterChange = (filterId: string) =>
    updateParam('class', filterId === 'all' ? null : filterId);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    Promise.all([
      workoutService.getWorkoutsForMonth(year, month, selectedFilter),
      workoutService.getMonthlyStats(year, month, selectedFilter),
    ]).then(([monthWorkouts, stats]) => {
      if (!isMounted) return;

      const summaries: Record<string, DailySummary> = {};
      monthWorkouts.forEach((w) => {
        const d = w.workout_date;
        if (!summaries[d]) {
          summaries[d] = {
            workout_date: d,
            total_distance: 0,
            workout_count: 0,
            workouts: [],
          };
        }
        summaries[d].total_distance += Number(w.total_distance) || 0;
        summaries[d].workout_count += 1;
        summaries[d].workouts.push(w);
      });

      setWorkouts(monthWorkouts);
      setDailySummaries(summaries);
      setMonthlyStats(stats);
      setLoading(false);
    }).catch((err) => {
      console.error(err);
      if (isMounted) setLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, [year, month, selectedFilter]);

  const goToMonth = (y: number, m: number) =>
    updateParam('month', `${y}-${String(m).padStart(2, '0')}`);
  const handlePrevMonth = () => (month === 1 ? goToMonth(year - 1, 12) : goToMonth(year, month - 1));
  const handleNextMonth = () => (month === 12 ? goToMonth(year + 1, 1) : goToMonth(year, month + 1));
  const handleToday = () => updateParam('month', null);

  const sortedWorkouts = [...workouts].sort((a, b) => b.workout_date.localeCompare(a.workout_date));

  return (
    <div className="space-y-5 animate-fade-in">
      <SEOHead
        title="SWIM LOG — 수영 운동 기록"
        description="나의 수영 운동 기록 및 월별 수영 통계. 오늘도 수영하는 멋진 당신을 응원합니다."
        type="website"
      />
      {/* Swimming Pool Hero Banner as recommended in ux_개선.png */}
      <div
        className="relative overflow-hidden rounded-2xl bg-ocean-700 bg-[length:200%] bg-[position:85%_93%] p-6 text-white shadow-lg sm:bg-cover sm:bg-[position:center_90%] sm:p-8"
        // The position picks the lane rope and water at the bottom of the photo
        style={{ backgroundImage: "url('/image/background_01.webp')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-ocean-700/95 via-ocean-600/80 to-ocean-600/30 sm:via-ocean-600/70 sm:to-transparent" />
        <div className="relative z-10 max-w-2xl">
          <span className="text-xs font-black uppercase tracking-widest text-cyan-100">
            Today's Swim Record
          </span>
          <h1 className="mt-1.5 text-2xl sm:text-4xl font-black leading-tight text-white tracking-tight">
            오늘도 수영하는<br />멋진 당신을 응원합니다.
          </h1>
          <p className="mt-2 text-sm font-semibold text-white/90">
            물 위의 작은 도전이 더 큰 변화를 만듭니다.
          </p>
        </div>
      </div>

      <div aria-busy={loading} className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>
        <MonthSummary stats={monthlyStats} monthName={formatYearMonth(year, month)} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex self-start rounded-lg border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => updateParam('view', null)}
            aria-pressed={viewMode === 'calendar'}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-extrabold rounded-lg transition ${
              viewMode === 'calendar' ? 'bg-ocean-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            캘린더
          </button>
          <button
            type="button"
            onClick={() => updateParam('view', 'list')}
            aria-pressed={viewMode === 'list'}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-extrabold rounded-lg transition ${
              viewMode === 'list' ? 'bg-ocean-600 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <List className="h-4 w-4" />
            목록
          </button>
        </div>

        <ClassFilter
          classes={classes}
          selectedFilter={selectedFilter}
          onSelectFilter={handleClassFilterChange}
        />
      </div>

      {loading && viewMode === 'list' ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-ocean-600" />
          <span className="text-sm font-semibold">운동 기록을 불러오는 중...</span>
        </div>
      ) : viewMode === 'calendar' ? (
        <Calendar
          year={year}
          month={month}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          onToday={handleToday}
          dailySummaries={dailySummaries}
          notes={calendarNotes}
        />
      ) : (
        <div className="space-y-3">
          {sortedWorkouts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
              해당 월에 등록된 운동 기록이 없습니다.
            </div>
          ) : (
            sortedWorkouts.map((workout) => (
              <Link
                key={workout.id}
                to={`/workouts/${workout.workout_date}`}
                state={{ from: search }}
                className="block rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs transition hover:border-ocean-300 hover:shadow-md"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-sm font-extrabold text-ocean-700">
                      {formatKoreanDate(workout.workout_date, true)}
                    </div>
                    <div className="mt-1 text-sm font-extrabold text-slate-900">
                      {workout.class?.name || '자유수영'}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs uppercase font-bold text-slate-500">TOTAL DISTANCE</div>
                    <div className="text-lg font-black text-ocean-600">{formatDistance(workout.total_distance)}</div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5"><IconPool className="h-3.5 w-3.5" />{workout.pool?.name || '수영장 미지정'}</span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5"><IconSwimming className="h-3.5 w-3.5" />세트 {workout.sets?.length || 0}개</span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-0.5"><Clock className="h-3.5 w-3.5" />{workout.duration_minutes}분</span>
                </div>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
};
