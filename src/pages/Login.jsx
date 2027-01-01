import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login as loginApi } from "../api/authApi";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = e =>
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(""); setSubmitting(true);
    try {
      const { data } = await loginApi(form);
      login(data.token, {
        name: data.name, role: data.role, email: data.email,
        mustChangePassword: data.mustChangePassword,
      }, rememberMe);
      if (data.mustChangePassword) navigate("/profile");
      else navigate(data.role === "ADMIN" ? "/admin" : "/feed");
    } catch (err) {
      setError(err.response?.data?.message || "로그인에 실패했습니다. 인터넷 연결을 확인하고 다시 시도해주세요.");
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <div className="auth-box">
        <div className="auth-logo">
          <img src="/pot-badge.png" alt="" width="592" height="644" />
          <h1 translate="no">✝ QTPot</h1>
          <p>매일의 말씀을 기록해요</p>
        </div>
        <form onSubmit={handleSubmit}>
          {error && <div className="error-msg" role="alert">{error}</div>}
          <div className="form-group">
            <label htmlFor="login-email">이메일</label>
            <input id="login-email" type="email" name="email" required
              autoComplete="username" spellCheck={false}
              placeholder="your@email.com"
              value={form.email} onChange={handleChange} />
          </div>
          <div className="form-group">
            <label htmlFor="login-password">비밀번호</label>
            <input id="login-password" type="password" name="password" required
              autoComplete="current-password"
              value={form.password} onChange={handleChange} />
          </div>
          <label className="check-row">
            <input type="checkbox" checked={rememberMe}
              onChange={e => setRememberMe(e.target.checked)} />
            자동 로그인
          </label>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? "로그인 중…" : "로그인"}
          </button>
        </form>
        <div className="auth-footer">
          <p>계정이 없으신가요? <Link to="/signup">회원가입</Link></p>
          <p>비밀번호를 잊으셨다면 관리자에게 문의해주세요.</p>
        </div>
      </div>
    </main>
  );
}
