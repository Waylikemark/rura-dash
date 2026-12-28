import { useCallback, useEffect, useRef, useState } from "react";
import { useHass } from "../../hass/HassContext.jsx";
import { QUEUE_PAGE, hasQueue, leaderOf, queueOf } from "../../hass/playerExtras.js";

const AGAIN_MS = 15_000;

// The queue of this player, again with every other song, and every now and then because someone else can change it too: Home Assistant does
// not report that. The old list stays until the new one is there. Returns { data, failed, reload, more }.
export function useQueue(host) {
  const { hass } = useHass();
  const latest = useRef(hass);
  latest.current = hass;
  const [state, setState] = useState({ of: null });
  const [count, setCount] = useState(QUEUE_PAGE);
  const turn = useRef(0);
  const has = hasQueue(hass, host);
  const leader = leaderOf(hass, host);
  const { media_content_id: id, media_title: title, queue_position: position, shuffle } = leader.attributes;
  const of = has ? leader.entity_id : null;
  const reload = useCallback(async () => {
    if (!of) return;
    const mine = ++turn.current; // an answer that comes late does not replace a newer one
    try {
      const data = await queueOf(latest.current, latest.current.states[of], count);
      if (mine === turn.current) setState({ of, data });
    } catch (error) {
      console.error("Getting the queue failed", of, error);
      if (mine === turn.current) setState((s) => (s.of === of && s.data ? s : { of, failed: true }));
    }
  }, [of, count]);
  useEffect(() => {
    reload();
    const t = setInterval(() => document.visibilityState === "visible" && reload(), AGAIN_MS);
    return () => (clearInterval(t), void turn.current++);
  }, [reload, id, title, position, shuffle]);
  const own = state.of === of ? state : {};
  return { has, data: own.data, failed: Boolean(own.failed), reload, more: () => setCount((n) => n + QUEUE_PAGE) };
}
