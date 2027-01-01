import { useState, useEffect } from "react";
import { CaretLeft, CaretRight, ChatCircle, Heart, LockSimple } from "@phosphor-icons/react";
import Modal from "../common/Modal";
import { getComments, addComment, deleteComment, toggleLike } from "../../api/attendanceApi";
import { useAuth } from "../../context/AuthContext";
import { getDateLabel } from "../../utils/dateUtils";
import { alertUnlessSessionExpired } from "../../utils/errorUtils";
import { COMMENT_MAX, CONTENT_MAX } from "../../utils/limits";

export default function FeedCard({ item, onDelete, onEditContent, isMine }) {
  const { user } = useAuth();
  const [imgIdx,      setImgIdx]      = useState(0);
  const [zoomed,      setZoomed]      = useState(false);
  const [editMode,    setEditMode]    = useState(false);
  const [editContent, setEditContent] = useState(item.content || "");
  const [saving,      setSaving]      = useState(false);
  const [deleting,    setDeleting]    = useState(false);

  // 좋아요 상태
  const [likeCount, setLikeCount] = useState(item.likeCount ?? 0);
  const [isLiked,   setIsLiked]   = useState(item.isLiked ?? false);
  const [liking,    setLiking]    = useState(false);

  // 댓글 상태 (comments가 null이면 아직 불러오지 않은 것)
  const [comments,     setComments]     = useState(null);
  const [commentError, setCommentError] = useState(false);
  const [commentInput, setCommentInput] = useState("");
  const [showComments, setShowComments] = useState(false);
  const [submitting,   setSubmitting]   = useState(false);

  const images = item.imageUrls ?? [];
  // 비공개 글은 작성자 본인에게만 내용을 보여준다 (관리자 화면에서는 인증 여부만 표시)
  const isHidden     = item.isPrivate && !isMine;
  const commentCount = comments?.length ?? item.commentCount ?? 0;
  const photoAlt     = `${item.memberName}님의 큐티 사진${images.length > 1 ? ` ${imgIdx + 1}/${images.length}` : ""}`;

  // 댓글 토글 시 로드
  useEffect(() => {
    if (!showComments) return;
    let ignore = false;
    getComments(item.id)
      .then(res => { if (!ignore) setComments(res.data); })
      .catch(() => { if (!ignore) setCommentError(true); });
    return () => { ignore = true; };
  }, [showComments, item.id]);

  const toggleComments = () => {
    setCommentError(false);
    setShowComments(v => !v);
  };

  const handleLike = async () => {
    setLiking(true);
    try {
      const res = await toggleLike(item.id);
      setLikeCount(res.data.likeCount);
      setIsLiked(res.data.isLiked ?? res.data.liked); // 이전 서버는 liked로 내려줌
    } catch (err) {
      alertUnlessSessionExpired(err, "좋아요를 반영하지 못했습니다. 다시 시도해주세요.");
    } finally {
      setLiking(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onEditContent(item.id, editContent);
      setEditMode(false);
    } catch (err) {
      alertUnlessSessionExpired(err, "소감 저장에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!window.confirm("이 인증을 삭제할까요?\n사진과 댓글도 함께 지워지고 되돌릴 수 없습니다.")) return;
    setDeleting(true);
    try {
      await onDelete(item.id);
    } catch (err) {
      // onDelete(부모의 handleDelete)가 보통 자체적으로 실패 알림을 처리하지만,
      // 혹시 처리 안 하고 그냥 던지는 구현이 들어와도 조용히 묻히지 않도록 방어
      alertUnlessSessionExpired(err, "삭제에 실패했습니다. 다시 시도해주세요.");
    } finally {
      setDeleting(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    setSubmitting(true);
    try {
      const res = await addComment(item.id, commentInput.trim());
      setComments(prev => [...(prev ?? []), res.data]);
      setCommentInput("");
    } catch (err) {
      alertUnlessSessionExpired(err, "댓글 등록에 실패했습니다.");
    } finally { setSubmitting(false); }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm("댓글을 삭제할까요?")) return;
    try {
      await deleteComment(item.id, commentId);
      setComments(prev => prev.filter(c => c.id !== commentId));
    } catch (err) {
      alertUnlessSessionExpired(err, "댓글 삭제에 실패했습니다.");
    }
  };

  return (
    <article className="card feed-card">
      <header className="feed-head">
        <span className="feed-name">{item.memberName}</span>
        {item.isPrivate && (
          <span className="chip"><LockSimple size={12} weight="bold" aria-hidden="true" /> 비공개</span>
        )}
        <time dateTime={item.createdDate}>{getDateLabel(item.createdDate)}</time>
      </header>

      {isHidden ? (
        <p className="feed-hidden">비공개 글이라 작성자만 볼 수 있어요.</p>
      ) : (
        <>
          {/* 사진 슬라이더 */}
          {images.length > 0 && (
            <div className="feed-photo">
              <button type="button" className="feed-photo-open"
                onClick={() => setZoomed(true)} aria-label={`${photoAlt} 크게 보기`}>
                <img src={images[imgIdx]} alt={photoAlt} loading="lazy" />
              </button>
              {/* 화살표: 사진 2장 이상일 때만 */}
              {images.length > 1 && (
                <>
                  <button type="button" className="photo-arrow prev" aria-label="이전 사진"
                    onClick={() => setImgIdx(i => i - 1)} disabled={imgIdx === 0}>
                    <CaretLeft size={18} weight="bold" aria-hidden="true" />
                  </button>
                  <button type="button" className="photo-arrow next" aria-label="다음 사진"
                    onClick={() => setImgIdx(i => i + 1)} disabled={imgIdx === images.length - 1}>
                    <CaretRight size={18} weight="bold" aria-hidden="true" />
                  </button>
                  <div className="photo-dots" aria-hidden="true">
                    {images.map((_, i) => <span key={i} className={i === imgIdx ? "on" : ""} />)}
                  </div>
                </>
              )}
            </div>
          )}

          <div className="feed-body">
            {/* 소감 */}
            {editMode ? (
              <div className="form-group feed-edit">
                <label htmlFor={`edit-${item.id}`}>소감 수정</label>
                <textarea id={`edit-${item.id}`} value={editContent} maxLength={CONTENT_MAX}
                  onChange={e => setEditContent(e.target.value)} />
                <div className="btn-row">
                  <button type="button" className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
                    {saving ? "저장 중…" : "저장"}
                  </button>
                  <button type="button" className="btn btn-secondary btn-sm"
                    onClick={() => { setEditMode(false); setEditContent(item.content || ""); }}>
                    취소
                  </button>
                </div>
              </div>
            ) : (
              item.content && <p className="feed-content">{item.content}</p>
            )}

            <div className="feed-actions">
              <button type="button" className={`text-btn${isLiked ? " liked" : ""}`}
                onClick={handleLike} disabled={liking}
                aria-pressed={isLiked} aria-label={`좋아요 ${likeCount}개`}>
                <Heart size={20} weight={isLiked ? "fill" : "regular"} aria-hidden="true" />
                {likeCount}
              </button>
              <button type="button" className="text-btn" onClick={toggleComments}
                aria-expanded={showComments} aria-label={`댓글 ${commentCount}개`}>
                <ChatCircle size={20} aria-hidden="true" />
                {commentCount}
              </button>

              {/* 본인 글 수정/삭제 버튼 */}
              {isMine && !editMode && (
                <div className="feed-owner-actions">
                  <button type="button" className="text-btn" onClick={() => setEditMode(true)}>소감 수정</button>
                  <button type="button" className="text-btn danger" onClick={handleDeleteClick} disabled={deleting}>
                    {deleting ? "삭제 중…" : "삭제"}
                  </button>
                </div>
              )}
            </div>

            {/* 댓글 영역 */}
            {showComments && (
              <div className="comments">
                {commentError ? (
                  <p className="comments-note" role="alert">댓글을 불러오지 못했습니다. 닫았다가 다시 열어주세요.</p>
                ) : comments === null ? (
                  <p className="comments-note" role="status">불러오는 중…</p>
                ) : comments.length === 0 ? (
                  <p className="comments-note">첫 댓글을 남겨보세요.</p>
                ) : (
                  <ul className="comment-list">
                    {comments.map(c => (
                      <li key={c.id} className="comment-item">
                        <div className="comment-meta">
                          <span className="comment-name">{c.memberName}</span>
                          <time dateTime={c.createdDate}>{getDateLabel(c.createdDate)}</time>
                          {c.memberEmail === user?.email && (
                            <button type="button" className="text-btn"
                              onClick={() => handleDeleteComment(c.id)} aria-label="내 댓글 삭제">
                              삭제
                            </button>
                          )}
                        </div>
                        <p>{c.content}</p>
                      </li>
                    ))}
                  </ul>
                )}

                {/* 댓글 입력 */}
                {!commentError && (
                  <form onSubmit={handleAddComment} className="comment-form">
                    <input className="input" name="comment" autoComplete="off" aria-label="댓글"
                      value={commentInput} maxLength={COMMENT_MAX}
                      onChange={e => setCommentInput(e.target.value)}
                      placeholder="댓글을 입력하세요…" />
                    <button type="submit" className="btn btn-primary btn-sm"
                      disabled={submitting || !commentInput.trim()}>
                      {submitting ? "등록 중…" : "등록"}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {zoomed && (
        <Modal title={`${item.memberName}님의 큐티`} className="modal-photo" onClose={() => setZoomed(false)}>
          <img src={images[imgIdx]} alt={photoAlt} />
        </Modal>
      )}
    </article>
  );
}
