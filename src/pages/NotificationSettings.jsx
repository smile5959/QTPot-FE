import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CaretLeft } from "@phosphor-icons/react";
import Layout from "../components/common/Layout";
import Loading from "../components/common/Loading";
import RetryError from "../components/common/RetryError";
import Switch from "../components/common/Switch";
import { getNotificationSettings, updateNotificationSettings } from "../api/memberApi";
import { requestFcmToken } from "../firebase";
import { updateFcmToken } from "../api/memberApi";

const ITEM_HEIGHT   = 48;
const VISIBLE_COUNT = 5;
const PAD           = Math.floor(VISIBLE_COUNT / 2);
const HOURS         = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES       = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

function DrumColumn({ label, items, defaultValue, value, onChange }) {
  const listRef  = useRef(null);
  const timer    = useRef(null);
  const snapping = useRef(false);

  useEffect(() => {
    const idx = items.indexOf(defaultValue);
    if (listRef.current) {
      listRef.current.scrollTop = idx * ITEM_HEIGHT;
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleScroll = () => {
    if (snapping.current) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!listRef.current) return;
      const raw = listRef.current.scrollTop / ITEM_HEIGHT;
      const idx = Math.max(0, Math.min(Math.round(raw), items.length - 1));
      const targetTop = idx * ITEM_HEIGHT;
      snapping.current = true;
      listRef.current.scrollTo({ top: targetTop, behavior: "smooth" });
      onChange(items[idx]);
      setTimeout(() => { snapping.current = false; }, 400);
    }, 80);
  };

  // 키보드: 위/아래 화살표로 한 칸씩 이동 (onScroll이 이어서 값을 확정함)
  const handleKeyDown = (e) => {
    const step = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const idx = Math.max(0, Math.min(items.indexOf(value) + step, items.length - 1));
    onChange(items[idx]);
    listRef.current.scrollTop = idx * ITEM_HEIGHT;
  };

  const containerH = ITEM_HEIGHT * VISIBLE_COUNT;

  return (
    <div style={{ position: "relative", width: 72, height: containerH, overflow: "hidden" }}>
      <div style={{
        position: "absolute",
        top: PAD * ITEM_HEIGHT, left: 0, right: 0,
        height: ITEM_HEIGHT,
        background: "var(--accent-soft)",
        borderTop: "1.5px solid var(--accent)",
        borderBottom: "1.5px solid var(--accent)",
        borderRadius: 6,
        pointerEvents: "none", zIndex: 2,
      }} />
      <div style={{
        position: "absolute", top: 0, left: 0, right: 0,
        height: PAD * ITEM_HEIGHT,
        background: "linear-gradient(to bottom, var(--surface) 20%, transparent)",
        pointerEvents: "none", zIndex: 3,
      }} />
      <div style={{
        position: "absolute", bottom: 0, left: 0, right: 0,
        height: PAD * ITEM_HEIGHT,
        background: "linear-gradient(to top, var(--surface) 20%, transparent)",
        pointerEvents: "none", zIndex: 3,
      }} />
      <div
        ref={listRef}
        className="drum-list"
        role="spinbutton"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={items.length - 1}
        aria-valuenow={Number(value)}
        onKeyDown={handleKeyDown}
        onScroll={handleScroll}
        style={{
          height: "100%",
          overflowY: "scroll",
          scrollSnapType: "y mandatory",
          scrollbarWidth: "none",
          msOverflowStyle: "none",
          WebkitOverflowScrolling: "touch",
          paddingTop: PAD * ITEM_HEIGHT,
          paddingBottom: PAD * ITEM_HEIGHT,
          boxSizing: "border-box",
        }}
      >
        {items.map((item) => (
          <div
            key={item}
            style={{
              height: ITEM_HEIGHT,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 26,
              color: "var(--text)",
              scrollSnapAlign: "center",
              userSelect: "none",
            }}
          >
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function NotificationSettings() {
  const navigate = useNavigate();

  const [commentNoti, setCommentNoti] = useState(true);
  const [qtNotiOn,    setQtNotiOn]    = useState(false);
  const [hour,        setHour]        = useState("07");
  const [minute,      setMinute]      = useState("00");
  const [loading,     setLoading]     = useState(true);
  const [loadError,   setLoadError]   = useState(false);
  const [retryTick,   setRetryTick]   = useState(0);
  const [saving,      setSaving]      = useState(false);
  const [error,       setError]       = useState("");
  const [notice,      setNotice]      = useState("");

  useEffect(() => {
    getNotificationSettings()
      .then((res) => {
        const { commentNotiEnabled, qtNotiTime } = res.data;
        setCommentNoti(commentNotiEnabled);
        if (qtNotiTime) {
          setQtNotiOn(true);
          const [h, m] = qtNotiTime.split(":");
          setHour(h);
          setMinute(m);
        }
      })
      .catch(() => setLoadError(true))
      .finally(() => setLoading(false));
  }, [retryTick]);

  const handleRetry = () => {
    setLoading(true); setLoadError(false);
    setRetryTick(t => t + 1);
  };

  const handleSave = async () => {
    setSaving(true); setError(""); setNotice("");
    try {
      // 무조건 FCM 토큰 발급/갱신 (localStorage 조건 없이)
      const token = await requestFcmToken(true);
      if (token) {
        await updateFcmToken(token);
        localStorage.setItem("notiEnabled", "true");
        localStorage.setItem("fcmToken", token);
      }
      await updateNotificationSettings(commentNoti, qtNotiOn ? `${hour}:${minute}` : null);
      if (!token && (commentNoti || qtNotiOn)) {
        // 설정은 저장됐지만 이 기기에서는 알림을 받을 수 없는 상태 — 조용히 넘어가지 않고 알려줌
        setNotice("설정은 저장했지만 이 기기의 알림이 꺼져 있어요. 브라우저나 휴대폰 설정에서 QTPot 알림을 허용한 뒤 다시 저장해주세요.");
        setSaving(false);
        return;
      }
      // 저장 완료 후 프로필로 이동
      navigate("/profile");
    } catch {
      setError("저장에 실패했습니다. 다시 시도해주세요.");
      setSaving(false);
    }
  };

  return (
    <Layout>
      <div className="feed-column">
        <div className="page-header with-back">
          <Link to="/profile" className="icon-btn" aria-label="내 기록으로 돌아가기">
            <CaretLeft size={20} weight="bold" aria-hidden="true" />
          </Link>
          <h1 className="page-title">알림 설정</h1>
        </div>

        {loading ? <Loading /> : loadError ? (
          // 기본값인 채로 저장하면 기존 설정을 덮어쓰므로, 불러오기 전에는 저장할 수 없게 함
          <RetryError message="설정을 불러오지 못했습니다." onRetry={handleRetry} />
        ) : (
          <>
            <div className="card card-pad settings-card">
              <Switch title="댓글 알림" description="내 게시물에 댓글이 달리면 알림을 받아요"
                checked={commentNoti} onChange={setCommentNoti} />
              <Switch title="큐티 알림" description="매일 설정한 시간에 푸시 알림을 보내드려요"
                checked={qtNotiOn} onChange={setQtNotiOn} />

              {qtNotiOn && (
                <div className="drum-row">
                  <DrumColumn label="시" items={HOURS} defaultValue={hour} value={hour} onChange={setHour} />
                  <span aria-hidden="true">:</span>
                  <DrumColumn label="분" items={MINUTES} defaultValue={minute} value={minute} onChange={setMinute} />
                </div>
              )}
            </div>

            {error  && <p className="error-msg" role="alert">{error}</p>}
            {notice && <p className="warn-msg" role="status">{notice}</p>}
            <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? "저장 중…" : "저장"}
            </button>
          </>
        )}
      </div>
    </Layout>
  );
}
