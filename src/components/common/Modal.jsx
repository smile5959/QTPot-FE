import { useEffect, useRef } from "react";
import { X } from "@phosphor-icons/react";

// 네이티브 <dialog> 기반 모달: 포커스 가두기·복귀, Esc 닫기, 배경 비활성화를 브라우저가 처리
export default function Modal({ title, onClose, className = "", children }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`modal ${className}`}
      aria-label={title}
      onClose={() => { if (ref.current && !ref.current.open) onClose(); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal-body">
        <div className="modal-header">
          <h2 className="section-title">{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="닫기">
            <X size={18} weight="bold" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
