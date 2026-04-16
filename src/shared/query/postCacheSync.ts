/**
 * Синхронизация одного поста между экранами без лишних запросов:
 * ключ ленты — ["feed", filter] (несколько кэшей), деталки — ["post", id].
 * Функции ниже правят immutable-данные в кэше React Query (оптимистичные лайки, счётчики).
 */
import { InfiniteData, QueryClient } from "@tanstack/react-query";
import { PostDto, PostsData } from "../api/types";

/**
 * Обновляет один пост во всех закэшированных страницах ленты (все фильтры).
 */
export function patchPostInFeedCaches(
  queryClient: QueryClient,
  postId: string,
  patch: Partial<PostDto>
): void {
  queryClient.setQueriesData<InfiniteData<PostsData>>(
    { queryKey: ["feed"] },
    (old) => {
      if (!old?.pages) return old;
      let touched = false;
      const pages = old.pages.map((page) => ({
        ...page,
        posts: page.posts.map((p) => {
          if (p.id !== postId) return p;
          touched = true;
          return { ...p, ...patch };
        }),
      }));
      return touched ? { ...old, pages } : old;
    }
  );
}

/**
 * Синхронизирует детальный кэш поста (если есть) и все страницы ленты.
 */
export function mergePostCaches(queryClient: QueryClient, postId: string, patch: Partial<PostDto>): void {
  queryClient.setQueryData<PostDto>(["post", postId], (prev) =>
    prev ? { ...prev, ...patch } : prev
  );
  patchPostInFeedCaches(queryClient, postId, patch);
}

/**
 * Увеличивает счётчик комментариев в деталке и в карточках ленты.
 */
export function bumpPostCommentsCount(queryClient: QueryClient, postId: string): void {
  queryClient.setQueryData<PostDto>(["post", postId], (prev) => {
    if (!prev) return prev;
    const next = { ...prev, commentsCount: prev.commentsCount + 1 };
    patchPostInFeedCaches(queryClient, postId, { commentsCount: next.commentsCount });
    return next;
  });
}

/** Если детальный пост не в кэше, увеличиваем счётчик только в ленте (например, событие WS с другого экрана). */
export function incrementCommentsInFeedCaches(queryClient: QueryClient, postId: string): void {
  queryClient.setQueriesData<InfiniteData<PostsData>>(
    { queryKey: ["feed"] },
    (old) => {
      if (!old?.pages) return old;
      let touched = false;
      const pages = old.pages.map((page) => ({
        ...page,
        posts: page.posts.map((p) => {
          if (p.id !== postId) return p;
          touched = true;
          return { ...p, commentsCount: p.commentsCount + 1 };
        }),
      }));
      return touched ? { ...old, pages } : old;
    }
  );
}
