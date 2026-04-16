import { env } from "../config/env";
import { WsEvent } from "../api/types";

type Handler = (event: WsEvent) => void;

export function createWsConnection(handler: Handler) {
  let ws: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let attempts = 0;
  let closedManually = false;

  const connect = () => {
    ws = new WebSocket(`${env.WS_URL}?token=${env.API_TOKEN}`);

    ws.onmessage = (msg) => {
      try {
        const payload = JSON.parse(msg.data) as WsEvent;
        handler(payload);
      } catch {
        // Ignore malformed messages.
      }
    };

    ws.onclose = () => {
      if (closedManually) return;
      const delay = Math.min(1000 * 2 ** attempts, 10000);
      attempts += 1;
      reconnectTimer = setTimeout(connect, delay);
    };

    ws.onopen = () => {
      attempts = 0;
    };
  };

  connect();

  return () => {
    closedManually = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    ws?.close();
  };
}
