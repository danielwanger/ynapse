// TopicHubPage.tsx
import { useEffect, useState } from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { api } from "../api";
import { LabelResources } from "./LabelResources";
import HubTimeline from "./HubTimeline";
import HubMonthChart from "./HubMonthChart";
import HubSidebar from "./HubSidebar";
import { useHubArticles, useAgencyNames } from "./useHubArticles";
import "./topichub.css";
import "./hubtimeline.css";

type ResourceType = "wikipedia" | "organization" | "tool" | "general";

interface LabelResource {
  url: string;
  title: string;
  description?: string;
  resource_type: ResourceType;
}

interface LabelRef {
  id: number;
  name: string;
}

interface HubData {
  id: number;
  name: string;
  label_type: "topic" | "country";
  parents: LabelRef[];
}

export default function TopicHubPage() {
  const { labelId } = useParams<{ labelId: string }>();
  // Schalter steht in der URL (?direct=1), damit geteilte Links dieselbe Ansicht zeigen
  const [searchParams, setSearchParams] = useSearchParams();
  const directOnly = searchParams.get("direct") === "1";

  const [hub, setHub] = useState<HubData | null>(null);
  const [loadingHub, setLoadingHub] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!labelId) return;
    const controller = new AbortController();

    setLoadingHub(true);
    setNotFound(false);
    api
      .get<HubData>(`/labels/${labelId}/hub`, { signal: controller.signal })
      .then((r) => setHub(r.data))
      .catch((err) => {
        if (err.name !== "CanceledError" && err.code !== "ERR_CANCELED") {
          setNotFound(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingHub(false);
      });

    return () => controller.abort();
  }, [labelId]);

  if (loadingHub) return <div className="page">Lade…</div>;
  if (notFound || !hub) return <div className="page">Label nicht gefunden.</div>;

  // key: bei Label-Wechsel oder Schalter wird der Inhalt samt Zustand neu aufgebaut
  return (
    <HubContent
      key={`${hub.id}:${directOnly}`}
      hub={hub}
      directOnly={directOnly}
      onDirectOnlyChange={(value) => setSearchParams(value ? { direct: "1" } : {}, { replace: true })}
    />
  );
}

interface HubContentProps {
  hub: HubData;
  directOnly: boolean;
  onDirectOnlyChange: (value: boolean) => void;
}

function HubContent({ hub, directOnly, onDirectOnlyChange }: HubContentProps) {
  const { articles, stats, loading, error, hasMore, loadMore, retry } = useHubArticles(hub.id, directOnly);
  const sourceNames = useAgencyNames();
  const [resources, setResources] = useState<LabelResource[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    api
      .get<LabelResource[]>(`/labels/${hub.id}/resources`, { signal: controller.signal })
      .then((r) => setResources(r.data))
      .catch((err) => {
        if (err.name !== "CanceledError" && err.code !== "ERR_CANCELED") {
          setResources([]);
        }
      });

    return () => controller.abort();
  }, [hub.id]);

  return (
    <div className="page hub-page">
      {hub.parents.length > 0 && (
        <div className="hub-breadcrumb">
          {hub.parents.map((p, i) => (
            <span key={p.id}>
              <Link to={`/topics/${p.id}`}>{p.name}</Link>
              {i < hub.parents.length - 1 && <span className="hub-breadcrumb-sep">, </span>}
            </span>
          ))}
        </div>
      )}

      <div className="hub-header">
        <h1>{hub.name}</h1>
        <span className="hub-type-badge">{hub.label_type}</span>
      </div>
      <div className="hub-meta">
        {stats?.latest && <span>Letzter Artikel am {new Date(stats.latest).toLocaleDateString("de-DE")}</span>}
        {stats && (
          <span>
            {stats.total} Artikel · {stats.source_count} Quellen
          </span>
        )}
        <Link to={`/feed?${hub.label_type}=${hub.id}`} className="hub-graph-link">
          Im Feed filtern →
        </Link>
        <Link to={`/graph?${hub.label_type}=${hub.id}`} className="hub-graph-link">
          Graph anzeigen →
        </Link>
      </div>

      <label className="hub-direct-toggle">
        <input type="checkbox" checked={directOnly} onChange={(e) => onDirectOnlyChange(e.target.checked)} />
        Nur direkt zugeordnet
      </label>

      <LabelResources resources={resources} />

      {stats && <HubMonthChart months={stats.months} />}

      <div className="hub-layout">
        <div className="hub-main">
          <HubTimeline articles={articles} sourceNames={sourceNames} />

          {loading && <div className="loading-hint">Lade…</div>}
          {error && (
            <div className="loading-hint">
              Artikel konnten nicht geladen werden. <button onClick={retry}>Erneut versuchen</button>
            </div>
          )}
          {!loading && !error && articles.length === 0 && (
            <div className="loading-hint">
              {directOnly ? "Keine direkt zugeordneten Artikel." : "Keine Artikel zu diesem Label."}
            </div>
          )}
          {!loading && !error && hasMore && (
            <button className="hub-more" onClick={loadMore}>
              Ältere anzeigen
            </button>
          )}
        </div>

        {stats && <HubSidebar childTopics={stats.children} related={stats.related} />}
      </div>
    </div>
  );
}