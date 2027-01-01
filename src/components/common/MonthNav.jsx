import { CaretLeft, CaretRight } from "@phosphor-icons/react";
import { getMonthLabel, getYearMonth } from "../../utils/dateUtils";

// 월 이동 (이번 달 이후로는 이동 불가)
export default function MonthNav({ year, month, onChange }) {
  const now   = getYearMonth();
  const isMax = year > now.year || (year === now.year && month >= now.month);

  const prev = () => month === 1  ? onChange(year - 1, 12) : onChange(year, month - 1);
  const next = () => month === 12 ? onChange(year + 1, 1)  : onChange(year, month + 1);

  return (
    <div className="month-nav">
      <button type="button" className="icon-btn" onClick={prev} aria-label="이전 달">
        <CaretLeft size={18} weight="bold" aria-hidden="true" />
      </button>
      <span className="month-nav-label" aria-live="polite">{getMonthLabel(year, month)}</span>
      <button type="button" className="icon-btn" onClick={next} disabled={isMax} aria-label="다음 달">
        <CaretRight size={18} weight="bold" aria-hidden="true" />
      </button>
    </div>
  );
}
