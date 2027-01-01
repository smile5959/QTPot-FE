import { useState, useEffect, useMemo, useRef } from "react";
import { BookOpen, CalendarBlank } from "@phosphor-icons/react";
import Layout from "../components/common/Layout";
import EmptyState from "../components/common/EmptyState";
import UploadCard from "../components/attendance/UploadCard";
import AttendanceCalendar from "../components/attendance/AttendanceCalendar";
import FeedCard from "../components/attendance/FeedCard";
import { useAuth } from "../context/AuthContext";
import { useAttendance } from "../context/AttendanceContext";
import { getDateLabel, getTodayString, getYearMonth } from "../utils/dateUtils";
import { alertUnlessSessionExpired } from "../utils/errorUtils";
import { getMyAttendance, getMyAllAttendance, deleteAttendance, updateAttendanceContent }
  from "../api/attendanceApi";

export default function Dashboard() {
  const { user } = useAuth();
  const { doneToday, version, notifyChange } = useAttendance();
  const today = getTodayString();

  const [view,         setView]         = useState(getYearMonth);
  const [selectedDate, setSelectedDate] = useState(today); // 달력에서 고른 날짜 (없으면 null)
  const [uploadedDate, setUploadedDate] = useState(null);  // 방금 인증을 올린 날짜

  // 보고 있는 달의 내 인증
  const [monthData, setMonthData] = useState({ key: null, posts: [], error: false });
  const [retryTick, setRetryTick] = useState(0);
  const monthKey = `${view.year}-${view.month}`;
  const loading  = monthData.key !== monthKey;

  // 전체 기록 (펼쳤을 때만 불러옴)
  const [allPosts,   setAllPosts]   = useState(null);
  const [allLoading, setAllLoading] = useState(false);

  const panelRef = useRef(null);

  useEffect(() => {
    let ignore = false;
    getMyAttendance(view.year, view.month)
      .then(res => { if (!ignore) setMonthData({ key: monthKey, posts: res.data, error: false }); })
      .catch(err => {
        if (!ignore && err.response?.status !== 401) setMonthData({ key: monthKey, posts: [], error: true });
      });
    return () => { ignore = true; };
  }, [view, monthKey, version, retryTick]);

  const postsByDate = useMemo(
    () => new Map(loading ? [] : monthData.posts.map(p => [p.createdDate, p])),
    [loading, monthData.posts]
  );
  const selectedPost = selectedDate ? postsByDate.get(selectedDate) : null;

  const handleMonthChange = (year, month) => {
    const now = getYearMonth();
    setView({ year, month });
    setSelectedDate(year === now.year && month === now.month ? today : null);
  };

  const handleSelectDate = (date) => {
    setSelectedDate(date);
    // 모바일에서는 기록이 달력 아래에 있으므로 보이는 위치로 옮겨줌
    if (window.matchMedia("(max-width: 860px)").matches) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      requestAnimationFrame(() =>
        panelRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
    }
  };

  const loadAll = async () => {
    setAllLoading(true);
    try {
      const res = await getMyAllAttendance();
      setAllPosts(res.data);
    } catch (err) {
      alertUnlessSessionExpired(err, "전체 기록을 불러오지 못했습니다. 다시 시도해주세요.");
    } finally {
      setAllLoading(false);
    }
  };

  const handleUploaded = () => {
    setUploadedDate(selectedDate);
    notifyChange();
    if (allPosts) loadAll();
  };

  const handleDelete = async (id) => {
    try {
      await deleteAttendance(id);
      setAllPosts(prev => prev?.filter(p => p.id !== id) ?? null);
      setUploadedDate(null);
      notifyChange();
    } catch (err) {
      alertUnlessSessionExpired(err, "삭제에 실패했습니다. 다시 시도해주세요.");
    }
  };

  const handleEditContent = async (id, content) => {
    await updateAttendanceContent(id, content);
    const patch = posts => posts.map(p => p.id === id ? { ...p, content } : p);
    setMonthData(prev => ({ ...prev, posts: patch(prev.posts) }));
    setAllPosts(prev => prev && patch(prev));
  };

  if (!user) return null;

  return (
    <Layout>
      <h1 className="page-title home-title">
        {user.name}님,<br />
        {doneToday ? "오늘 큐티를 마쳤어요." : "오늘 받은 말씀은 어떠셨나요?"}
      </h1>

      <div className="dashboard-grid">
        <AttendanceCalendar
          year={view.year}
          month={view.month}
          postsByDate={postsByDate}
          loading={loading}
          error={!loading && monthData.error}
          onRetry={() => setRetryTick(t => t + 1)}
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          onMonthChange={handleMonthChange}
        />

        {/* 선택한 날짜: 기록이 있으면 기록, 없으면 인증 폼 */}
        <section ref={panelRef} className="day-panel" aria-label="선택한 날짜의 기록">
          {!selectedDate ? (
            <EmptyState icon={CalendarBlank} message="날짜를 선택하면 그날의 기록이 보여요." />
          ) : loading || monthData.error ? null : selectedPost ? (
            <>
              <h2 className="section-title">{getDateLabel(selectedDate)} 기록</h2>
              {uploadedDate === selectedDate && (
                <p className="success-msg" role="status">인증 완료! 말씀과 함께한 하루도 수고했어요.</p>
              )}
              <FeedCard
                key={selectedPost.id}
                item={selectedPost}
                isMine={true}
                onDelete={handleDelete}
                onEditContent={handleEditContent}
              />
            </>
          ) : (
            <div className="card card-pad">
              <h2 className="section-title">
                {selectedDate === today ? "오늘의 큐티 인증" : `${getDateLabel(selectedDate)} 큐티 인증`}
              </h2>
              <UploadCard key={selectedDate} date={selectedDate} onSuccess={handleUploaded} />
            </div>
          )}
        </section>
      </div>

      {/* 전체보기 */}
      <section className="all-posts">
        <button type="button" className="btn btn-secondary" disabled={allLoading}
          aria-expanded={allPosts !== null}
          onClick={() => allPosts ? setAllPosts(null) : loadAll()}>
          {allLoading ? "불러오는 중…" : allPosts ? "전체 기록 닫기" : "전체 기록 보기"}
        </button>

        {allPosts && (
          allPosts.length === 0 ? (
            <EmptyState icon={BookOpen} message="아직 인증 기록이 없어요. 오늘 큐티부터 시작해보세요." />
          ) : (
            <div className="feed-list">
              {allPosts.map(post => (
                <FeedCard
                  key={post.id}
                  item={post}
                  isMine={true}
                  onDelete={handleDelete}
                  onEditContent={handleEditContent}
                />
              ))}
            </div>
          )
        )}
      </section>
    </Layout>
  );
}
