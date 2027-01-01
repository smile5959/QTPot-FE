import { Link, NavLink, useNavigate } from "react-router-dom";
import { CalendarDots, GearSix, House, Trophy, User } from "@phosphor-icons/react";
import { useAuth } from "../../context/AuthContext";

const NAV_LINKS = [
  { to: "/feed",      label: "피드",     icon: House },
  { to: "/dashboard", label: "대시보드", icon: CalendarDots },
  { to: "/ranking",   label: "랭킹",     icon: Trophy },
  { to: "/profile",   label: "내 기록",  icon: User },
];
const ADMIN_LINK = { to: "/admin", label: "관리자", icon: GearSix };

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate         = useNavigate();
  const links = user?.role === "ADMIN" ? [...NAV_LINKS, ADMIN_LINK] : NAV_LINKS;

  return (
    <>
      <header className="navbar">
        <Link to="/feed" className="navbar-brand" translate="no">✝ QTPot</Link>

        {user && (
          <>
            {/* 데스크탑 전용 링크 */}
            <nav className="navbar-links" aria-label="주요 메뉴">
              {links.map(({ to, label }) => (
                <NavLink key={to} to={to}>{label}</NavLink>
              ))}
            </nav>

            <div className="navbar-right">
              <span className="navbar-user">
                {user.name}
                {(user.role === "LEADER" || user.role === "ADMIN") && (
                  <span className="chip">{user.role === "ADMIN" ? "관리자" : "리더"}</span>
                )}
              </span>
              <button type="button" className="logout-btn"
                onClick={() => { logout(); navigate("/login"); }}>
                로그아웃
              </button>
            </div>
          </>
        )}
      </header>

      {/* 모바일 하단 탭바 */}
      {user && (
        <nav className="bottom-nav" aria-label="주요 메뉴">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className="bottom-nav-item">
              {({ isActive }) => (
                <>
                  <Icon size={24} weight={isActive ? "fill" : "regular"} aria-hidden="true" />
                  <span className="bottom-nav-label">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      )}
    </>
  );
}
