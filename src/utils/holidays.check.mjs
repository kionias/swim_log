// 실행: npm run check
import assert from 'node:assert/strict';
import { getHolidays } from './holidays.ts';

const substitutes = (year) =>
  Object.entries(getHolidays(year)).filter(([, n]) => n === '대체공휴일').map(([k]) => k.slice(5)).sort();

// 2027: 한국천문연구원 월력요항과 대조
assert.deepEqual(substitutes(2027), ['02-09', '05-03', '07-19', '08-16', '10-04', '10-11', '12-27']);
assert.equal(getHolidays(2027)['2027-06-07'], undefined); // 현충일은 대체공휴일 없음
// 2026: 삼일절(일), 부처님오신날(일), 광복절(토), 개천절(토). 추석 연휴 토요일은 대상 아님
assert.deepEqual(substitutes(2026), ['03-02', '05-25', '08-17', '10-05']);
// 2025: 어린이날·부처님오신날 겹침, 추석 연휴 일요일
assert.deepEqual(substitutes(2025), ['03-03', '05-06', '10-08']);
assert.equal(getHolidays(2025)['2025-07-17'], undefined); // 제헌절은 2026년부터
assert.equal(getHolidays(2026)['2026-07-17'], '제헌절');
console.log('holidays ok');
