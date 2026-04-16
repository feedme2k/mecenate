import { useEffect, useMemo, useState } from "react";
import * as Haptics from "expo-haptics";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/RootNavigator";
import { addComment, getComments } from "../../shared/api/commentsApi";
import { getPostById, toggleLike } from "../../shared/api/postsApi";
import { CommentDto, PostDto, WsEvent } from "../../shared/api/types";
import { colors, spacing } from "../../shared/theme/tokens";
import { createWsConnection } from "../../shared/realtime/wsClient";

type Props = NativeStackScreenProps<RootStackParamList, "PostDetail">;

export function PostDetailScreen({ route }: Props) {
  const { postId } = route.params;
  const queryClient = useQueryClient();
  const [commentText, setCommentText] = useState("");

  const postQuery = useQuery({
    queryKey: ["post", postId],
    queryFn: async () => (await getPostById(postId)).post,
  });

  const commentsQuery = useInfiniteQuery({
    queryKey: ["comments", postId],
    queryFn: ({ pageParam }) => getComments({ postId, cursor: pageParam as string | undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined),
  });

  const comments = useMemo(
    () => commentsQuery.data?.pages.flatMap((page) => page.comments) ?? [],
    [commentsQuery.data]
  );

  const likeScale = useSharedValue(1);
  const animatedLikeStyle = useAnimatedStyle(() => ({ transform: [{ scale: likeScale.value }] }));

  const likeMutation = useMutation({
    mutationFn: () => toggleLike(postId),
    onMutate: async () => {
      likeScale.value = withSpring(1.2, { damping: 10 }, () => {
        likeScale.value = withSpring(1);
      });
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await queryClient.cancelQueries({ queryKey: ["post", postId] });
      const prev = queryClient.getQueryData<PostDto>(["post", postId]);
      if (prev) {
        queryClient.setQueryData<PostDto>(["post", postId], {
          ...prev,
          isLiked: !prev.isLiked,
          likesCount: prev.isLiked ? prev.likesCount - 1 : prev.likesCount + 1,
        });
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(["post", postId], ctx.prev);
    },
    onSuccess: (data) => {
      queryClient.setQueryData<PostDto>(["post", postId], (current) =>
        current ? { ...current, isLiked: data.isLiked, likesCount: data.likesCount } : current
      );
    },
  });

  const sendCommentMutation = useMutation({
    mutationFn: (text: string) => addComment(postId, text),
    onSuccess: () => {
      setCommentText("");
    },
  });

  useEffect(() => {
    const unsubscribe = createWsConnection((event: WsEvent) => {
      if (event.type === "like_updated" && event.postId === postId) {
        queryClient.setQueryData<PostDto>(["post", postId], (current) =>
          current ? { ...current, likesCount: event.likesCount } : current
        );
      }

      if (event.type === "comment_added" && event.postId === postId) {
        queryClient.setQueryData(["comments", postId], (oldData: any) => {
          if (!oldData?.pages?.length) return oldData;
          const alreadyExists = oldData.pages.some((p: any) =>
            p.comments.some((c: CommentDto) => c.id === event.comment.id)
          );
          if (alreadyExists) return oldData;
          const firstPage = oldData.pages[0];
          return {
            ...oldData,
            pages: [
              { ...firstPage, comments: [event.comment, ...firstPage.comments] },
              ...oldData.pages.slice(1),
            ],
          };
        });
      }
    });
    return unsubscribe;
  }, [postId, queryClient]);

  if (postQuery.isLoading) return <View style={styles.center}><Text>Загрузка...</Text></View>;
  if (postQuery.isError || !postQuery.data) {
    return <View style={styles.center}><Text style={styles.errorText}>Не удалось загрузить публикацию</Text></View>;
  }

  const post = postQuery.data;

  return (
    <View style={styles.root}>
      <FlatList
        data={comments}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.postCard}>
            <Image source={{ uri: post.coverUrl }} style={styles.cover} />
            <Text style={styles.author}>{post.author.displayName}</Text>
            <Text style={styles.title}>{post.title}</Text>
            <Text style={styles.body}>{post.tier === "paid" ? "Контент доступен по подписке" : post.body}</Text>
            <Animated.View style={animatedLikeStyle}>
              <Pressable style={styles.likeBtn} onPress={() => likeMutation.mutate()}>
                <Text style={styles.likeText}>{post.isLiked ? "❤️" : "🤍"} {post.likesCount}</Text>
              </Pressable>
            </Animated.View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.commentItem}>
            <Text style={styles.commentAuthor}>{item.author.displayName}</Text>
            <Text style={styles.commentText}>{item.text}</Text>
          </View>
        )}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (commentsQuery.hasNextPage && !commentsQuery.isFetchingNextPage) commentsQuery.fetchNextPage();
        }}
      />

      <View style={styles.composer}>
        <TextInput
          style={styles.input}
          value={commentText}
          onChangeText={setCommentText}
          placeholder="Написать комментарий..."
        />
        <Pressable
          style={styles.sendBtn}
          onPress={() => {
            const text = commentText.trim();
            if (text.length > 0) sendCommentMutation.mutate(text);
          }}
        >
          <Text style={styles.sendText}>Отправить</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: 90 },
  postCard: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md, gap: spacing.sm },
  cover: { width: "100%", height: 220, borderRadius: 10, backgroundColor: colors.border },
  author: { color: colors.textSecondary, fontWeight: "500" },
  title: { color: colors.textPrimary, fontSize: 20, fontWeight: "700" },
  body: { color: colors.textPrimary, lineHeight: 22 },
  likeBtn: { alignSelf: "flex-start", backgroundColor: "#EEF2FF", paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: 10 },
  likeText: { color: colors.textPrimary, fontWeight: "600" },
  commentItem: { backgroundColor: colors.surface, borderRadius: 10, padding: spacing.md, gap: spacing.xs },
  commentAuthor: { color: colors.textPrimary, fontWeight: "600" },
  commentText: { color: colors.textSecondary },
  composer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    padding: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  input: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: spacing.md, backgroundColor: "#FFFFFF" },
  sendBtn: { backgroundColor: colors.accent, borderRadius: 8, paddingHorizontal: spacing.md, justifyContent: "center" },
  sendText: { color: "#FFFFFF", fontWeight: "600" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  errorText: { color: colors.danger, fontWeight: "600" },
});
