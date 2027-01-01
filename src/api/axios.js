import axios from "axios";
 
const api = axios.create({
baseURL: "/"
});
 
// 요청마다 토큰 자동 첨부 (자동로그인 여부에 따라 저장소가 다름)
api.interceptors.request.use((config) => {
  const token =
    localStorage.getItem("token") || sessionStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
 
// 401 응답 → 로그아웃 후 /login 이동
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("autoLogin");
      sessionStorage.clear();
      window.location.href = "/login";
    }
    // 로그인해 있는 동안 관리자가 비밀번호를 초기화한 경우 → 비밀번호 변경 화면으로 이동
    if (err.response?.data?.code === "PASSWORD_CHANGE_REQUIRED") {
      const user = JSON.parse(localStorage.getItem("user") || "null");
      if (user && !user.mustChangePassword) {
        localStorage.setItem("user", JSON.stringify({ ...user, mustChangePassword: true }));
        window.location.href = "/profile";
      }
    }
    return Promise.reject(err);
  }
);
 
export default api;
