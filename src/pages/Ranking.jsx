import { useState, useEffect } from "react";
import { BookOpen } from "@phosphor-icons/react";
import Layout from "../components/common/Layout";
import EmptyState from "../components/common/EmptyState";
import Loading from "../components/common/Loading";
import MonthNav from "../components/common/MonthNav";
import RetryError from "../components/common/RetryError";
import { getRanking } from "../api/rankingApi";
import { getYearMonth } from "../utils/dateUtils";
import { getPotState } from "../utils/potStage";

export default function Ranking() {
  const [view,      setView]      = useState(getYearMonth);
  const [result,    setResult]    = useState({ key: null, items: [], error: false });
  const [retryTick, setRetryTick] = useState(0);

  const { year, month } = view;
  const viewKey = `${year}-${month}-${retryTick}`;
  const loading = result.key !== viewKey;

  useEffect(() => {
    let ignore = false;
    getRanking(year, month)
      .then(res => { if (!ignore) setResult({ key: viewKey, items: res.data, error: false }); })
      .catch(err => {
        if (!ignore && err.response?.status !== 401) setResult({ key: viewKey, items: [], error: true });
      });
    return () => { ignore = true; };
  }, [year, month, viewKey]);

  return (
    <Layout>
      <div className="feed-column">
        <div className="page-header">
          <h1 className="page-title">월간 랭킹</h1>
          <p className="page-subtitle">한 달 동안 큐티를 인증한 날수예요</p>
        </div>

        <div className="filter-bar">
          <MonthNav year={year} month={month} onChange={(y, m) => setView({ year: y, month: m })} />
        </div>

        {loading ? (
          <Loading />
        ) : result.error ? (
          <RetryError message="랭킹을 불러오지 못했습니다." onRetry={() => setRetryTick(t => t + 1)} />
        ) : result.items.length === 0 ? (
          <EmptyState icon={BookOpen} message="이 달에는 인증 기록이 없어요." />
        ) : (
          <ol className="card ranking-list">
            {result.items.map(r => {
              const { reached } = getPotState(r.count, year, month);
              return (
                <li key={r.rank} className={r.rank <= 3 ? "top" : ""}>
                  <span className="ranking-rank">{r.rank}</span>
                  <span className="ranking-name">{r.name}</span>
                  {reached && <img src={reached.img} alt={`${reached.name} 단계`} title={reached.name} />}
                  <span className="ranking-count">{r.count}일</span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Layout>
  );
}
