import { useEffect, useState } from "react";
import { api, apiEnabled } from "../api/client.js";
import { normalize } from "./liveStore.jsx";

export function useRecords(key, page, q = "", filter = "", sort = {}, revision, size = 6) {
  const [result, setResult] = useState({ rows: [], total: 0 });
  const [retry, setRetry] = useState(0);
  const enabled = apiEnabled && !["pages", "caseStudies", "settings"].includes(key);
  const params = { page, q, filter, size, sort: sort.key || "", direction: sort.direction === 1 ? "asc" : "desc" };
  const query = JSON.stringify(params);
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    setResult(old => ({ ...old, busy: true, error: "" }));
    const timer = setTimeout(async () => {
      try {
        const response = await api.records(key, JSON.parse(query));
        if (current) setResult({ ...response, rows: normalize(key, response.rows) });
      } catch (error) {
        if (current) setResult({ rows: [], total: 0, error: error.message });
      }
    }, q ? 200 : 0);
    return () => { current = false; clearTimeout(timer); };
  }, [enabled, key, query, revision, retry]);
  return { ...result, enabled, refresh: () => setRetry(n => n + 1) };
}
