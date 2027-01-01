import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Bell, CaretRight, Plant } from "@phosphor-icons/react";
import Layout from "../components/common/Layout";
import BadgeCard from "../components/badge/BadgeCard";
import EmptyState from "../components/common/EmptyState";
import Loading from "../components/common/Loading";
import RetryError from "../components/common/RetryError";
import { getMyBadges } from "../api/badgeApi";
import { getMyAttendanceCount, getMyTotalCount } from "../api/attendanceApi";
import { changeMyPassword } from "../api/memberApi";
import { useAuth } from "../context/AuthContext";
import { useAttendance } from "../context/AttendanceContext";
import { getYearMonth } from "../utils/dateUtils";

const ROLE_LABELS = { USER: "일반 회원", LEADER: "리더", ADMIN: "관리자" };

export default function Profile() {
  const { user, updateUser } = useAuth();
  const { year, month } = getYearMonth();
  const { version } = useAttendance();

  const [stats,     setStats]     = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [retryTick, setRetryTick] = useState(0);

  const [pwForm,    setPwForm]    = useState({ currentPassword:"", newPassword:"", confirm:"" });
  const [pwError,   setPwError]   = useState("");
  const [pwOk,      setPwOk]      = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    if (user?.mustChangePassword) return;
    let ignore = false;
    Promise.all([
      getMyBadges(),
      getMyAttendanceCount(year, month),
      getMyTotalCount(),
      getMyAttendanceCount(year, 0),
    ]).then(([badges, count, total, yearCount]) => {
      if (ignore) return;
      setStats({ badges: badges.data, count: count.data, totalCount: total.data, yearCount: yearCount.data });
    }).catch((err) => {
      if (!ignore && err.response?.status !== 401) setLoadError(true);
    });
    return () => { ignore = true; };
  }, [user?.mustChangePassword, year, month, version, retryTick]);

  const handlePwChange = async (e) => {
    e.preventDefault();
    setPwError(""); setPwOk(false);
    if (pwForm.newPassword !== pwForm.confirm)
      return setPwError("비밀번호가 일치하지 않습니다.");
    if (pwForm.newPassword.length < 8)
      return setPwError("비밀번호는 8자 이상이어야 합니다.");
    setPwLoading(true);
    try {
      await changeMyPassword(pwForm.currentPassword, pwForm.newPassword);
      setPwOk(true);
      setPwForm({ currentPassword:"", newPassword:"", confirm:"" });
      if (user?.mustChangePassword) updateUser({ mustChangePassword: false });
    } catch (err) {
      setPwError(err.response?.data?.message || "변경에 실패했습니다.");
    } finally { setPwLoading(false); }
  };

  const mustChange = Boolean(user?.mustChangePassword);

  const passwordSection = (
    <section>
      <h2 className="section-title">비밀번호 변경</h2>
      <div className="card card-pad narrow">
        {mustChange && (
          <div className="warn-msg">
            관리자가 초기화한 임시 비밀번호를 사용 중입니다. 계속 이용하려면 비밀번호를 변경해주세요.
          </div>
        )}
        <form onSubmit={handlePwChange}>
          {pwError && <div className="error-msg" role="alert">{pwError}</div>}
          {pwOk && <div className="success-msg" role="status">비밀번호가 변경되었습니다.</div>}
          <div className="form-group">
            <label htmlFor="pw-current">{mustChange ? "임시 비밀번호" : "현재 비밀번호"}</label>
            <input id="pw-current" type="password" required
              autoComplete="current-password"
              value={pwForm.currentPassword}
              onChange={e => setPwForm(p => ({...p, currentPassword:e.target.value}))} />
          </div>
          <div className="form-group">
            <label htmlFor="pw-new">새 비밀번호 (8자 이상)</label>
            <input id="pw-new" type="password" required minLength={8}
              autoComplete="new-password"
              value={pwForm.newPassword}
              onChange={e => setPwForm(p => ({...p, newPassword:e.target.value}))} />
          </div>
          <div className="form-group">
            <label htmlFor="pw-confirm">새 비밀번호 확인</label>
            <input id="pw-confirm" type="password" required minLength={8}
              autoComplete="new-password"
              value={pwForm.confirm}
              onChange={e => setPwForm(p => ({...p, confirm:e.target.value}))} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={pwLoading}>
            {pwLoading ? "변경 중…" : "비밀번호 변경"}
          </button>
        </form>
      </div>
    </section>
  );

  // 임시 비밀번호 상태에서는 다른 정보를 불러올 수 없으므로 변경 폼만 보여준다
  if (mustChange) return <Layout>{passwordSection}</Layout>;

  return (
    <Layout>
      <section className="profile-banner">
        <h1>{user?.name}</h1>
        <p>{ROLE_LABELS[user?.role] ?? ROLE_LABELS.USER}</p>
        {stats && (
          <dl className="profile-stats">
            <div><dt>{month}월</dt><dd>{stats.count}일</dd></div>
            <div><dt>{year}년</dt><dd>{stats.yearCount}일</dd></div>
            <div><dt>전체</dt><dd>{stats.totalCount}일</dd></div>
          </dl>
        )}
      </section>

      <section>
        <h2 className="section-title">획득한 뱃지{stats?.badges.length ? ` ${stats.badges.length}개` : ""}</h2>
        {loadError ? (
          <RetryError message="기록을 불러오지 못했습니다." onRetry={() => { setLoadError(false); setRetryTick(t => t + 1); }} />
        ) : !stats ? (
          <Loading />
        ) : stats.badges.length === 0 ? (
          <EmptyState icon={Plant} message="한 달에 10일 이상 인증하면 다음 달에 첫 뱃지를 받아요." />
        ) : (
          <ul className="badge-grid">
            {stats.badges.map(b => <BadgeCard key={b.id} badge={b} />)}
          </ul>
        )}
      </section>

      <section>
        <h2 className="section-title">알림</h2>
        <Link to="/notification-settings" className="card link-row narrow">
          <Bell size={20} aria-hidden="true" />
          알림 설정하기
          <CaretRight size={18} weight="bold" aria-hidden="true" />
        </Link>
      </section>

      {passwordSection}
    </Layout>
  );
}
