/** Публичные переменные Expo: задаются в корневом `.env`, иначе — дефолты тестового стенда. */
const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://k8s.mectest.ru/test-app";
const WS_URL = process.env.EXPO_PUBLIC_WS_URL ?? "wss://k8s.mectest.ru/test-app/ws";
const API_TOKEN =
  process.env.EXPO_PUBLIC_API_TOKEN ?? "550e8400-e29b-41d4-a716-446655440000";

export const env = {
  API_BASE_URL,
  WS_URL,
  API_TOKEN,
};
