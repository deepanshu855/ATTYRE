import { useEffect, useState } from "react";

export function useResource(request) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    request(controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ request, attempt, data });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ request, attempt, error });
    });
    return () => controller.abort();
  }, [request, attempt]);
  const current = result?.request === request && result.attempt === attempt ? result : null;
  return { data: current?.data, error: current?.error, loading: !current, retry: () => setAttempt(n => n + 1) };
}
