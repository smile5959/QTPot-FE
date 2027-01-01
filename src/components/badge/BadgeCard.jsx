import { getStages } from "../../utils/potStage";

export default function BadgeCard({ badge }) {
  const [year, month] = badge.month.split("-").map(Number);
  // 이름에 단계 키워드가 없는 옛 뱃지는 기본 화분으로 표시
  const stage = getStages(year, month).find(s => badge.badgeName?.includes(s.name));

  return (
    <li className="badge">
      <img src={stage?.img ?? "/pot-badge.png"} alt="" loading="lazy" />
      <p className="badge-name">{badge.badgeName}</p>
      <p className="badge-month">{year}년 {month}월</p>
      {stage && <p className="badge-month">{stage.goal}일 달성</p>}
    </li>
  );
}
