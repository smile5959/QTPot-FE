import MonthNav from "../common/MonthNav";
import PotProgress from "./PotProgress";
import RetryError from "../common/RetryError";
import { getDaysInMonth, getFirstDayOfWeek, getTodayString, getYearMonth, toDateString }
  from "../../utils/dateUtils";

// postsByDate: Map<"YYYY-MM-DD", 게시글>
export default function AttendanceCalendar({
  year, month, postsByDate, loading, error, onRetry,
  selectedDate, onSelectDate, onMonthChange,
}) {
  const today          = getTodayString();
  const now            = getYearMonth();
  const isCurrentMonth = year === now.year && month === now.month;
  const totalDays      = getDaysInMonth(year, month);
  const startDay       = getFirstDayOfWeek(year, month);

  return (
    <section className="card card-pad" aria-label="인증 달력">
      <MonthNav year={year} month={month} onChange={onMonthChange} />

      {error ? (
        <RetryError message="달력을 불러오지 못했습니다." onRetry={onRetry} />
      ) : (
        <div className={loading ? "is-loading" : ""} aria-busy={loading}>
          <PotProgress count={postsByDate.size} year={year} month={month} isCurrentMonth={isCurrentMonth} />

          <div className="calendar-days">
            {["일","월","화","수","목","금","토"].map(d => (
              <div key={d} className="calendar-day-label" aria-hidden="true">{d}</div>
            ))}

            {Array.from({ length: totalDays }, (_, i) => i + 1).map(day => {
              const date     = toDateString(year, month, day);
              const attended = postsByDate.has(date);
              return (
                <button
                  key={day}
                  type="button"
                  className={`calendar-day${attended ? " attended" : ""}${date === today ? " today" : ""}`}
                  style={day === 1 ? { gridColumnStart: startDay + 1 } : undefined}
                  disabled={date > today}
                  aria-pressed={date === selectedDate}
                  aria-current={date === today ? "date" : undefined}
                  aria-label={`${month}월 ${day}일${attended ? ", 인증함" : ""}`}
                  onClick={() => onSelectDate(date)}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
