import { useEffect, useRef, useState } from "react";

// Get something and keep it as long as `key` is the same. While the next one is on its way the previous one is gone, so what you see always belongs
// to what you asked for. key null: nothing to get yet. Returns { data, failed, retry }.
export function useLoad(key, load) {
  const [state, setState] = useState({ key: null });
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(load);
  latest.current = load;
  useEffect(() => {
    if (key == null) return;
    let current = true;
    latest.current().then(
      (data) => current && setState({ key, data }),
      (error) => {
        console.error("Getting music failed", error);
        if (current) setState({ key, failed: true });
      }
    );
    return () => void (current = false);
  }, [key, attempt]);
  const own = state.key === key ? state : {};
  return { data: own.data, failed: Boolean(own.failed), retry: () => (setState({ key: null }), setAttempt((n) => n + 1)) };
}
