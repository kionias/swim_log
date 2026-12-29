import React, { useEffect, useState } from 'react';
import { Edit2, Loader2, Megaphone, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { workoutService } from '../../services/workoutService';
import { CalendarNote } from '../../types/database';
import { formatKoreanDate } from '../../utils/date';
import { useConfirmDelete } from '../ui/ConfirmDelete';

const EMPTY = { id: undefined as string | undefined, start_date: '', end_date: '', is_holiday: false, note: '' };
const INPUT =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500';
const LABEL = 'mb-1 block text-sm font-bold text-slate-700';

export const CalendarNotesPanel: React.FC = () => {
  const confirmDelete = useConfirmDelete();
  const [notes, setNotes] = useState<CalendarNote[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = () =>
    workoutService
      .getCalendarNotes()
      .then((list) => {
        setNotes(list);
        setStatus('ready');
      })
      .catch((err) => {
        console.error(err);
        setStatus('error');
      });

  useEffect(() => {
    void load();
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const note = form.note.trim();
    if (!note) {
      toast.error('내용을 입력해주세요.');
      return;
    }
    setSaving(true);
    try {
      await workoutService.saveCalendarNote({ ...form, note, end_date: form.end_date || form.start_date });
      toast.success('저장했습니다. 달력에 표시됩니다.');
      setForm(EMPTY);
      await load();
    } catch (err) {
      console.error(err);
      toast.error('공지 저장 중 오류가 발생했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: CalendarNote) => {
    if (!(await confirmDelete('공지를 삭제할까요?', `'${item.note}' 표시가 달력에서 사라집니다.`))) return;
    try {
      await workoutService.deleteCalendarNote(item.id);
      toast.success('공지를 삭제했습니다.');
      if (form.id === item.id) setForm(EMPTY);
      await load();
    } catch (err) {
      console.error(err);
      toast.error('공지 삭제 중 오류가 발생했습니다.');
    }
  };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5">
      <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800">
        <Megaphone className="h-4 w-4 text-ocean-600" />
        <span>{form.id ? '공지·휴일 수정' : '공지·휴일 등록'}</span>
      </h2>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="note-start" className={LABEL}>시작일 *</label>
          <input
            id="note-start"
            type="date"
            required
            value={form.start_date}
            onChange={(e) => setForm({ ...form, start_date: e.target.value })}
            className={INPUT}
          />
        </div>
        <div>
          <label htmlFor="note-end" className={LABEL}>종료일 (하루면 비워두세요)</label>
          <input
            id="note-end"
            type="date"
            min={form.start_date}
            value={form.end_date}
            onChange={(e) => setForm({ ...form, end_date: e.target.value })}
            className={INPUT}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="note-text" className={LABEL}>내용 *</label>
          <input
            id="note-text"
            type="text"
            required
            maxLength={30}
            placeholder="예: 재등록 기간, 수영장 공사"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            className={INPUT}
          />
        </div>
        <label className="flex cursor-pointer items-center gap-2 py-1.5 text-sm font-bold text-slate-700">
          <input
            type="checkbox"
            checked={form.is_holiday}
            onChange={(e) => setForm({ ...form, is_holiday: e.target.checked })}
            className="h-4 w-4 accent-ocean-600"
          />
          휴일로 표시 (날짜를 빨간색으로)
        </label>
        <div className="flex justify-end gap-2">
          {form.id && (
            <button
              type="button"
              onClick={() => setForm(EMPTY)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-600"
            >
              취소
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-ocean-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-ocean-700 disabled:opacity-50"
          >
            {form.id ? '수정 저장' : '등록하기'}
          </button>
        </div>
      </form>

      <div className="divide-y divide-slate-100 border-t border-slate-200">
        {status === 'loading' && <Loader2 className="mx-auto my-6 h-6 w-6 animate-spin text-ocean-600" />}
        {status === 'error' && (
          <p role="alert" className="py-6 text-center text-sm font-semibold text-rose-700">
            공지 목록을 불러오지 못했습니다. DB에 calendar_notes 테이블이 있는지 확인해주세요.
          </p>
        )}
        {status === 'ready' && notes.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-500">등록된 공지나 휴일이 없습니다.</p>
        )}
        {notes.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className={`break-words text-sm font-bold ${item.is_holiday ? 'text-rose-600' : 'text-slate-800'}`}>
                {item.note}
                {item.is_holiday && (
                  <span className="ml-2 rounded-lg bg-rose-50 px-1.5 py-0.5 text-xs font-bold text-rose-700">휴일</span>
                )}
              </p>
              <p className="mt-0.5 text-sm text-slate-500">
                {formatKoreanDate(item.start_date)}
                {item.end_date !== item.start_date && ` ~ ${formatKoreanDate(item.end_date)}`}
              </p>
            </div>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                aria-label={`${item.note} 수정`}
                onClick={() => setForm({ ...EMPTY, ...item })}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-ocean-50 hover:text-ocean-600"
              >
                <Edit2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label={`${item.note} 삭제`}
                onClick={() => handleDelete(item)}
                className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
