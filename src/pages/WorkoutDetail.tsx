import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { 
  ArrowLeft, 
  Share2, 
  Download,
  PlusCircle, 
  Calendar as CalendarIcon, 
  Waves,
  Loader2 
} from 'lucide-react';
import { workoutService } from '../services/workoutService';
import { WorkoutWithDetails } from '../types/database';
import { formatKoreanDate } from '../utils/date';
import { formatDistance } from '../utils/distance';
import { WorkoutCard } from '../components/WorkoutCard/WorkoutCard';
import { ReportModal } from '../components/Report/ReportModal';
import { SEOHead } from '../components/SEOHead';
import { toast } from 'sonner';
import { useConfirmDelete } from '../components/ui/ConfirmDelete';
import { useAuth } from '../context/AuthContext';


export const WorkoutDetail: React.FC = () => {
  const { date } = useParams<{ date: string }>();
  const { isAdmin } = useAuth();
  const confirmDelete = useConfirmDelete();
  const location = useLocation();
  // Back to the month/filter the user came from; direct visits go to this record's month.
  const backTo = `/${location.state?.from ?? `?month=${date?.slice(0, 7)}`}`;

  const [workouts, setWorkouts] = useState<WorkoutWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isDirectDownloadOpen, setIsDirectDownloadOpen] = useState(false);

  const loadData = () => {
    if (!date) return;
    setLoading(true);
    workoutService.getWorkoutsByDate(date)
      .then((data) => {
        setWorkouts(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();
  }, [date]);

  const handleDeleteWorkout = async (id: string) => {
    if (!(await confirmDelete('운동 기록을 삭제할까요?', '세트 기록까지 함께 삭제되며 되돌릴 수 없습니다.'))) return;
    try {
      await workoutService.deleteWorkout(id);
      toast.success('운동 기록을 삭제했습니다.');
      loadData();
    } catch (err) {
      toast.error('삭제 중 오류가 발생했습니다.');
    }
  };

  if (!date) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-500 mb-4">잘못된 접근입니다.</p>
        <Link to="/" className="px-4 py-2 bg-ocean-600 text-white rounded-xl text-sm font-bold">
          캘린더로 돌아가기
        </Link>
      </div>
    );
  }

  const totalDistance = workouts.reduce((sum, w) => sum + (w.total_distance || 0), 0);
  const totalSets = workouts.reduce((sum, w) => sum + (w.sets?.length || 0), 0);
  const formattedDate = formatKoreanDate(date, true);

  // Priority: 1. Created og_image_url from workout on this date, 2. Default og image
  const workoutOgImage = workouts.find((w) => Boolean(w.og_image_url))?.og_image_url;

  const ogImageUrl = workoutOgImage || '/image/og_tag_image_01.png';

  const seoTitle = workouts.length > 0
    ? `${formattedDate} 수영 기록 — 총 거리 ${formatDistance(totalDistance)}, ${totalSets}개 세트 완료 | SWIM LOG`
    : `${formattedDate} 수영 기록 — 오늘의 운동을 기록하세요 | SWIM LOG`;

  const seoDescription = workouts.length > 0
    ? `${formattedDate} 수영 운동 기록: 총 거리 ${formatDistance(totalDistance)}, ${totalSets}개 세트 완료. 오늘의 수영 기록을 확인하고 운동 리포트 카드를 공유해 보세요. SWIM LOG에서 상세 기록을 확인하세요.`
    : `${formattedDate} 수영 운동 상세 기록입니다. 오늘의 운동을 기록하고, 총 거리와 세트 정보를 확인해 보세요. SWIM LOG에서 운동 기록을 관리할 수 있습니다.`;

  return (
    <div className="space-y-6 animate-fade-in">
      <SEOHead
        title={seoTitle}
        description={seoDescription}
        image={ogImageUrl}
        type="article"
      />
      {/* Top navigation & action bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={backTo}
          className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-bold text-slate-600 hover:text-ocean-700 transition px-3 py-2 rounded-xl bg-white border border-slate-200 shadow-2xs hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>운동기록</span>
        </Link>

        <div className="flex items-center gap-2">
          {workouts.length > 0 && (
            <>
              <button
                onClick={() => setIsDirectDownloadOpen(true)}
                disabled={isDirectDownloadOpen}
                className="disabled:opacity-60 whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl border border-ocean-200 bg-ocean-50 px-3.5 py-2 text-sm font-bold text-ocean-700 transition hover:bg-ocean-100"
              >
                {isDirectDownloadOpen ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>{isDirectDownloadOpen ? '저장 중...' : 'PNG 저장'}</span>
              </button>
              <button
                onClick={() => setIsReportOpen(true)}
                className="whitespace-nowrap inline-flex items-center gap-1.5 rounded-xl bg-ocean-600 px-3.5 py-2 text-sm font-bold text-white shadow-md shadow-ocean-600/20 transition hover:bg-ocean-700"
              >
                <Share2 className="w-4 h-4" />
                <span>리포트 카드</span>
              </button>
            </>
          )}

          {isAdmin && (
            <Link
              to={`/admin/workouts/new?date=${date}`}
              className="inline-flex items-center gap-1 text-sm font-bold text-ocean-700 bg-ocean-50 border border-ocean-200 hover:bg-ocean-100 px-3 py-2 rounded-xl transition"
            >
              <PlusCircle className="w-4 h-4" />
              <span className="sr-only sm:not-sr-only">이 날짜에 추가</span>
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 flex flex-col items-center justify-center text-slate-400 gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-ocean-600" />
          <span className="text-sm font-semibold">운동 정보를 불러오는 중...</span>
        </div>
      ) : workouts.length === 0 ? (
        /* Empty State */
        <div className="rounded-2xl border border-slate-200/80 bg-white p-10 text-center shadow-xs sm:p-16">
          <div className="w-16 h-16 rounded-2xl bg-ocean-50 text-ocean-500 mx-auto flex items-center justify-center mb-4">
            <Waves className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-bold text-slate-800 mb-1">
            {formatKoreanDate(date, true)}
          </h2>
          <p className="text-sm text-slate-500 mb-6">
            등록된 수영 운동 기록이 없습니다.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link
              to={backTo}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition"
            >
              운동기록으로 이동
            </Link>
            {isAdmin && (
              <Link
                to={`/admin/workouts/new?date=${date}`}
                className="px-4 py-2.5 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white text-sm font-bold transition shadow-md shadow-ocean-600/20"
              >
                운동 기록 추가하기
              </Link>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Daily Total Distance Highlight Banner */}
          <div
            className="relative overflow-hidden rounded-2xl bg-ocean-700 bg-[length:200%] bg-[position:85%_93%] p-6 text-white shadow-lg shadow-ocean-900/10 sm:bg-cover sm:bg-[position:center_90%] sm:p-8"
            // Same crop as the home banner: lane rope and water at the bottom of the photo
            style={{ backgroundImage: "url('/image/background_01.webp')" }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-ocean-700/95 via-ocean-600/80 to-ocean-600/30 sm:via-ocean-600/70 sm:to-transparent" />
            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-cyan-50 text-sm font-bold mb-1.5">
                  <CalendarIcon className="w-4 h-4" />
                  <span>{formatKoreanDate(date, true)}</span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                  총 수영 거리
                </h1>
                <p className="text-sm font-semibold text-white/90 mt-1">
                  총 {totalSets}개의 운동 세트 완료
                </p>
              </div>

              <div className="bg-white/95 rounded-2xl px-6 py-4 text-center sm:text-right shadow-inner">
                <span className="text-xs uppercase font-bold tracking-widest text-slate-500 block">
                  TOTAL DISTANCE
                </span>
                <span className="text-3xl sm:text-4xl font-black tracking-tight text-ocean-700">
                  {formatDistance(totalDistance)}
                </span>
              </div>
            </div>
          </div>

          {/* List of workout cards on this date */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-800">
                상세 운동 목록 ({workouts.length}건)
              </h3>
            </div>

            {workouts.map((workout) => (
              <WorkoutCard
                key={workout.id}
                workout={workout}
                isAdmin={isAdmin}
                onDelete={handleDeleteWorkout}
              />
            ))}

            {/* Created OG Image Card (Dev mode only) */}
            {import.meta.env.DEV && workoutOgImage && (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Share2 className="w-3.5 h-3.5 text-ocean-600" />
                    <span>공유용 OG 카드 이미지 (개발 모드 전용)</span>
                  </h4>
                  <a
                    href={workoutOgImage}
                    download={`SWIM_LOG_OG_${date}`}
                    className="inline-flex items-center gap-1 text-xs font-bold text-ocean-600 hover:text-ocean-700 transition"
                  >
                    <Download className="w-3 h-3" />
                    <span>이미지 저장</span>
                  </a>
                </div>
                <div className="overflow-hidden rounded-xl border border-slate-200 shadow-inner bg-slate-900 flex items-center justify-center">
                  <img
                    src={workoutOgImage}
                    alt={`${formattedDate} 수영 기록 OG 이미지`}
                    className="w-full h-auto aspect-[1200/630] object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Shareable PNG Report Modal */}
      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        dateStr={date}
        workouts={workouts}
      />
      <ReportModal
        isOpen={isDirectDownloadOpen}
        onClose={() => setIsDirectDownloadOpen(false)}
        dateStr={date}
        workouts={workouts}
        downloadOnly
      />
    </div>
  );
};
