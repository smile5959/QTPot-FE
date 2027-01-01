// 현재 연도·월 반환
export function getYearMonth(date = new Date()) {
  return {
    year:  date.getFullYear(),
    month: date.getMonth() + 1,
  };
}

// 연·월·일 → "YYYY-MM-DD"
export function toDateString(year, month, day) {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// 오늘 날짜 "YYYY-MM-DD" 문자열
export function getTodayString(date = new Date()) {
  return toDateString(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

// 한국어 월 레이블  예) "2025년 3월"
export function getMonthLabel(year, month) {
  return `${year}년 ${month}월`;
}

// 한국어 날짜 레이블  예) "2025-03-09" → "3월 9일 (일)"
export function getDateLabel(dateString) {
  const [y, m, d] = dateString.split("-").map(Number);
  const weekday = "일월화수목금토"[new Date(y, m - 1, d).getDay()];
  return `${m}월 ${d}일 (${weekday})`;
}

// 해당 월의 총 일수
export function getDaysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

// 해당 월 1일의 요일 (0=일 ~ 6=토)
// 달력 그리드 앞 빈칸 계산에 사용
export function getFirstDayOfWeek(year, month) {
  return new Date(year, month - 1, 1).getDay();
}
