import React, { useState, useEffect } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line,
} from 'recharts';
import {
  Calendar as CalendarIcon, TrendingUp, TrendingDown, Minus, Loader2, Award, Zap, Flame,
} from 'lucide-react';
import { workoutService } from '../services/workoutService';
import { WorkoutWithDetails } from '../types/database';
import {
  formatDistance, getStrokeTypeFromDescription, STROKE_LABELS, STROKE_COLORS,
} from '../utils/distance';

const STROKE_ORDER = ['freestyle', 'backstroke', 'breaststroke', 'butterfly', 'im', 'underwater'] as const;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (n: number) => String(n).padStart(2, '0');

interface StatsSummary {
  count: number;
  total: number;
  avg: number;
  max: number;
  totalDuration: number;
}

const calcStats = (ws: WorkoutWithDetails[]): StatsSummary => {
  const count = ws.length;
  const total = ws.reduce((s, w) => s + (w.total_distance || 0), 0);
  const avg = count > 0 ? Math.round(total / count) : 0;
  const max = count > 0 ? Math.max(...ws.map((w) => w.total_distance || 0)) : 0;
  const totalDuration = ws.reduce((s, w) => s + (w.duration_minutes || 0), 0);
  return { count, total, avg, max, totalDuration };
};

export const Statistics: React.FC = () => {
  const [workouts, setWorkouts] = useState<WorkoutWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;

  const thisPrefix = `${year}-${pad(month)}`;
  const prevPrefix = `${prevYear}-${pad(prevMonth)}`;

  useEffect(() => {
    workoutService.getAllWorkouts()
      .then((data) => {
        setWorkouts(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const thisMonthWorkouts = workouts.filter((w) => w.workout_date.startsWith(thisPrefix));
  const prevMonthWorkouts = workouts.filter((w) => w.workout_date.startsWith(prevPrefix));

  const thisStats = calcStats(thisMonthWorkouts);
  const prevStats = calcStats(prevMonthWorkouts);

  // 최근 6개월 추이
  const monthlyTrend = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(year, month - 1 - (5 - i), 1);
    const y = d.getFullYear();
    const m = d.getMonth() + 1;
    const prefix = `${y}-${pad(m)}`;
    const ws = workouts.filter((w) => w.workout_date.startsWith(prefix));
    const total = ws.reduce((s, w) => s + (w.total_distance || 0), 0);
    return { month: `${y}.${pad(m)}`, distance: total, count: ws.length };
  });

  // 영법별 거리 (이번 달)
  const strokeTotals: Record<string, number> = {};
  thisMonthWorkouts.forEach((w) => {
    (w.sets || []).forEach((s) => {
      const stroke = getStrokeTypeFromDescription(s.description || '');
      strokeTotals[stroke] = (strokeTotals[stroke] || 0) + (s.distance || 0);
    });
  });
  const strokeData = STROKE_ORDER
    .map((key) => ({ key, name: STROKE_LABELS[key], value: strokeTotals[key] || 0, color: STROKE_COLORS[key] }))
    .filter((d) => d.value > 0);
  const strokeTotal = strokeData.reduce((s, d) => s + d.value, 0);
  const topStroke = strokeData.reduce(
    (a, b) => (a.value >= b.value ? a : b),
    { key: '', name: '-', value: 0, color: '#94a3b8' }
  );

  // 요일별 패턴 (이번 달)
  const weekdayData = WEEKDAYS.map((label, idx) => {
    const ws = thisMonthWorkouts.filter(
      (w) => new Date(`${w.workout_date}T00:00:00`).getDay() === idx
    );
    return {
      day: label,
      distance: ws.reduce((s, w) => s + (w.total_distance || 0), 0),
      count: ws.length,
    };
  });
  const topWeekday = weekdayData.reduce((a, b) => (a.count >= b.count ? a : b), weekdayData[0]);

  // 주간 추이 (이번 달, 7일 단위)
  const lastDay = new Date(year, month, 0).getDate();
  const weeklyTrend = Array.from({ length: Math.ceil(lastDay / 7) }, (_, i) => {
    const startDay = i * 7 + 1;
    const endDay = Math.min(startDay + 6, lastDay);
    const ws = thisMonthWorkouts.filter((w) => {
      const day = Number(w.workout_date.slice(8, 10));
      return day >= startDay && day <= endDay;
    });
    return { week: `${i + 1}주차`, distance: ws.reduce((s, w) => s + (w.total_distance || 0), 0) };
  });

  const comparison = (curr: number, prev: number) => {
    if (prev === 0) {
      return { Icon: curr > 0 ? TrendingUp : Minus, color: 'text-emerald-600', label: curr > 0 ? '신규' : '-' };
    }
    const diff = curr - prev;
    const pct = Math.round((diff / prev) * 100);
    if (diff > 0) return { Icon: TrendingUp, color: 'text-emerald-600', label: `+${pct}%` };
    if (diff < 0) return { Icon: TrendingDown, color: 'text-rose-600', label: `${pct}%` };
    return { Icon: Minus, color: 'text-slate-500', label: '유지' };
  };
  const distComp = comparison(thisStats.total, prevStats.total);
  const countComp = comparison(thisStats.count, prevStats.count);
  const avgComp = comparison(thisStats.avg, prevStats.avg);

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-16 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-ocean-600" />
        <span className="text-xs font-semibold">통계 데이터를 불러오는 중...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <span className="text-xs font-bold text-ocean-600 uppercase tracking-wider block">
          STATISTICS
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <span>수영 운동 통계</span>
          <CalendarIcon className="w-6 h-6 text-ocean-600" />
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          {year}년 {month}월 기준 · 지난 6개월 추이 및 영법/요일 패턴 분석
        </p>
      </div>

      {/* Monthly Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs relative overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-ocean-500 text-white flex items-center justify-center shadow-md shadow-ocean-500/20 mb-3">
            <TrendingUp className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-ocean-900 uppercase tracking-wider block mb-0.5">
            이번 달 총 거리
          </span>
          <p className="text-2xl font-black text-slate-900 mb-1">{formatDistance(thisStats.total)}</p>
          <div className="flex items-center gap-1.5 text-xs">
            <distComp.Icon className={`w-3.5 h-3.5 ${distComp.color}`} />
            <span className={`font-bold ${distComp.color}`}>{distComp.label}</span>
            <span className="text-slate-400">지난달 대비</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs relative overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20 mb-3">
            <CalendarIcon className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-amber-900 uppercase tracking-wider block mb-0.5">
            운동 횟수
          </span>
          <p className="text-2xl font-black text-slate-900 mb-1">{thisStats.count}회</p>
          <div className="flex items-center gap-1.5 text-xs">
            <countComp.Icon className={`w-3.5 h-3.5 ${countComp.color}`} />
            <span className={`font-bold ${countComp.color}`}>{countComp.label}</span>
            <span className="text-slate-400">지난달 대비</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs relative overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 mb-3">
            <Award className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-emerald-900 uppercase tracking-wider block mb-0.5">
            평균 거리
          </span>
          <p className="text-2xl font-black text-slate-900 mb-1">{formatDistance(thisStats.avg)}</p>
          <div className="flex items-center gap-1.5 text-xs">
            <avgComp.Icon className={`w-3.5 h-3.5 ${avgComp.color}`} />
            <span className={`font-bold ${avgComp.color}`}>{avgComp.label}</span>
            <span className="text-slate-400">지난달 대비</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs relative overflow-hidden">
          <div className="w-10 h-10 rounded-xl bg-indigo-500 text-white flex items-center justify-center shadow-md shadow-indigo-500/20 mb-3">
            <Zap className="w-5 h-5" />
          </div>
          <span className="text-xs font-bold text-indigo-900 uppercase tracking-wider block mb-0.5">
            총 운동 시간
          </span>
          <p className="text-2xl font-black text-slate-900 mb-1">{Math.round(thisStats.totalDuration / 60)}시간 {thisStats.totalDuration % 60}분</p>
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400">지난달 {Math.round(prevStats.totalDuration / 60)}시간 {prevStats.totalDuration % 60}분</span>
          </div>
        </div>
      </div>

      {/* AI Monthly Analysis Panel (Phase 22) */}
      <div className="bg-gradient-to-br from-ocean-50 via-slate-50 to-white rounded-2xl border border-ocean-200/80 p-5 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-ocean-500 to-cyan-500 flex items-center justify-center">
            <Flame className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900">이번 달 AI 분석 요약</h3>
            <p className="text-[11px] text-slate-500">데이터 기반 훈련 패턴 자동 분석</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div className="bg-white/80 backdrop-blur rounded-xl p-3 border border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">최다 영법</p>
            <p className="font-bold text-slate-900">{topStroke.name}</p>
            <p className="text-[11px] text-slate-500">{formatDistance(topStroke.value)} ({strokeTotal > 0 ? Math.round((topStroke.value / strokeTotal) * 100) : 0}%)</p>
          </div>
          <div className="bg-white/80 backdrop-blur rounded-xl p-3 border border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">최다 운동 요일</p>
            <p className="font-bold text-slate-900">{topWeekday.day}요일</p>
            <p className="text-[11px] text-slate-500">{topWeekday.count}회</p>
          </div>
          <div className="bg-white/80 backdrop-blur rounded-xl p-3 border border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">주당 평균</p>
            <p className="font-bold text-slate-900">{(thisStats.count / 4.3).toFixed(1)}회</p>
            <p className="text-[11px] text-slate-500">{formatDistance(Math.round(thisStats.total / 4.3))}/주</p>
          </div>
          <div className="bg-white/80 backdrop-blur rounded-xl p-3 border border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">훈련 강도</p>
            <p className="font-bold text-slate-900">{thisStats.count > 0 ? Math.round(thisStats.total / thisStats.count / 100) * 100 : 0}m/회</p>
            <p className="text-[11px] text-slate-500">
              {prevStats.count > 0 && Math.round(thisStats.total / thisStats.count) > Math.round(prevStats.total / prevStats.count)
                ? '📈 강화 중'
                : prevStats.count > 0 && Math.round(thisStats.total / thisStats.count) < Math.round(prevStats.total / prevStats.count)
                ? '📉 완화 중'
                : '→ 유지'}
            </p>
          </div>
        </div>
      </div>

      {/* Monthly Trend: 총 거리 및 운동 횟수 (최근 6개월) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-ocean-600" />
          <span>월별 총 거리 및 운동 횟수 (최근 6개월)</span>
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyTrend} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis type="number" tickFormatter={(v) => formatDistance(v)} tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis dataKey="month" type="category" tick={{ fontSize: 11, fill: '#64748b' }} width={60} />
              <Tooltip
                formatter={(value: number) => [formatDistance(value), '총 거리']}
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
              />
              <Bar dataKey="distance" fill="#0e7490" radius={[0, 4, 4, 0]} maxBarSize={32} name="총 거리" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Stroke Distribution (Pie) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
          <Award className="w-4 h-4 text-amber-500" />
          <span>영법별 거리 비중 (이번 달)</span>
        </h3>
        {strokeData.length > 0 ? (
          <div className="h-64 flex">
            <ResponsiveContainer width="50%" height="100%">
              <PieChart>
                <Pie
                  data={strokeData}
                  cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={2} dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}
                >
                  {strokeData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                </Pie>
                <Tooltip
                  formatter={(value: number) => [formatDistance(value), '거리']}
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-col justify-center gap-1.5 px-4">
              {strokeData.map((s) => (
                <div key={s.key} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: s.color }} />
                  <span className="text-xs font-medium text-slate-700 w-20">{s.name}</span>
                  <span className="text-xs font-bold text-slate-900 text-right flex-1">{formatDistance(s.value)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center text-slate-400 text-sm">
            이번 달 영법 데이터가 없습니다.
          </div>
        )}
      </div>

      {/* Weekday Pattern */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
          <CalendarIcon className="w-4 h-4 text-emerald-500" />
          <span>요일별 운동 패턴 (이번 달)</span>
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weekdayData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis type="number" tickFormatter={(v) => formatDistance(v)} tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis dataKey="day" type="category" tick={{ fontSize: 11, fill: '#64748b' }} width={40} />
              <Tooltip
                formatter={(value: number, name: string) => [name === 'distance' ? formatDistance(value) : `${value}회`, name === 'distance' ? '거리' : '횟수']}
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
              />
              <Bar dataKey="distance" fill="#059669" radius={[0, 4, 4, 0]} maxBarSize={24} name="거리" />
              <Bar dataKey="count" fill="#f59e0b" radius={[0, 4, 4, 0]} maxBarSize={24} name="횟수" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Weekly Distance Trend (Line) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-indigo-500" />
          <span>주간 거리 추이 (이번 달)</span>
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={weeklyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis tickFormatter={(v) => formatDistance(v)} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip
                formatter={(value: number) => [formatDistance(value), '주간 거리']}
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
              />
              <Line type="monotone" dataKey="distance" stroke="#0e7490" strokeWidth={2.5} dot={{ fill: '#0e7490', strokeWidth: 2, r: 4 }} activeDot={{ r: 6, stroke: '#0e7490', strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

