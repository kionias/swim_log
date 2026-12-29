import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { 
  Plus, 
  Trash2, 
  ArrowLeft, 
  Save, 
  Gauge, 
  Clock, 
  BookOpen, 
  Sparkles,
  Loader2,
  ChevronUp,
  ChevronDown
} from 'lucide-react';
import { workoutService, uploadOgImage } from '../services/workoutService';
import { Pool, ClassInfo } from '../types/database';
import { EQUIPMENT } from '../components/WorkoutCard/EquipmentBadges';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { calculateTotalDistance, formatDistance } from '../utils/distance';
import { formatDateKey, getKoreanDayOfWeek } from '../utils/date';
import { getRandomQuote } from '../utils/quotes';
import { toJpeg } from 'html-to-image';
import html2canvas from 'html2canvas';

interface SetFormState {
  sequence: number;
  content: string;
  distance: number;
  uses_fins: boolean;
  uses_snorkel: boolean;
}

/** 그 요일에 열리는 수업(예: 월 → 월수금). 없으면 '' = 자유수영 */
const classIdForDate = (date: string, classes: ClassInfo[]) =>
  (date &&
    classes.find(
      (c) => c.is_active && c.days.replace(/요일/g, '').includes(getKoreanDayOfWeek(date, true))
    )?.id) ||
  '';

export const WorkoutEditor: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const isEdit = Boolean(id);
  const today = new Date();
  const defaultDate = searchParams.get('date') || formatDateKey(today.getFullYear(), today.getMonth() + 1, today.getDate());

  const [workoutDate, setWorkoutDate] = useState(defaultDate);
  const [poolId, setPoolId] = useState('');
  const [classId, setClassId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [memo, setMemo] = useState('');
  const [quote, setQuote] = useState('');
  const [sets, setSets] = useState<SetFormState[]>([
    { sequence: 1, content: '웜업 자유형', distance: 200, uses_fins: false, uses_snorkel: false }
  ]);

  const [pools, setPools] = useState<Pool[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const hiddenImageRef = useRef<HTMLDivElement>(null);
  const classPicked = useRef(false); // stop auto-selecting once the user chooses a class

  useEffect(() => {
    if (!isAdmin) {
      navigate('/admin/login');
      return;
    }

    Promise.all([
      workoutService.getPools(),
      workoutService.getClasses(),
      isEdit && id ? workoutService.getAllWorkouts() : Promise.resolve([])
    ]).then(([pList, cList, allWorkouts]) => {
      setPools(pList);
      setClasses(cList);

      if (pList.length > 0 && !poolId) {
        setPoolId(pList[0].id);
      }

      if (isEdit && id) {
        const target = allWorkouts.find(w => w.id === id);
        if (target) {
          setWorkoutDate(target.workout_date);
          setPoolId(target.pool_id);
          setClassId(target.class_id || '');
          setDurationMinutes(target.duration_minutes);
          setMemo(target.memo || '');
          setQuote(target.quote || '');
          if (target.sets && target.sets.length > 0) {
            setSets(target.sets.map((s, idx) => ({
              sequence: s.sequence || idx + 1,
              content: s.description || '',
              distance: s.distance,
              uses_fins: Boolean(s.uses_fins),
              uses_snorkel: Boolean(s.uses_snorkel),
            })));
          }
        }
      } else {
        setClassId(classIdForDate(workoutDate, cList));
        setQuote(getRandomQuote());
      }
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, [id, isAdmin]);

  // Dynamic Sets management
  const handleAddSet = () => {
    setSets(prev => [
      ...prev,
      {
        sequence: prev.length + 1,
        content: '',
        distance: 200,
        uses_fins: false,
        uses_snorkel: false,
      }
    ]);
  };

  const handleRemoveSet = (index: number) => {
    if (sets.length <= 1) {
      toast.error('최소 1개의 세트가 필요합니다.');
      return;
    }
    setSets(prev => prev.filter((_, i) => i !== index).map((s, i) => ({ ...s, sequence: i + 1 })));
  };

  const handleMoveSetUp = (index: number) => {
    if (index === 0) return;
    setSets(prev => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[index - 1];
      next[index - 1] = temp;
      return next.map((s, i) => ({ ...s, sequence: i + 1 }));
    });
  };

  const handleMoveSetDown = (index: number) => {
    if (index === sets.length - 1) return;
    setSets(prev => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[index + 1];
      next[index + 1] = temp;
      return next.map((s, i) => ({ ...s, sequence: i + 1 }));
    });
  };

  const handleSetChange = (index: number, field: keyof SetFormState, value: any) => {
    setSets(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  // Automatic distance calculation
  const totalDistance = calculateTotalDistance(sets);

  /**
   * Renders the hidden OG card to JPEG (about 1/10 of the PNG size), uploads to Supabase Storage,
   * and returns the public URL (or null on failure).
   */
  const generateAndUploadOgImage = async (dateStr: string): Promise<string | null> => {
    if (!hiddenImageRef.current) return null;
    try {
      // Wait for fonts to settle
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }

      let dataUrl = '';
      try {
        dataUrl = await toJpeg(hiddenImageRef.current, {
          quality: 0.85,
          pixelRatio: 1,
          width: 1200,
          height: 630,
        });
      } catch (err) {
        console.warn('toJpeg failed, falling back to html2canvas', err);
      }

      // If toJpeg failed or returned empty/too small, fallback to html2canvas
      if (!dataUrl || dataUrl.length < 1000) {
        const canvas = await html2canvas(hiddenImageRef.current, {
          scale: 1,
          useCORS: true,
          allowTaint: false,
          width: 1200,
          height: 630,
          backgroundColor: '#041726',
          logging: false,
        });
        dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      }

      const publicUrl = await uploadOgImage(dateStr, dataUrl);
      return publicUrl;
    } catch (err) {
      console.error('OG image generation failed:', err);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poolId) {
      toast.error('수영장을 선택해주세요.');
      return;
    }

    try {
      setSaving(true);

      // 1. Generate OG image and upload
      const ogImageUrl = await generateAndUploadOgImage(workoutDate);

      // 2. Save workout (with og_image_url if upload succeeded)
      await workoutService.saveWorkout(
        {
          id: isEdit ? id : undefined,
          pool_id: poolId,
          class_id: classId || null,
          workout_date: workoutDate,
          duration_minutes: durationMinutes,
          memo,
          quote: quote || getRandomQuote(),
          og_image_url: ogImageUrl,
        },
        sets.map((set) => ({
          sequence: set.sequence,
          distance: set.distance,
          description: set.content,
          uses_fins: set.uses_fins,
          uses_snorkel: set.uses_snorkel,
        }))
      );

      toast.success('운동 기록을 저장했습니다.');
      navigate(`/workouts/${workoutDate}`);
    } catch (err) {
      console.error(err);
      toast.error('저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-16 flex flex-col items-center justify-center text-slate-400 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-ocean-600" />
        <span className="text-sm font-semibold">데이터를 불러오는 중...</span>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in pb-8">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-600 hover:text-slate-900 transition px-3 py-2 rounded-xl bg-white border border-slate-200"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>대시보드로 돌아가기</span>
        </Link>
        <h1 className="text-lg font-black text-slate-900">
          {isEdit ? '운동 기록 수정' : '새 수영 운동 기록'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Main Info Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          <h2 className="text-sm font-bold text-slate-800 border-b border-slate-100 pb-3 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-ocean-600" />
            <span>기본 운동 정보</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                운동 날짜 *
              </label>
              <input
                type="date"
                required
                value={workoutDate}
                onChange={(e) => {
                  setWorkoutDate(e.target.value);
                  if (!isEdit && !classPicked.current) setClassId(classIdForDate(e.target.value, classes));
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
              />
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                운동 시간 (분) *
              </label>
              <div className="relative">
                <Clock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="number"
                  required
                  min="1"
                  max="300"
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                수영장 *
              </label>
              <select
                value={poolId}
                onChange={(e) => setPoolId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
              >
                {pools.map(p => (
                  <option key={p.id} value={p.id}>{p.name} ({p.length}m)</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">
                수업 선택 (선택사항)
              </label>
              <select
                value={classId}
                onChange={(e) => {
                  classPicked.current = true;
                  setClassId(e.target.value);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
              >
                <option value="">자유수영 (수업 없음)</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.days})</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">
              운동 메모 / 피드백
            </label>
            <textarea
              rows={2}
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              placeholder="예: 킥 판 잡고 발차기 중심 훈련, 인터벌 페이스 유지..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500 resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-ocean-600" />
                <span>오늘의 수영 한마디 (리포트용)</span>
              </span>
              <button
                type="button"
                onClick={() => setQuote(getRandomQuote())}
                className="text-xs text-ocean-600 hover:underline font-semibold"
              >
                랜덤 새로고침
              </button>
            </label>
            <input
              type="text"
              value={quote}
              onChange={(e) => setQuote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500"
            />
          </div>
        </div>

        {/* Dynamic Sets Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Gauge className="w-4 h-4 text-ocean-600" />
              <span>운동 세트 설정</span>
            </h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-medium">자동 합산:</span>
              <span className="text-sm font-black text-ocean-600 bg-ocean-50 px-2.5 py-1 rounded-lg">
                {formatDistance(totalDistance)}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {sets.map((set, index) => (
              <div
                key={index}
                className="p-3 sm:p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-black text-slate-500">
                    SET {String(set.sequence).padStart(2, '0')}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMoveSetUp(index)}
                      disabled={index === 0}
                      className="p-1 text-slate-400 hover:text-ocean-600 hover:bg-ocean-50 rounded-lg transition disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                      title="위로 이동"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveSetDown(index)}
                      disabled={index === sets.length - 1}
                      className="p-1 text-slate-400 hover:text-ocean-600 hover:bg-ocean-50 rounded-lg transition disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-slate-400"
                      title="아래로 이동"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSet(index)}
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition ml-1"
                      title="세트 삭제"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-semibold text-slate-500 mb-0.5">
                      운동 내용
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="예: 자유형 캐치 드릴 4바퀴"
                      value={set.content}
                      onChange={(e) => handleSetChange(index, 'content', e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs bg-white"
                    />
                  </div>

                  <div className="sm:col-span-1">
                    <label className="block text-xs font-semibold text-slate-500 mb-0.5">
                      거리 (m) *
                    </label>
                    <input
                      type="number"
                      required
                      step="25"
                      min="25"
                      value={set.distance}
                      onChange={(e) => handleSetChange(index, 'distance', Number(e.target.value))}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 text-xs font-black text-ocean-800 bg-white"
                    />
                  </div>

                </div>

                <div className="flex gap-5">
                  {EQUIPMENT.map(({ field, label, Icon }) => (
                    <label key={field} className="flex cursor-pointer items-center gap-2 py-1.5 text-sm font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={set[field]}
                        onChange={(e) => handleSetChange(index, field, e.target.checked)}
                        className="h-4 w-4 accent-ocean-600"
                      />
                      <Icon className="h-4 w-4 text-ocean-600" />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleAddSet}
            className="w-full py-2.5 rounded-xl border-2 border-dashed border-slate-200 hover:border-ocean-400 hover:bg-ocean-50 text-sm font-bold text-slate-600 hover:text-ocean-700 transition flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>운동 세트 추가</span>
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <Link
            to="/admin"
            className="flex-1 py-3 px-4 rounded-xl border border-slate-200 bg-white text-center text-sm font-bold text-slate-600 hover:bg-slate-100 transition"
          >
            취소
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="flex-[2] py-3 px-4 rounded-xl bg-ocean-600 hover:bg-ocean-700 text-white text-sm font-bold shadow-md shadow-ocean-600/25 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>저장 중...</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>{isEdit ? '수정 내용 저장' : '운동 기록 등록하기'}</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* ─── Hidden Off-screen Wrapper for OG Image generation ─── */}
      <div
        style={{
          position: 'fixed',
          left: '-9999px',
          top: '0',
          width: '1200px',
          height: '630px',
          overflow: 'hidden',
          pointerEvents: 'none',
          opacity: 0,
          zIndex: -999,
        }}
      >
        <div
          ref={hiddenImageRef}
          style={{
            position: 'relative',
            width: '1200px',
            height: '630px',
            overflow: 'hidden',
            backgroundColor: '#041726',
            backgroundImage: "url('/image/og_card_bg.webp')",
            backgroundPosition: 'center',
            backgroundSize: 'cover',
            fontFamily: "Pretendard, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          }}
        >
          {/* Dark gradient overlay */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(135deg, rgba(4, 23, 38, 0.92) 0%, rgba(8, 47, 73, 0.84) 50%, rgba(4, 23, 38, 0.94) 100%)',
            }}
          />

          {/* Centered Total Workout Distance Content */}
          <div
            style={{
              position: 'relative',
              zIndex: 10,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              textAlign: 'center',
              padding: '0 48px',
            }}
          >
            {/* Top pill: SWIM LOG · Date */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '12px',
                padding: '8px 24px',
                borderRadius: '9999px',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.15)',
                marginBottom: '32px',
              }}
            >
              <span
                style={{
                  fontSize: '15px',
                  fontWeight: 900,
                  letterSpacing: '0.22em',
                  color: '#67e8f9',
                }}
              >
                SWIM LOG
              </span>
              <span style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: '14px' }}>|</span>
              <span
                style={{
                  fontSize: '17px',
                  fontWeight: 700,
                  color: 'rgba(255, 255, 255, 0.85)',
                  letterSpacing: '0.04em',
                }}
              >
                {workoutDate}
              </span>
            </div>

            {/* Label: 오늘의 총 운동 거리 */}
            <p
              style={{
                fontSize: '32px',
                fontWeight: 800,
                color: '#93c5fd',
                letterSpacing: '-0.02em',
                margin: '0 0 20px 0',
              }}
            >
              오늘의 총 운동 거리
            </p>

            {/* Hero Number: Total Distance */}
            <p
              style={{
                fontSize: '128px',
                fontWeight: 900,
                color: '#ffffff',
                letterSpacing: '-3px',
                lineHeight: 1,
                margin: 0,
                textShadow: '0 8px 36px rgba(0, 0, 0, 0.45)',
              }}
            >
              {formatDistance(totalDistance)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
