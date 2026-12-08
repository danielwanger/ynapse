import type { MonthCount } from "./useHubArticles";
import "./hubtimeline.css";

const MONTHS_SHOWN = 12;
const MAX_BAR_PX = 56;

/** Die letzten 12 Monate bis heute; Monate ohne Artikel zählen 0. */
function lastMonths(months: MonthCount[]) {
  const counts = new Map(months.map((m) => [m.month, m.count]));
  const now = new Date();

  return Array.from({ length: MONTHS_SHOWN }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (MONTHS_SHOWN - 1 - i), 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      name: date.toLocaleDateString("de-DE", { month: "short" }),
      count: counts.get(key) ?? 0,
    };
  });
}

export default function HubMonthChart({ months }: { months: MonthCount[] }) {
  const bars = lastMonths(months);
  const max = Math.max(...bars.map((b) => b.count));
  if (max === 0) return null;

  return (
    <div className="hub-chart">
      <h3>Artikel pro Monat</h3>
      <div className="hub-chart-bars">
        {bars.map((b) => (
          <div key={b.key} className="hub-chart-column">
            <span>{b.count}</span>
            <div className="hub-chart-bar" style={{ height: (b.count / max) * MAX_BAR_PX }} />
            <span>{b.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
}