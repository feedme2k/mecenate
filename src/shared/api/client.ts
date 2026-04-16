/**
 * Единый HTTP-клиент для REST API тестового бэкенда.
 * Все запросы идут через fetch + Bearer-токен; ответы в формате Envelope (см. types.ts).
 */
import { env } from "../config/env";
import { Envelope } from "./types";

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
  }
}

type QueryValue = string | number | boolean | undefined | null;

function buildQuery(query?: Record<string, QueryValue>) {
  if (!query) return "";
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  });
  return params.toString() ? `?${params.toString()}` : "";
}

/** GET/POST: path без хоста, query — объект query-string параметров. */
export async function apiRequest<T>(path: string, init?: RequestInit, query?: Record<string, QueryValue>) {
  const response = await fetch(`${env.API_BASE_URL}${path}${buildQuery(query)}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.API_TOKEN}`,
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await response.json()) as Envelope<T>;
  if (!response.ok || !payload.ok) {
    const message = payload.ok ? "Request failed" : payload.error.message;
    throw new ApiError(message, response.status);
  }

  return payload.data;
}
