import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { getMyAttendance } from "../api/attendanceApi";
import { getYearMonth, getTodayString } from "../utils/dateUtils";

const AttendanceContext = createContext(null);

// 내 인증이 바뀌면(업로드·삭제) version을 올려 피드·달력·퀵 버튼이 함께 갱신되게 한다.
export function AttendanceProvider({ children }) {
  const { user } = useAuth();
  const [version,  setVersion]  = useState(0);
  const [doneDate, setDoneDate] = useState(null); // 마지막으로 인증이 확인된 "오늘" 날짜

  const email   = user?.email;
  const canLoad = Boolean(user) && !user.mustChangePassword;

  useEffect(() => {
    if (!canLoad) return;
    let ignore = false;
    const check = async () => {
      const today = getTodayString();
      const { year, month } = getYearMonth();
      try {
        const res = await getMyAttendance(year, month);
        if (!ignore) setDoneDate(res.data.some(a => a.createdDate === today) ? today : null);
      } catch {
        // 조회 실패는 무시 (퀵 버튼은 + 상태로 둠)
      }
    };
    check();
    // 앱을 켜둔 채 다시 돌아왔을 때도 오늘 상태를 맞춤
    const onVisible = () => { if (document.visibilityState === "visible") check(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      ignore = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [email, canLoad, version]);

  const notifyChange = useCallback(() => setVersion(v => v + 1), []);

  const doneToday = canLoad && doneDate === getTodayString();

  return (
    <AttendanceContext.Provider value={{ doneToday, version, notifyChange }}>
      {children}
    </AttendanceContext.Provider>
  );
}

export function useAttendance() {
  return useContext(AttendanceContext);
}
