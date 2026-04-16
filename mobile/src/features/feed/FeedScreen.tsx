import { useMemo } from "react";
import { observer } from "mobx-react-lite";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { RootStackParamList } from "../../navigation/RootNavigator";
import { useRootStore } from "../../shared/state/storeProvider";
import { colors, spacing } from "../../shared/theme/tokens";
import { FeedFilter, PostDto } from "../../shared/api/types";
import { useFeedQuery } from "./hooks/useFeedQuery";

type Props = NativeStackScreenProps<RootStackParamList, "Feed">;

const FILTERS: { label: string; value: FeedFilter }[] = [
  { label: "Все", value: "all" },
  { label: "Бесплатные", value: "free" },
  { label: "Платные", value: "paid" },
];

export const FeedScreen = observer(({ navigation }: Props) => {
  const { ui } = useRootStore();
  const query = useFeedQuery(ui.feedFilter);
  const posts = useMemo(() => query.data?.pages.flatMap((page) => page.posts) ?? [], [query.data]);

  const renderPost = ({ item }: { item: PostDto }) => {
    const isLocked = item.tier === "paid";
    return (
      <Pressable style={styles.card} onPress={() => navigation.navigate("PostDetail", { postId: item.id })}>
        <View style={styles.authorRow}>
          <Image source={{ uri: item.author.avatarUrl }} style={styles.avatar} />
          <Text style={styles.authorName}>{item.author.displayName}</Text>
        </View>
        <Image source={{ uri: item.coverUrl }} style={styles.cover} />
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.preview}>{isLocked ? "Контент доступен только по подписке" : item.preview}</Text>
        <Text style={styles.meta}>❤️ {item.likesCount}  ·  💬 {item.commentsCount}</Text>
      </Pressable>
    );
  };

  if (query.isError) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Не удалось загрузить публикации</Text>
        <Pressable style={styles.retryButton} onPress={() => query.refetch()}>
          <Text style={styles.retryText}>Повторить</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={styles.filters}>
        {FILTERS.map((filter) => (
          <Pressable
            key={filter.value}
            style={[styles.filterButton, ui.feedFilter === filter.value && styles.filterButtonActive]}
            onPress={() => ui.setFeedFilter(filter.value)}
          >
            <Text style={ui.feedFilter === filter.value ? styles.filterTextActive : styles.filterText}>
              {filter.label}
            </Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        renderItem={renderPost}
        contentContainerStyle={styles.list}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
        }}
        refreshing={query.isRefetching}
        onRefresh={() => query.refetch()}
        ListEmptyComponent={!query.isLoading ? <Text style={styles.emptyText}>Постов пока нет</Text> : null}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, gap: spacing.md },
  card: { backgroundColor: colors.surface, padding: spacing.md, borderRadius: 12, gap: spacing.sm },
  authorRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  avatar: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.border },
  authorName: { color: colors.textPrimary, fontWeight: "600" },
  cover: { width: "100%", height: 180, borderRadius: 10, backgroundColor: colors.border },
  title: { color: colors.textPrimary, fontWeight: "700", fontSize: 16 },
  preview: { color: colors.textSecondary, lineHeight: 20 },
  meta: { color: colors.textSecondary, fontSize: 12 },
  filters: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  filterButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 999,
    backgroundColor: colors.surface,
  },
  filterButtonActive: { backgroundColor: colors.accent },
  filterText: { color: colors.textPrimary, fontWeight: "500" },
  filterTextActive: { color: "#FFFFFF", fontWeight: "600" },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: spacing.md },
  errorText: { color: colors.danger, fontSize: 16, fontWeight: "600" },
  retryButton: { paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, backgroundColor: colors.accent, borderRadius: 8 },
  retryText: { color: "#FFFFFF", fontWeight: "600" },
  emptyText: { textAlign: "center", color: colors.textSecondary, marginTop: spacing.xl },
});
