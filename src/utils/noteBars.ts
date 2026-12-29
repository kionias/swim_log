import type { CalendarNote } from '../types/database';

export interface NoteBar {
  note: CalendarNote;
  start: number; // column 0 (Sun) to 6 (Sat)
  span: number;
  lane: number; // stacking row, 0 = top
  isStart: boolean; // the notice begins in this week, not carried over
  isEnd: boolean;
}

/** Lays out multi-day notices as bars within one week, stacking the ones that overlap. */
export function layoutWeekBars(weekKeys: string[], notes: CalendarNote[]): NoteBar[] {
  const first = weekKeys[0];
  const last = weekKeys[weekKeys.length - 1];
  const bars: NoteBar[] = [];

  notes
    .filter((n) => n.end_date > n.start_date && n.start_date <= last && n.end_date >= first)
    .sort((a, b) => a.start_date.localeCompare(b.start_date) || b.end_date.localeCompare(a.end_date))
    .forEach((note) => {
      const isStart = note.start_date >= first;
      const isEnd = note.end_date <= last;
      const start = isStart ? weekKeys.indexOf(note.start_date) : 0;
      const end = isEnd ? weekKeys.indexOf(note.end_date) : weekKeys.length - 1;
      let lane = 0;
      while (bars.some((b) => b.lane === lane && b.start <= end && start < b.start + b.span)) lane++;
      bars.push({ note, start, span: end - start + 1, lane, isStart, isEnd });
    });

  return bars;
}
