/**
 * Детальный пост: useQuery(["post", id]), комментарии — useInfiniteQuery (lazy load по скроллу).
 * Лайк — мутация + Reanimated + mergePostCaches (счётчики на ленте совпадают).
 * WebSocket: like_updated / comment_added обновляют кэш без перезагрузки.
 * tier=paid: комментарии не грузим, показываем заглушку (прямой заход по deep link).
 */
import { useEffect, useMemo, useState } from "react";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RootStackParamList } from "../../navigation/RootNavigator";
import { addComment, getComments } from "../../shared/api/commentsApi";
import { getPostById, toggleLike } from "../../shared/api/postsApi";
import { CommentDto, PostDto, WsEvent } from "../../shared/api/types";
import { colors, radius, sizes, spacing, typography } from "../../shared/theme/tokens";
import { incrementCommentsInFeedCaches, mergePostCaches } from "../../shared/query/postCacheSync";
import { LoadStatePanel } from "../../shared/ui/LoadStatePanel";
import { createWsConnection } from "../../shared/realtime/wsClient";

type Props = NativeStackScreenProps<RootStackParamList, "PostDetail">;

function commentsCountLabel(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return `${n} комментарий`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return `${n} комментария`;
  return `${n} комментариев`;
}

export function PostDetailScreen({ route, navigation }: Props) {
  const { postId } = route.params;
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const [commentText, setCommentText] = useState("");

  const postQuery = useQuery({
    queryKey: ["post", postId],
    queryFn: async () => (await getPostById(postId)).post,
  });

  // Платные посты: не тратим запросы на комментарии и не монтируем тяжёлый список
  const commentsEnabled = postQuery.isSuccess && postQuery.data.tier !== "paid";

  const commentsQuery = useInfiniteQuery({
    queryKey: ["comments", postId],
    queryFn: ({ pageParam }) => getComments({ postId, cursor: pageParam as string | undefined }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? lastPage.nextCursor ?? undefined : undefined),
    enabled: commentsEnabled,
  });

  const comments = useMemo(
    () => commentsQuery.data?.pages.flatMap((page) => page.comments) ?? [],
    [commentsQuery.data]
  );

  const likeScale = useSharedValue(1);
  const animatedLikeStyle = useAnimatedStyle(() => ({ transform: [{ scale: likeScale.value }] }));

  const likeMutation = useMutation({
    mutationFn: () => toggleLike(postId),
    // Оптимистичное обновление поста + всех страниц ленты с этим postId
    onMutate: async () => {
      likeScale.value = withSpring(1.28, { damping: 12, stiffness: 260 }, () => {
        likeScale.value = withSpring(1, { damping: 14, stiffness: 200 });
      });
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await queryClient.cancelQueries({ queryKey: ["post", postId] });
      const prev = queryClient.getQueryData<PostDto>(["post", postId]);
      if (prev) {
        mergePostCaches(queryClient, postId, {
          isLiked: !prev.isLiked,
          likesCount: prev.isLiked ? prev.likesCount - 1 : prev.likesCount + 1,
        });
      }
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(["post", postId], ctx.prev);
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
    onSuccess: (data) => {
      mergePostCaches(queryClient, postId, { isLiked: data.isLiked, likesCount: data.likesCount });
    },
  });

  const sendCommentMutation = useMutation({
    mutationFn: (text: string) => addComment(postId, text),
    // После отправки подтягиваем актуальные счётчики с сервера (в т.ч. карточки ленты)
    onSuccess: async () => {
      setCommentText("");
      await queryClient.invalidateQueries({ queryKey: ["post", postId] });
      await queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
  });

  // Один WS на время жизни экрана; при уходе — отписка и clear reconnect
  useEffect(() => {
    const unsubscribe = createWsConnection((event: WsEvent) => {
      const postCached = queryClient.getQueryData<PostDto>(["post", postId]);
      if (postCached?.tier === "paid") return;

      if (event.type === "like_updated" && event.postId === postId) {
        mergePostCaches(queryClient, postId, { likesCount: event.likesCount });
      }

      if (event.type === "comment_added" && event.postId === postId) {
        queryClient.setQueryData(["comments", postId], (oldData: any) => {
          if (!oldData?.pages?.length) return oldData;
          const alreadyExists = oldData.pages.some((p: any) =>
            p.comments.some((c: CommentDto) => c.id === event.comment.id)
          );
          if (alreadyExists) return oldData;
          const firstPage = oldData.pages[0];
          const postCached = queryClient.getQueryData<PostDto>(["post", postId]);
          if (postCached) {
            mergePostCaches(queryClient, postId, { commentsCount: postCached.commentsCount + 1 });
          } else {
            incrementCommentsInFeedCaches(queryClient, postId);
          }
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

  const composerBottom = Math.max(insets.bottom, spacing.sm);
  const listBottomPad = 56 + composerBottom;

  if (postQuery.isLoading) {
    return (
      <View style={[styles.center, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <ActivityIndicator color={colors.accent} />
        <Text style={styles.loadingText}>Загрузка...</Text>
      </View>
    );
  }
  if (postQuery.isError || !postQuery.data) {
    return (
      <View style={[styles.errorScreen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <LoadStatePanel
          title="Не удалось загрузить публикацию"
          buttonLabel="Повторить"
          onButtonPress={() => postQuery.refetch()}
          mascotMood="sad"
        />
      </View>
    );
  }

  const post = postQuery.data;

  if (post.tier === "paid") {
    return (
      <View style={[styles.paidBlockedRoot, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <Text style={styles.paidBlockedTitle}>Платная публикация</Text>
        <Text style={styles.paidBlockedText}>
          Просмотр и обсуждение доступны только после поддержки автора. Вернуться к ленте можно по кнопке ниже.
        </Text>
        <Pressable style={styles.paidBlockedButton} onPress={() => navigation.goBack()}>
          <Text style={styles.paidBlockedButtonText}>Назад к ленте</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.keyboardRoot}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={Platform.OS === "ios" ? 88 : 0}
    >
      <View style={styles.root}>
        <FlatList
          data={comments}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: listBottomPad }]}
          style={styles.listFlex}
          ListHeaderComponent={
            <View>
              <View style={styles.postBlock}>
                <View style={styles.authorRow}>
                  <Image source={{ uri: post.author.avatarUrl }} style={styles.avatar} />
                  <Text style={styles.authorName}>{post.author.displayName}</Text>
                </View>
                <Image source={{ uri: post.coverUrl }} style={styles.cover} />
                <Text style={styles.title}>{post.title}</Text>
                <Text style={styles.body}>{post.body}</Text>
                <View style={styles.statsRow}>
                  <Animated.View style={animatedLikeStyle}>
                    <Pressable style={styles.statChip} onPress={() => likeMutation.mutate()}>
                      <Ionicons
                        name={post.isLiked ? "heart" : "heart-outline"}
                        size={18}
                        color={post.isLiked ? colors.danger : colors.textMuted}
                      />
                      <Text style={styles.statChipText}>{post.likesCount}</Text>
                    </Pressable>
                  </Animated.View>
                  <View style={styles.statChip}>
                    <Ionicons name="chatbubble-outline" size={17} color={colors.textMuted} />
                    <Text style={styles.statChipText}>{post.commentsCount}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.commentsHeader}>
                <Text style={styles.commentsHeaderCount}>{commentsCountLabel(post.commentsCount)}</Text>
                <Pressable onPress={() => {}} hitSlop={8}>
                  <Text style={styles.commentsHeaderSort}>Сначала новые</Text>
                </Pressable>
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.commentRow}>
              <Image source={{ uri: item.author.avatarUrl }} style={styles.commentAvatar} />
              <View style={styles.commentBody}>
                <Text style={styles.commentAuthor}>{item.author.displayName}</Text>
                <Text style={styles.commentText}>{item.text}</Text>
              </View>
              <View style={styles.commentLikeCol}>
                <Ionicons name="heart-outline" size={18} color={colors.textMuted} />
              </View>
            </View>
          )}
          ItemSeparatorComponent={() => <View style={styles.commentSeparator} />}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (commentsQuery.hasNextPage && !commentsQuery.isFetchingNextPage) commentsQuery.fetchNextPage();
          }}
        />

        <View style={[styles.composer, { paddingBottom: composerBottom }]}>
          <TextInput
            style={styles.input}
            value={commentText}
            onChangeText={setCommentText}
            placeholder="Ваш комментарий"
            placeholderTextColor={colors.textSecondary}
          />
          <Pressable
            style={styles.sendIconBtn}
            onPress={() => {
              const text = commentText.trim();
              if (text.length > 0) sendCommentMutation.mutate(text);
            }}
            hitSlop={12}
          >
            <Ionicons name="send" size={22} color={colors.accent} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardRoot: { flex: 1, backgroundColor: colors.surface },
  root: { flex: 1, backgroundColor: colors.surface },
  listFlex: { flex: 1, backgroundColor: colors.surface },
  list: { paddingHorizontal: spacing.lg },
  postBlock: {
    paddingTop: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  authorRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  avatar: {
    width: sizes.avatarLg,
    height: sizes.avatarLg,
    borderRadius: sizes.avatarLg / 2,
    backgroundColor: colors.border,
  },
  authorName: { color: colors.textPrimary, ...typography.bodyStrong, fontSize: 16 },
  cover: {
    width: "100%",
    height: sizes.detailCover,
    borderRadius: radius.md,
    backgroundColor: colors.border,
  },
  title: { color: colors.textPrimary, ...typography.heroTitle },
  body: { color: colors.textPrimary, ...typography.body },
  statsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
  statChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    backgroundColor: colors.chipSurface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  statChipText: {
    ...typography.label,
    color: colors.textPrimary,
    fontSize: 13,
  },
  commentsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: spacing.md,
  },
  commentsHeaderCount: {
    ...typography.body,
    color: colors.textSecondary,
  },
  commentsHeaderSort: {
    ...typography.bodyStrong,
    color: colors.accent,
    fontSize: 14,
  },
  commentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.border,
  },
  commentBody: { flex: 1, gap: spacing.xs },
  commentAuthor: { color: colors.textPrimary, ...typography.bodyStrong },
  commentText: { color: colors.textSecondary, ...typography.body },
  commentLikeCol: { paddingTop: 2 },
  commentSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: 44,
  },
  composer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: Platform.OS === "ios" ? spacing.md : spacing.sm,
    backgroundColor: colors.surface,
    ...typography.body,
  },
  sendIconBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.surface, gap: spacing.sm },
  errorScreen: {
    flex: 1,
    backgroundColor: colors.surface,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
  loadingText: { ...typography.body, color: colors.textSecondary },
  paidBlockedRoot: {
    flex: 1,
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    justifyContent: "center",
    gap: spacing.lg,
  },
  paidBlockedTitle: {
    ...typography.heroTitle,
    textAlign: "center",
    color: colors.textPrimary,
  },
  paidBlockedText: {
    ...typography.body,
    textAlign: "center",
    color: colors.textSecondary,
  },
  paidBlockedButton: {
    alignSelf: "stretch",
    paddingVertical: spacing.md,
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    alignItems: "center",
  },
  paidBlockedButtonText: {
    ...typography.bodyStrong,
    color: colors.onAccent,
    fontSize: 16,
  },
});
