import { useState, useEffect, useRef } from "react";
import { CalendarBlank } from "@phosphor-icons/react";
import Layout from "../components/common/Layout";
import FeedCard from "../components/attendance/FeedCard";
import EmptyState from "../components/common/EmptyState";
import Loading from "../components/common/Loading";
import Modal from "../components/common/Modal";
import RetryError from "../components/common/RetryError";
import { alertUnlessSessionExpired } from "../utils/errorUtils";
import { getAdminMembers, resetMemberPassword,
         getAdminAttendanceByDate } from "../api/memberApi";

const ROLE_LABELS = { USER: "회원", LEADER: "리더", ADMIN: "관리자" };

export default function Admin() {
  const [members,  setMembers]  = useState([]);
  const [date,     setDate]     = useState("");
  const [feed,     setFeed]     = useState(null); // null = 아직 조회 전
  const [loadingM, setLoadingM] = useState(true);
  const [loadingF, setLoadingF] = useState(false);
  const [errorM,   setErrorM]   = useState(false);
  const [tab,      setTab]      = useState("members");
  const [retryTick, setRetryTick] = useState(0);
  const [resetResult, setResetResult] = useState(null); // { name, tempPassword }
  const requestIdRef = useRef(0);
  const feedRequestIdRef = useRef(0);

  useEffect(() => {
    const reqId = ++requestIdRef.current;
    setLoadingM(true);
    setErrorM(false);
    getAdminMembers()
      .then(r => {
        if (reqId !== requestIdRef.current) return;
        setMembers(r.data);
      })
      .catch((err) => {
        if (reqId !== requestIdRef.current) return;
        if (err.response?.status !== 401) setErrorM(true);
      })
      .finally(() => {
        if (reqId === requestIdRef.current) setLoadingM(false);
      });
  }, [retryTick]);

  const handleReset = async (id, name) => {
    if (!window.confirm(`${name}님의 비밀번호를 초기화할까요?\n기존 비밀번호로는 더 이상 로그인할 수 없습니다.`)) return;
    try {
      const { data } = await resetMemberPassword(id);
      if (data?.tempPassword) setResetResult({ name, tempPassword: data.tempPassword });
      else alert("초기화되었습니다."); // 임시 비밀번호를 내려주지 않는 이전 서버
    } catch (err) {
      alertUnlessSessionExpired(err, "비밀번호를 초기화하지 못했습니다. 다시 시도해주세요.");
    }
  };

  const handleFeedSearch = async () => {
    if (!date) return alert("날짜를 선택해주세요.");
    const reqId = ++feedRequestIdRef.current;
    setLoadingF(true);
    try {
      const r = await getAdminAttendanceByDate(date);
      if (reqId !== feedRequestIdRef.current) return; // 그 사이 다른 날짜로 재조회함 — 이 응답은 버림
      setFeed(r.data);
    } catch (err) {
      if (reqId !== feedRequestIdRef.current) return;
      setFeed(null); // 실패한 조회의 결과로 이전 날짜의 조회 결과가 그대로 남아있지 않도록
      alertUnlessSessionExpired(err, "조회에 실패했습니다. 다시 시도해주세요.");
    } finally {
      if (reqId === feedRequestIdRef.current) setLoadingF(false);
    }
  };

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">관리자 페이지</h1>
        <p className="page-subtitle">멤버 관리 및 통계</p>
      </div>

      <div className="filter-bar">
        <div className="segmented">
          {[["members","멤버 관리"], ["feed","날짜별 인증"]].map(([key,label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── 멤버 관리 탭 ── */}
      {tab === "members" && (
        loadingM ? <Loading /> : errorM ? (
          <RetryError message="멤버 목록을 불러오지 못했습니다." onRetry={() => setRetryTick(t => t + 1)} />
        ) : (
          <table className="card member-table">
            <thead>
              <tr>
                <th>이름</th><th>이메일</th><th>이번 달</th><th>올해</th><th>누적</th>
                <th><span className="sr-only">비밀번호</span></th>
              </tr>
            </thead>
            <tbody>
              {members.map(m => (
                <tr key={m.id}>
                  <td className="member-name">
                    {m.name}
                    {m.role !== "USER" && <span className="chip">{ROLE_LABELS[m.role] ?? m.role}</span>}
                  </td>
                  <td className="member-email">{m.email}</td>
                  <td data-label="이번 달" className="num strong">{m.thisMonthCount}일</td>
                  <td data-label="올해" className="num">{m.yearCount}일</td>
                  <td data-label="누적" className="num">{m.totalCount}일</td>
                  <td className="member-action">
                    <button type="button" className="text-btn danger"
                      onClick={() => handleReset(m.id, m.name)}
                      aria-label={`${m.name}님 비밀번호 초기화`}>
                      비밀번호 초기화
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      )}

      {/* ── 날짜별 인증 탭 ── */}
      {tab === "feed" && (
        <div className="feed-column">
          <div className="filter-bar">
            <input type="date" className="input" aria-label="조회할 날짜" value={date}
              onChange={e => setDate(e.target.value)} />
            <button type="button" className="btn btn-primary btn-sm" onClick={handleFeedSearch} disabled={loadingF}>
              조회
            </button>
            {feed?.length > 0 && <strong className="feed-total">총 {feed.length}명 인증</strong>}
          </div>

          {loadingF ? (
            <Loading />
          ) : feed === null ? (
            <EmptyState icon={CalendarBlank} message="날짜를 선택하고 조회 버튼을 눌러주세요." />
          ) : feed.length === 0 ? (
            <EmptyState icon={CalendarBlank} message="이 날짜에는 인증한 멤버가 없어요." />
          ) : (
            <div className="feed-list">
              {feed.map(item => (
                <FeedCard key={item.id} item={item}
                  isMine={false} onDelete={() => {}} onEditContent={() => {}} />
              ))}
            </div>
          )}
        </div>
      )}

      {resetResult && (
        <Modal title="임시 비밀번호" onClose={() => setResetResult(null)}>
          <p>{resetResult.name}님에게 아래 임시 비밀번호를 전달해주세요. 로그인하면 새 비밀번호로 바꾸게 됩니다.</p>
          <p className="temp-password" translate="no">{resetResult.tempPassword}</p>
          <p className="warn-msg">이 창을 닫으면 다시 볼 수 없습니다.</p>
        </Modal>
      )}
    </Layout>
  );
}
