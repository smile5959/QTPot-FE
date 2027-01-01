import Navbar from "./Navbar";
import QtFab from "./QtFab";

export default function Layout({ children }) {
  return (
    <div className="layout">
      <a href="#main" className="skip-link">본문으로 건너뛰기</a>
      <Navbar />
      <main id="main" className="main-content" tabIndex={-1}>
        {children}
      </main>
      <QtFab />
    </div>
  );
}
