import { Link } from "react-router-dom";
import type { HubArticle } from "./useHubArticles";
import "./hubtimeline.css";

interface Month {
  key: string; // "2026-12", ohne Datum "0000-00" (sortiert ans Ende)
  title: string;
  articles: HubArticle[];
}

const VIA_SHOWN = 2;

function formatVia(via: string[] = []): string | null {
  if (via.length === 0) return null;
  const rest = via.length - VIA_SHOWN;
  return `über ${via.slice(0, VIA_SHOWN).join(", ")}${rest > 0 ? ` +${rest}` : ""}`;
}

function groupByMonth(articles: HubArticle[]): Month[] {
  const months = new Map<string, Month>();

  for (const article of articles) {
    const date = article.published_at ? new Date(article.published_at) : null;
    const key = date
      ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`
      : "0000-00";

    let month = months.get(key);
    if (!month) {
      const title = date
        ? date.toLocaleDateString("de-DE", { month: "long", year: "numeric" })
        : "Datum unbekannt";
      month = { key, title, articles: [] };
      months.set(key, month);
    }
    month.articles.push(article);
  }

  return Array.from(months.values()).sort((a, b) => b.key.localeCompare(a.key));
}

interface HubTimelineProps {
  articles: HubArticle[];
  sourceNames: Map<number, string>;
}

export default function HubTimeline({ articles, sourceNames }: HubTimelineProps) {
  return (
    <div className="hub-timeline">
      {groupByMonth(articles).map((month) => (
        <section key={month.key}>
          <h3 className="hub-timeline-month">{month.title}</h3>
          <ul className="hub-timeline-list">
            {month.articles.map((a) => {
              const day = a.published_at
                ? new Date(a.published_at).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" })
                : null;
              const source = a.agency_id !== null ? sourceNames.get(a.agency_id) : undefined;

              return (
                <li key={a.id} className="hub-timeline-item">
                  <a href={a.url} target="_blank" rel="noopener noreferrer" className="hub-timeline-title">
                    {a.title}
                  </a>
                  <div className="hub-timeline-meta">
                    {[day, source, formatVia(a.via)].filter(Boolean).join(" · ")}
                    <Link to={`/articles/${a.id}/context`}>Kontext →</Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}