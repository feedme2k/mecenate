/** Методы к ресурсу `/posts`: лента с курсором, карточка поста, лайк. */
import { apiRequest } from "./client";
import { FeedFilter, LikeData, PostData, PostsData } from "./types";

/** Лента: filter=all → tier не передаётся; иначе в query уходит free|paid. */
export async function getPosts(params: { cursor?: string; limit?: number; filter: FeedFilter }) {
  const tier = params.filter === "all" ? undefined : params.filter;
  return apiRequest<PostsData>("/posts", undefined, {
    limit: params.limit ?? 10,
    cursor: params.cursor,
    tier,
  });
}

export async function getPostById(postId: string) {
  return apiRequest<PostData>(`/posts/${postId}`);
}

export async function toggleLike(postId: string) {
  return apiRequest<LikeData>(`/posts/${postId}/like`, { method: "POST" });
}
