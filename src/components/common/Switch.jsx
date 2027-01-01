// 제목·설명·스위치 한 줄. 행 전체가 label이라 어디를 눌러도 전환됨
export default function Switch({ title, description, checked, onChange }) {
  return (
    <label className="switch-row">
      <span className="switch-text">
        <span className="switch-title">{title}</span>
        <span className="switch-desc">{description}</span>
      </span>
      <span className="toggle-switch">
        <input type="checkbox" role="switch" checked={checked}
          onChange={e => onChange(e.target.checked)} />
        <span className="toggle-slider" />
      </span>
    </label>
  );
}
