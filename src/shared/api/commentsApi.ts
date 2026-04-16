/** Комментарии к посту: постранично по cursor, создание через POST с телом { text }. */
import { apiRequest } from "./client";
import { CommentCreatedData, CommentsData } from "./types";

export async function getComments(params: { postId: string; cursor?: string; limit?: number }) {
  return apiRequest<CommentsData>(`/posts/${params.postId}/comments`, undefined, {
    limit: params.limit ?? 20,
    cursor: params.cursor,
  });
}

export async function addComment(postId: string, text: string) {
  return apiRequest<CommentCreatedData>(`/posts/${postId}/comments`, {
    method: "POST",
    body: JSON.stringify({ text }),
  });
}
