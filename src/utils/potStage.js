import { getDaysInMonth } from "./dateUtils";

// 화분 단계 (백엔드 BadgeService의 뱃지 기준과 동일: 10일 / 20일 / 30일, 2월은 말일)
export function getStages(year, month) {
  return [
    { name: "씨앗", goal: 10, img: "/badge-seed.png" },
    { name: "새싹", goal: 20, img: "/badge-sprout.png" },
    { name: "꽃",   goal: month === 2 ? getDaysInMonth(year, month) : 30, img: "/badge-flower.png" },
  ];
}

// 인증 일수로 현재 단계(reached)와 자라는 중인 단계(growing), 그 단계의 진행률(0~1)을 계산
export function getPotState(count, year, month) {
  const stages  = getStages(year, month);
  const reached = stages.filter(s => count >= s.goal).at(-1) ?? null;
  const next    = stages.find(s => count < s.goal) ?? null;
  if (!next) return { stages, reached, next: null, growing: reached, progress: 1 };

  const from = reached?.goal ?? 0;
  return { stages, reached, next, growing: next, progress: (count - from) / (next.goal - from) };
}
