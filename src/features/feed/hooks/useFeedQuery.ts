/**
 * Лента: бесконечный список страниц по cursor (курсорная пагинация).
 * pageParam = nextCursor предыдущей страницы; первая загрузка — без cursor.
 */
import { useInfiniteQuery } from "@tanstack/react-query";
import { FeedFilter } from "../../../shared/api/types";
import { getPosts } from "../../../shared/api/postsApi";

export function useFeedQuery(filter: FeedFilter) {
  return useInfiniteQuery({
    queryKey: ["feed", filter],
    queryFn: ({ pageParam }) => getPosts({ filter, cursor: pageParam as string | undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined),
  });
}
