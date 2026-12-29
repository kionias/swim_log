// 음력 공휴일의 양력 날짜: [설날, 부처님오신날, 추석]
// shortcut: lunar dates are listed through 2035, add rows when the calendar goes past that.
const LUNAR: Record<number, [string, string, string]> = {
  2025: ['01-29', '05-05', '10-06'],
  2026: ['02-17', '05-24', '09-25'],
  2027: ['02-07', '05-13', '09-15'],
  2028: ['01-27', '05-02', '10-03'],
  2029: ['02-13', '05-20', '09-22'],
  2030: ['02-03', '05-09', '09-12'],
  2031: ['01-23', '05-28', '10-01'],
  2032: ['02-11', '05-16', '09-19'],
  2033: ['01-31', '05-06', '09-08'],
  2034: ['02-19', '05-25', '09-27'],
  2035: ['02-08', '05-15', '09-16'],
};

// 선거일·임시공휴일은 규칙이 없으므로 지정될 때마다 여기에 추가한다.
const ONE_OFF: Record<string, string> = {
  '2025-01-27': '임시공휴일',
  '2025-06-03': '대통령선거',
  '2026-06-03': '지방선거',
  '2028-04-12': '국회의원선거',
};

const addDays = (key: string, n: number) =>
  new Date(Date.parse(key) + n * 86400000).toISOString().slice(0, 10);
const dayOfWeek = (key: string) => new Date(key).getUTCDay();

const cache: Record<number, Record<string, string>> = {};

/** 해당 연도의 대한민국 공휴일(대체공휴일 포함): { 'YYYY-MM-DD': 이름 } */
export function getHolidays(year: number): Record<string, string> {
  if (cache[year]) return cache[year];

  const names: Record<string, string> = {};
  const needsSubstitute: string[] = [];
  // 대체공휴일 조건: 'weekend' 토·일, 'sunday' 일요일만(설날·추석), 'none' 없음. 다른 공휴일과 겹쳐도 발생.
  const add = (key: string, name: string, substitute: 'weekend' | 'sunday' | 'none') => {
    const dow = dayOfWeek(key);
    if (
      substitute !== 'none' &&
      (names[key] || dow === 0 || (dow === 6 && substitute === 'weekend'))
    ) {
      needsSubstitute.push(key);
    }
    names[key] = names[key] ? `${names[key]}·${name}` : name;
  };

  add(`${year}-01-01`, '신정', 'none');
  add(`${year}-03-01`, '삼일절', 'weekend');
  if (year >= 2026) add(`${year}-05-01`, '노동절', 'weekend');
  add(`${year}-05-05`, '어린이날', 'weekend');
  add(`${year}-06-06`, '현충일', 'none');
  if (year >= 2026) add(`${year}-07-17`, '제헌절', 'weekend');
  add(`${year}-08-15`, '광복절', 'weekend');
  add(`${year}-10-03`, '개천절', 'weekend');
  add(`${year}-10-09`, '한글날', 'weekend');
  add(`${year}-12-25`, '성탄절', 'weekend');

  if (LUNAR[year]) {
    const [seollal, buddha, chuseok] = LUNAR[year].map((md) => `${year}-${md}`);
    add(buddha, '부처님오신날', 'weekend');
    for (const [key, name] of [[seollal, '설날'], [chuseok, '추석']]) {
      add(addDays(key, -1), `${name} 연휴`, 'sunday');
      add(key, name, 'sunday');
      add(addDays(key, 1), `${name} 연휴`, 'sunday');
    }
  }
  for (const key in ONE_OFF) {
    if (key.startsWith(`${year}-`)) add(key, ONE_OFF[key], 'none');
  }

  for (const key of needsSubstitute.sort()) {
    let next = addDays(key, 1);
    while (names[next] || dayOfWeek(next) === 0 || dayOfWeek(next) === 6) next = addDays(next, 1);
    names[next] = '대체공휴일';
  }

  return (cache[year] = names);
}
