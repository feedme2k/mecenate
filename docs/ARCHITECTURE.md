# Архитектура приложения Mecenate

Клиент **React Native + Expo** для ленты постов и детального просмотра: REST API, кэш **TanStack React Query**, UI-состояние фильтра в **MobX**, обновления в реальном времени по **WebSocket**.

## Стек

| Слой | Технология |
|------|------------|
| Язык | TypeScript |
| UI | React Native, Expo |
| Навигация | React Navigation (native stack) |
| Серверное состояние | TanStack React Query (queries + mutations + infinite queries) |
| Локальный UI-стейт | MobX (только таб-фильтр ленты) |
| Анимации лайка | React Native Reanimated |
| Стили | Дизайн-токены в `src/shared/theme/tokens.ts` |

## Структура каталогов

```
src/
  features/
    feed/           # Экран ленты, хук useFeedQuery, FeedLikeControl
    post-detail/    # Экран поста, комментарии, лайк, WS-подписка
  navigation/       # RootNavigator, типы маршрутов
  shared/
    api/            # client.ts, postsApi, commentsApi, types
    config/         # env (EXPO_PUBLIC_*)
    query/          # queryClient, postCacheSync (синхронизация лента ↔ деталка)
    realtime/       # WebSocket-клиент
    state/          # MobX rootStore, StoreProvider
    theme/          # tokens, appTheme для NavigationContainer
    ui/             # LoadStatePanel, MascotIllustration
App.tsx             # Провайдеры: SafeArea → MobX → React Query → Navigation
```

## Поток данных (высокий уровень)

```mermaid
flowchart TB
  subgraph ui [Экраны]
    Feed[FeedScreen]
    Detail[PostDetailScreen]
  end

  subgraph state [Состояние]
    MobX[MobX ui.feedFilter]
    RQ[React Query кэш]
  end

  subgraph network [Сеть]
    HTTP[fetch apiRequest]
    WS[WebSocket]
  end

  Feed --> MobX
  Feed --> RQ
  Detail --> RQ
  MobX -->|"меняет queryKey feed"| RQ
  RQ --> HTTP
  Detail --> WS
  WS -->|"обновляет кэш"| RQ
```

- **MobX** хранит только выбранный сегмент: «Все / Бесплатные / Платные». Список постов **не** в MobX — он целиком в React Query (`useFeedQuery` → ключ `["feed", filter]`).
- **React Query** хранит: страницы ленты (`InfiniteData`), пост `["post", postId]`, страницы комментариев `["comments", postId]`.
- **`postCacheSync.ts`** — когда меняется лайк или счётчики на деталке, те же поля обновляются в кэше ленты (и наоборот), чтобы карточки и экран поста не расходились.

## HTTP API

Все REST-вызовы идут через **`apiRequest`** в [`src/shared/api/client.ts`](../src/shared/api/client.ts):

- базовый URL и Bearer-токен из [`env`](../src/shared/config/env.ts) (`EXPO_PUBLIC_*`);
- ответы в формате `Envelope`: `{ ok: true, data }` или ошибка;
- конкретные маршруты — [`postsApi.ts`](../src/shared/api/postsApi.ts), [`commentsApi.ts`](../src/shared/api/commentsApi.ts).

## Ключи React Query

| Ключ | Назначение |
|------|------------|
| `["feed", filter]` | Бесконечная лента, `pageParam` = cursor |
| `["post", postId]` | Одна публикация |
| `["comments", postId]` | Комментарии, постранично по cursor |

Смена `filter` в MobX меняет ключ ленты → новый запрос под выбранный `tier` (или без него для «Все»).

## WebSocket

[`wsClient.ts`](../src/shared/realtime/wsClient.ts): подключение к `WS_URL` с токеном в query, разбор JSON-событий (`like_updated`, `comment_added`). На экране детали подписка живёт в `useEffect`; при размонтировании — отписка и остановка переподключения.

События обновляют кэш React Query (лайки и счётчик комментариев), без полной перезагрузки экрана.

## Навигация

[`RootNavigator.tsx`](../src/navigation/RootNavigator.tsx): stack `Feed` → `PostDetail` с параметром `postId`. Лента без системного header (свой сегмент-фильтр); деталка — с заголовком и кнопкой «Назад».

**Платные посты** (`tier === "paid"`): из ленты в деталку не переходим; при прямом открытии `PostDetail` показывается заглушка и кнопка возврата.

## Сценарии

### Лента

1. `useFeedQuery(ui.feedFilter)` подгружает страницы по `cursor`.
2. Pull-to-refresh — `refetch`; скролл вниз — `fetchNextPage`.
3. Лайк с карточки — `FeedLikeControl` → мутация `toggleLike` + `mergePostCaches` (оптимистично).

### Детальный пост

1. `useQuery(["post", postId])` — текст и мета.
2. Если пост не платный: `useInfiniteQuery` комментариев + мутация комментария; после успеха — `invalidateQueries` для поста и ленты (актуальные счётчики).
3. Лайк — мутация + Reanimated + `mergePostCaches`.
4. WS — донастройка лайков/комментариев в кэше.

## Где смотреть код

| Вопрос | Файл |
|--------|------|
| Как собирается URL запроса? | `src/shared/api/client.ts` |
| Как устроена пагинация ленты? | `src/features/feed/hooks/useFeedQuery.ts` |
| Как лента и деталка синхронизируют один пост? | `src/shared/query/postCacheSync.ts` |
| Где тема и цвета? | `src/shared/theme/tokens.ts` |
| Где провайдеры приложения? | `App.tsx` |

## Запуск и переменные окружения

См. [README.md](../README.md): `npm install`, `.env` по образцу `.env.example`, `npm run start`, Expo Go.
