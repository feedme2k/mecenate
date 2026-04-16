# Mecenate Test App

React Native + Expo приложение для тестового задания Mecenate (этап 1 + этап 2):
- экран ленты с курсорной пагинацией, pull-to-refresh, фильтрами и обработкой ошибок;
- экран детальной публикации с лайком (анимация + haptic), комментариями и lazy load;
- real-time обновления лайков/комментариев через WebSocket.

## Технологии

- TypeScript
- Expo + React Native
- React Navigation
- React Query
- MobX
- Reanimated 2

## Структура проекта

- `mobile/` — приложение Expo
- `mobile/src/features/feed` — лента публикаций
- `mobile/src/features/post-detail` — детальный экран поста
- `mobile/src/shared/api` — API-клиент и endpoint-методы
- `mobile/src/shared/realtime` — websocket-клиент

## Быстрый старт

1. Установить зависимости:
   - `cd mobile`
   - `npm install`
2. Создать `.env` в папке `mobile` на основе `.env.example`.
3. Запустить проект:
   - `npm run start`
4. Открыть в Expo Go (Android/iOS) или через web/android/ios команды Expo.

## Переменные окружения

Пример в `mobile/.env.example`:

- `EXPO_PUBLIC_API_BASE_URL` — базовый URL API
- `EXPO_PUBLIC_WS_URL` — URL websocket endpoint
- `EXPO_PUBLIC_API_TOKEN` — Bearer UUID токен

## Проверка

- TypeScript check: `cd mobile && npx tsc --noEmit`
