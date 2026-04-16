# Mecenate

React Native + Expo приложение для тестового задания Mecenate (этап 1 + этап 2):
- экран ленты с курсорной пагинацией, pull-to-refresh, фильтрами и обработкой ошибок;
- экран детальной публикации с лайком (анимация + haptic), комментариями и lazy load;
- real-time обновления лайков и комментариев через WebSocket.

Репозиторий: [github.com/feedme2k/mecenate](https://github.com/feedme2k/mecenate)

Документация по устройству приложения: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Технологии

- TypeScript
- Expo + React Native
- @expo/vector-icons
- React Navigation
- React Query
- MobX
- Reanimated

## Структура проекта

- `src/features/feed` — экран ленты и хуки загрузки
- `src/features/post-detail` — экран детальной публикации
- `src/shared/api` — API-клиент, типы и endpoint-методы
- `src/shared/theme` — дизайн-токены и тема навигации
- `src/shared/realtime` — WebSocket-клиент
- `src/shared/state` — MobX store и провайдер состояния
- `src/navigation` — корневой навигатор

## Дизайн-система

Базовые дизайн-токены лежат в `src/shared/theme/tokens.ts`:

- `colors` — семантические цвета (фон, поверхности, акцент, бордеры, состояния)
- `spacing` — единая шкала отступов
- `radius` и `sizes` — радиусы и повторно используемые размеры UI
- `typography` — пресеты для текста (label/body/title)
- `appTheme` — интеграция токенов с `React Navigation`

## Быстрый старт

1. Установить зависимости:
   - `npm install`
2. Создать `.env` в корне проекта на основе `.env.example`.
3. Запустить проект:
   - `npm run start`
4. Открыть приложение в Expo Go (Android/iOS) или использовать:
   - `npm run android`
   - `npm run ios`
   - `npm run web`

## Переменные окружения

Пример в `.env.example`:

- `EXPO_PUBLIC_API_BASE_URL` — базовый URL API
- `EXPO_PUBLIC_WS_URL` — URL WebSocket endpoint
- `EXPO_PUBLIC_API_TOKEN` — Bearer UUID токен

## Проверка

- TypeScript check: `npx tsc --noEmit`
