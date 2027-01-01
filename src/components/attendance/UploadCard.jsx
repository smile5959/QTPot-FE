import { useState, useEffect, useRef } from "react";
import { Camera, Plus, X } from "@phosphor-icons/react";
import imageCompression from "browser-image-compression";
import Switch from "../common/Switch";
import { uploadAttendance } from "../../api/attendanceApi";
import { CONTENT_MAX, PHOTO_MAX } from "../../utils/limits";

const convertToJpeg = async (file) => {
  const isHeic = file.type === "image/heic" || file.type === "image/heif" ||
    file.name.toLowerCase().endsWith(".heic") || file.name.toLowerCase().endsWith(".heif");
  if (isHeic) {
    const heic2any = (await import("heic2any")).default;
    const blob = await heic2any({ blob: file, toType: "image/jpeg", quality: 0.8 });
    return new File([blob], file.name.replace(/\.(heic|heif)$/i, ".jpg"), { type: "image/jpeg" });
  }
  return file;
};

const compressImage = async (file) => {
  const converted = await convertToJpeg(file);
  return imageCompression(converted, { maxSizeMB: 3, maxWidthOrHeight: 1920, useWebWorker: true });
};

// date: "YYYY-MM-DD" | undefined (없으면 오늘). 제목은 감싸는 쪽(모달·대시보드)이 표시한다.
export default function UploadCard({ date, onSuccess }) {
  const [photos,     setPhotos]     = useState([]); // { file, url }
  const [content,    setContent]    = useState("");
  const [isPrivate,  setIsPrivate]  = useState(false);
  const [processing, setProcessing] = useState(false);
  const [uploading,  setUploading]  = useState(false);
  const [error,      setError]      = useState("");
  const urlsRef = useRef([]);

  // 미리보기 URL은 화면을 떠날 때 한꺼번에 해제
  useEffect(() => () => urlsRef.current.forEach(url => URL.revokeObjectURL(url)), []);

  // 파일 선택 시 (기존 목록에 추가)
  const handleImageChange = async (e) => {
    const files = Array.from(e.target.files);
    e.target.value = "";
    if (!files.length) return;
    if (photos.length + files.length > PHOTO_MAX) {
      setError(`사진은 최대 ${PHOTO_MAX}장까지 올릴 수 있습니다.`);
      return;
    }
    setError("");
    setProcessing(true);
    try {
      const processed = await Promise.all(files.map(compressImage));
      const added = processed.map(file => ({ file, url: URL.createObjectURL(file) }));
      urlsRef.current.push(...added.map(p => p.url));
      setPhotos(prev => [...prev, ...added]);
    } catch {
      setError("이미지 처리에 실패했습니다. 다른 사진을 선택해주세요.");
    } finally {
      setProcessing(false);
    }
  };

  const removePhoto = (url) => setPhotos(prev => prev.filter(p => p.url !== url));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!photos.length) return setError("사진을 최소 1장 선택해주세요.");
    setUploading(true); setError("");
    try {
      await uploadAttendance(photos.map(p => p.file), content, date, isPrivate);
      onSuccess?.();
    } catch (err) {
      setError(err.response?.data?.message || "업로드에 실패했습니다. 잠시 후 다시 시도해주세요.");
      setUploading(false);
    }
  };

  const fileInput = (
    <input type="file" accept="image/*" multiple className="sr-only"
      onChange={handleImageChange} disabled={processing || uploading} />
  );

  return (
    <form onSubmit={handleSubmit} className="upload-form">
      {/* 사진이 없을 때: 전체 클릭 영역 */}
      {photos.length === 0 ? (
        <label className="upload-zone">
          <Camera size={36} weight="light" aria-hidden="true" />
          <span className="upload-zone-title">{processing ? "사진 준비 중…" : "큐티 사진 고르기"}</span>
          <span className="upload-zone-hint">JPG, PNG, HEIC / 최대 {PHOTO_MAX}장</span>
          {fileInput}
        </label>
      ) : (
        /* 사진이 있을 때: 그리드 */
        <ul className="photo-grid">
          {photos.map((p, i) => (
            <li key={p.url}>
              <img src={p.url} alt={`선택한 사진 ${i + 1}`} />
              <button type="button" className="photo-remove"
                onClick={() => removePhoto(p.url)} aria-label={`사진 ${i + 1} 빼기`}>
                <X size={14} weight="bold" aria-hidden="true" />
              </button>
            </li>
          ))}
          {photos.length < PHOTO_MAX && (
            <li>
              <label className="photo-add">
                <Plus size={24} aria-hidden="true" />
                <span className="sr-only">사진 더 고르기</span>
                {fileInput}
              </label>
            </li>
          )}
        </ul>
      )}

      <div className="form-group">
        <label htmlFor="upload-content">한줄 소감 (선택)</label>
        <textarea id="upload-content" name="content" value={content} maxLength={CONTENT_MAX}
          onChange={e => setContent(e.target.value)}
          placeholder="오늘 받은 말씀의 은혜를 짧게 남겨보세요…" />
      </div>

      <Switch
        title="비공개"
        description={isPrivate ? "글과 사진이 나에게만 보여요" : "팀 피드에 공개돼요"}
        checked={isPrivate}
        onChange={setIsPrivate}
      />

      {error && <div className="error-msg" role="alert">{error}</div>}

      <button type="submit" className="btn btn-primary" disabled={processing || uploading}>
        {uploading ? "올리는 중…" : processing ? "사진 준비 중…"
          : photos.length ? `사진 ${photos.length}장으로 인증하기` : "인증하기"}
      </button>
    </form>
  );
}
