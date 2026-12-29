// 실행: npm run check
import assert from 'node:assert/strict';
import { layoutWeekBars } from './noteBars.ts';

const note = (start_date, end_date) => ({ id: start_date, start_date, end_date, is_holiday: false, note: '' });
const week = (from) => Array.from({ length: 7 }, (_, i) => new Date(Date.parse(from) + i * 86400000).toISOString().slice(0, 10));
const bars = (from, ...notes) =>
  layoutWeekBars(week(from), notes).map((b) => [b.start, b.span, b.lane, b.isStart, b.isEnd]);

// 한 주 안: 12/28(월) ~ 12/31(목)
assert.deepEqual(bars('2026-12-27', note('2026-12-28', '2026-12-31')), [[1, 4, 0, true, true]]);
// 주를 넘어가면 둘로 나뉜다
const long = note('2026-12-25', '2026-12-29');
assert.deepEqual(bars('2026-12-20', long), [[5, 2, 0, true, false]]);
assert.deepEqual(bars('2026-12-27', long), [[0, 3, 0, false, true]]);
// 겹치면 아래로 쌓이고, 자리가 비면 다시 윗줄을 쓴다
assert.deepEqual(
  bars('2026-12-27', note('2026-12-27', '2026-12-29'), note('2026-12-29', '2026-12-30'), note('2026-12-31', '2027-01-01')),
  [[0, 3, 0, true, true], [2, 2, 1, true, true], [4, 2, 0, true, true]]
);
// 하루짜리는 막대가 아니다
assert.deepEqual(bars('2026-12-27', note('2026-12-28', '2026-12-28')), []);
console.log('note bars ok');
