import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Check, Plus } from "@phosphor-icons/react";
import Modal from "./Modal";
import UploadCard from "../attendance/UploadCard";
import { useAuth } from "../../context/AuthContext";
import { useAttendance } from "../../context/AttendanceContext";

export default function QtFab() {
  const { user } = useAuth();
  const { doneToday, notifyChange } = useAttendance();
  const { pathname } = useLocation();
  const [open,     setOpen]     = useState(false);
  const [uploaded, setUploaded] = useState(false);

  // 임시 비밀번호를 바꾸기 전에는 인증할 수 없음. 관리자 화면에서는 '비밀번호 초기화' 버튼을 가리므로 숨김
  if (!user || user.mustChangePassword || pathname === "/admin") return null;

  const done  = doneToday || uploaded;
  const label = done ? "오늘 큐티 인증 완료" : "오늘 큐티 인증하기";
  const close = () => { setOpen(false); setUploaded(false); };

  return (
    <>
      <button
        type="button"
        className={`qt-fab${done ? " done" : ""}${pathname === "/dashboard" ? " mobile-only" : ""}`}
        onClick={() => setOpen(true)}
        aria-label={label}
        title={label}
      >
        {done ? <Check size={26} weight="bold" aria-hidden="true" />
              : <Plus  size={26} weight="bold" aria-hidden="true" />}
      </button>

      {open && (
        <Modal title={done ? "오늘 큐티 인증 완료" : "오늘 큐티 인증"} onClose={close}>
          {done ? (
            <div className="done-panel" role="status">
              <img src="/pot-badge.png" alt="" width="592" height="644" />
              <p>말씀과 함께한 오늘 하루도 수고했어요.</p>
              <Link to="/dashboard" className="btn btn-primary" onClick={close}>오늘 기록 보기</Link>
            </div>
          ) : (
            <UploadCard onSuccess={() => { setUploaded(true); notifyChange(); }} />
          )}
        </Modal>
      )}
    </>
  );
}
