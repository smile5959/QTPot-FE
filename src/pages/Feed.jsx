import { useState, useEffect } from "react";
import { BookOpen } from "@phosphor-icons/react";
import Layout from "../components/common/Layout";
import FeedCard from "../components/attendance/FeedCard";
import EmptyState from "../components/common/EmptyState";
import MonthNav from "../components/common/MonthNav";
import RetryError from "../components/common/RetryError";
import { getFeed, updateAttendanceContent, deleteAttendance }
  from "../api/attendanceApi";
import { useAuth } from "../context/AuthContext";
import { useAttendance } from "../context/AttendanceContext";
import { getDaysInMonth, getTodayString, getYearMonth, toDateString } from "../utils/dateUtils";
import { alertUnlessSessionExpired } from "../utils/errorUtils";

export default function Feed() {
  const { user } = useAuth();
  const { version, notifyChange } = useAttendance();
  const today = getTodayString();
  const now   = getYearMonth();

  // date가 비어 있으면 해당 월 전체
  const [filter,    setFilter]    = useState({ ...now, date: today });
  const [result,    setResult]    = useState({ key: null, items: [], error: false });
  const [retryTick, setRetryTick] = useState(0);

  const { year, month, date } = filter;
  const filterKey = `${year}-${month}-${date}-${retryTick}`;
  const loading   = result.key !== filterKey;

  const isCurrentMonth = year === now.year && month === now.month;
  const firstDay = toDateString(year, month, 1);
  const lastDay  = isCurrentMonth ? today : toDateString(year, month, getDaysInMonth(year, month));

  useEffect(() => {
    let ignore = false; // 그 사이 더 최신 요청이 시작되면 이 응답은 버림
    (date ? getFeed(date) : getFeed(null, year, month))
      .then(res => { if (!ignore) setResult({ key: filterKey, items: res.data, error: false }); })
      .catch(err => {
        if (!ignore && err.response?.status !== 401) setResult({ key: filterKey, items: [], error: true });
      });
    return () => { ignore = true; };
  }, [date, year, month, filterKey, version]);

  const setItems = (update) => setResult(prev => ({ ...prev, items: update(prev.items) }));

  const handleDelete = async (id) => {
    try {
      await deleteAttendance(id);
      setItems(items => items.filter(i => i.id !== id));
      notifyChange();
    } catch (err) {
      alertUnlessSessionExpired(err, "삭제에 실패했습니다. 다시 시도해주세요.");
    }
  };

  const handleEditContent = async (id, content) => {
    await updateAttendanceContent(id, content);
    setItems(items => items.map(i => i.id === id ? { ...i, content } : i));
  };

  return (
    <Layout>
      <div className="feed-column">
        <div className="page-header">
          <h1 className="page-title">큐티 피드</h1>
          <p className="page-subtitle">성도님들의 말씀 묵상을 나눠요</p>
        </div>

        {/* 필터 바 */}
        <div className="filter-bar">
          <MonthNav year={year} month={month}
            onChange={(y, m) => setFilter({ year: y, month: m, date: "" })} />
          <input type="date" className="input" aria-label="날짜로 보기"
            value={date} min={firstDay} max={lastDay}
            onChange={e => setFilter(f => ({ ...f, date: e.target.value }))} />
          <div className="segmented">
            <button type="button" aria-pressed={date === today}
              onClick={() => setFilter({ ...now, date: today })}>오늘</button>
            <button type="button" aria-pressed={!date}
              onClick={() => setFilter(f => ({ ...f, date: "" }))}>{month}월 전체</button>
          </div>
        </div>

        {loading ? (
          <div className="feed-list" role="status" aria-label="피드를 불러오는 중">
            <div className="card skeleton" />
            <div className="card skeleton" />
          </div>
        ) : result.error ? (
          <RetryError message="피드를 불러오지 못했습니다." onRetry={() => setRetryTick(t => t + 1)} />
        ) : result.items.length === 0 ? (
          <EmptyState icon={BookOpen}
            message={date === today ? "아직 오늘 올라온 인증이 없어요. 첫 번째로 나눠보세요."
              : date ? "이 날짜에는 인증이 없어요." : "이 달에는 인증이 없어요."} />
        ) : (
          <div className="feed-list">
            {result.items.map(item => (
              <FeedCard
                key={item.id}
                item={item}
                isMine={item.memberEmail === user?.email}
                onDelete={handleDelete}
                onEditContent={handleEditContent}
              />
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
