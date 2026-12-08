import { useEffect, useState } from "react";
import { api } from "../api";

export interface HubArticle {
  id: number;
  title: string;
  url: string;
  agency_id: number | null;
  published_at: string | null;
  via?: string[]; // Unterthemen, über die der Artikel hier steht
}

export interface MonthCount {
  month: string; // "2026-12"
  count: number;
}

export interface LabelCount {
  id: number;
  name: string;
  count: number;
}

export interface HubStats {
  total: number;
  source_count: number;
  latest: string | null;
  months: MonthCount[];
  children: LabelCount[];
  related: LabelCount[];
}

interface OverviewResponse extends HubStats {
  results: HubArticle[];
}

interface Agency {
  id: number;
  name: string;
}

const PAGE_SIZE = 20;

/**
 * Kennzahlen und Artikel eines Labels inkl. Unterthemen,
 * Artikel seitenweise angehängt ("Ältere anzeigen").
 * Setzt sich nicht selbst zurück: die nutzende Komponente bekommt
 * key={hub.id} und wird beim Label-Wechsel neu aufgebaut.
 */
export function useHubArticles(labelId: number, directOnly: boolean) {
  const [articles, setArticles] = useState<HubArticle[]>([]);
  const [stats, setStats] = useState<HubStats | null>(null);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    api
      .get<OverviewResponse>(`/labels/${labelId}/overview`, {
        params: { page, page_size: PAGE_SIZE, direct_only: directOnly },
        signal: controller.signal,
      })
      .then((r) => {
        setStats(r.data);
        setArticles((prev) => {
          const known = new Set(prev.map((a) => a.id));
          return [...prev, ...r.data.results.filter((a) => !known.has(a.id))];
        });
        setLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setError(true);
        setLoading(false);
      });

    return () => controller.abort();
  }, [labelId, directOnly, page, attempt]);

  const loadMore = () => {
    setLoading(true);
    setPage((p) => p + 1);
  };

  const retry = () => {
    setError(false);
    setLoading(true);
    setAttempt((n) => n + 1);
  };

  const hasMore = stats !== null && page * PAGE_SIZE < stats.total;

  return { articles, stats, loading, error, hasMore, loadMore, retry };
}

/** "https://www.theguardian.com" -> "theguardian.com"; andere Namen bleiben. */
function formatSource(name: string): string {
  return name.replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/$/, "");
}

/** agency_id -> lesbarer Quellenname */
export function useAgencyNames() {
  const [names, setNames] = useState<Map<number, string>>(new Map());

  useEffect(() => {
    const controller = new AbortController();

    api
      .get<Agency[]>("/feed/agencies", { signal: controller.signal })
      .then((r) => setNames(new Map(r.data.map((a) => [a.id, formatSource(a.name)]))))
      .catch((err) => {
        if (!controller.signal.aborted) console.error(err);
      });

    return () => controller.abort();
  }, []);

  return names;
}