import { getPotState } from "../../utils/potStage";

// 이번 달 화분: 다음 단계 화분이 흙에서부터 색이 차오르며 자란다
export default function PotProgress({ count, year, month, isCurrentMonth }) {
  const { stages, reached, next, growing, progress } = getPotState(count, year, month);

  const caption = !next
    ? (isCurrentMonth ? "꽃을 피웠어요. 이번 달 목표를 채웠습니다." : "꽃을 피운 달이에요.")
    : isCurrentMonth
      ? `${next.name}까지 ${next.goal - count}일 남았어요.`
      : reached ? `${reached.name}까지 자랐던 달이에요.` : "씨앗이 되기 전에 지나간 달이에요.";

  return (
    <div className="pot">
      <div className="pot-figure" aria-hidden="true">
        <img className="pot-base" src={growing.img} alt="" />
        <img className="pot-fill" src={growing.img} alt=""
          style={{ clipPath: `inset(${(1 - progress) * 100}% 0 0 0)` }} />
      </div>
      <div className="pot-info">
        <p className="pot-count"><strong>{count}</strong>일 인증</p>
        <p className="pot-caption">{caption}</p>
        <ol className="pot-stages">
          {stages.map(s => (
            <li key={s.name} className={count >= s.goal ? "reached" : ""}>
              {s.name} <span>{s.goal}일</span>
              {count >= s.goal && <span className="sr-only">달성</span>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
