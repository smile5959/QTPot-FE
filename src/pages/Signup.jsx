import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signup as signupApi } from "../api/authApi";

export default function Signup() {
  const [form,     setForm]    = useState({ name:"", email:"", password:"" });
  const [confirm,  setConfirm] = useState("");
  const [error,    setError]   = useState("");
  const [success,  setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault(); setError("");
    if (form.password !== confirm) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }
    setSubmitting(true);
    try {
      await signupApi(form);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setError(err.response?.data?.message || "회원가입에 실패했습니다. 잠시 후 다시 시도해주세요.");
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-box">
        <div className="auth-logo">
          <img src="/pot-badge.png" alt="" width="592" height="644" />
          <h1 translate="no">✝ QTPot</h1>
          <p>함께 말씀을 나누는 공동체</p>
        </div>

        {success ? (
          <div className="success-msg" role="status">가입 완료! 로그인 페이지로 이동합니다…</div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && <div className="error-msg" role="alert">{error}</div>}

            <div className="form-group">
              <label htmlFor="signup-name">이름</label>
              <input id="signup-name" type="text" name="name" required maxLength={50}
                autoComplete="name" placeholder="홍길동"
                value={form.name} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="signup-email">이메일</label>
              <input id="signup-email" type="email" name="email" required
                autoComplete="username" spellCheck={false} placeholder="your@email.com"
                value={form.email} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="signup-password">비밀번호 (8자 이상)</label>
              <input id="signup-password" type="password" name="password" required minLength={8}
                autoComplete="new-password"
                value={form.password} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label htmlFor="signup-confirm">비밀번호 확인</label>
              <input id="signup-confirm" type="password" required minLength={8}
                autoComplete="new-password"
                value={confirm} onChange={e => setConfirm(e.target.value)} />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "가입 중…" : "가입하기"}
            </button>
          </form>
        )}

        <div className="auth-footer">
          <p>이미 계정이 있으신가요? <Link to="/login">로그인</Link></p>
        </div>
      </div>
    </main>
  );
}
