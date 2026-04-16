/**
 * DTO и обёртки ответов API (согласно OpenAPI тестового задания).
 * Envelope — стандартный контейнер: успех с data или ошибка с error.
 */
export type Tier = "free" | "paid";
export type FeedFilter = "all" | Tier;

export type AuthorDto = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  subscribersCount: number;
  isVerified: boolean;
};

export type PostDto = {
  id: string;
  author: AuthorDto;
  title: string;
  body: string;
  preview: string;
  coverUrl: string;
  likesCount: number;
  commentsCount: number;
  isLiked: boolean;
  tier: Tier;
  createdAt: string;
};

export type CommentDto = {
  id: string;
  postId: string;
  author: AuthorDto;
  text: string;
  createdAt: string;
};

export type Envelope<T> = { ok: true; data: T } | { ok: false; error: { code: string; message: string } };

export type PostsData = {
  posts: PostDto[];
  nextCursor: string | null;
  hasMore: boolean;
};

export type PostData = { post: PostDto };
export type LikeData = { isLiked: boolean; likesCount: number };
export type CommentsData = {
  comments: CommentDto[];
  nextCursor: string | null;
  hasMore: boolean;
};
export type CommentCreatedData = { comment: CommentDto };

export type WsEvent =
  | { type: "ping" }
  | { type: "like_updated"; postId: string; likesCount: number }
  | { type: "comment_added"; postId: string; comment: CommentDto };
