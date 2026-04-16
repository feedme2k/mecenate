/**
 * Экран ленты: данные из useFeedQuery (курсор + фильтр из MobX ui.feedFilter).
 * Бесплатная карточка — тап по тексту/обложке ведёт в PostDetail; лайк — отдельный FeedLikeControl.
 * Платная (tier=paid) — без перехода в пост, без счётчиков лайков/комментов, заглушка на обложке.
 */
import { useMemo } from "react";
import { observer } from "mobx-react-lite";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { RootStackParamList } from "../../navigation/RootNavigator";
import { useRootStore } from "../../shared/state/storeProvider";
import { colors, radius, sizes, spacing, typography } from "../../shared/theme/tokens";
import { FeedFilter, PostDto } from "../../shared/api/types";
import { useFeedQuery } from "./hooks/useFeedQuery";
import { FeedLikeControl } from "./FeedLikeControl";
import { LoadStatePanel } from "../../shared/ui/LoadStatePanel";

type Props = NativeStackScreenProps<RootStackParamList, "Feed">;

const FILTERS: { label: string; value: FeedFilter }[] = [
  { label: "Все", value: "all" },
  { label: "Бесплатные", value: "free" },
  { label: "Платные", value: "paid" },
];

/** Таб-фильтр: меняет feedFilter → новый queryKey → React Query запрашивает другой набор постов. */
function SegmentBar({
  activeFilter,
  onSelect,
}: {
  activeFilter: FeedFilter;
  onSelect: (value: FeedFilter) => void;
}) {
  return (
    <View style={styles.segmentBar}>
      {FILTERS.map((filter) => {
        const active = activeFilter === filter.value;
        return (
          <Pressable
            key={filter.value}
            style={[styles.segmentButton, active && styles.segmentButtonActive]}
            onPress={() => onSelect(filter.value)}
          >
            <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>{filter.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export const FeedScreen = observer(({ navigation }: Props) => {
  const insets = useSafeAreaInsets();
  const { ui } = useRootStore();
  const query = useFeedQuery(ui.feedFilter);
  const posts = useMemo(() => query.data?.pages.flatMap((page) => page.posts) ?? [], [query.data]);
  const isInitialLoading = query.isPending && posts.length === 0;

  const goToPost = (postId: string) => {
    navigation.navigate("PostDetail", { postId });
  };

  const renderPost = ({ item }: { item: PostDto }) => {
    const isLocked = item.tier === "paid"; // «Приватный» пост в ТЗ — платный tier
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Image source={{ uri: item.author.avatarUrl }} style={styles.avatar} />
          <Text style={styles.authorName}>{item.author.displayName}</Text>
        </View>

        <View style={styles.coverBlock}>
          {isLocked ? (
            <>
              {/* Оверлей не кликабелен для навигации — в пост не заходим */}
              <Image source={{ uri: item.coverUrl }} style={styles.cover} blurRadius={22} />
              <View style={styles.paywallOverlay}>
                <View style={styles.paywallIconOuter}>
                  <View style={styles.paywallIconInner}>
                    <Text style={styles.paywallDollar}>$</Text>
                  </View>
                </View>
                <Text style={styles.paywallMessage}>
                  Контент скрыт пользователем. Доступ откроется после доната
                </Text>
              </View>
              <Pressable
                style={styles.donateBtn}
                onPress={() => Alert.alert("Донат", "Функция скоро будет доступна.")}
              >
                <Text style={styles.donateBtnText}>Отправить донат</Text>
              </Pressable>
            </>
          ) : (
            <Pressable onPress={() => goToPost(item.id)} accessibilityRole="button" accessibilityLabel="Открыть пост">
              <Image source={{ uri: item.coverUrl }} style={styles.cover} />
            </Pressable>
          )}
        </View>

        {isLocked ? (
          <View style={styles.cardBody}>
            <View style={styles.skeletonLine} />
            <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
          </View>
        ) : (
          <>
            <Pressable style={styles.cardBody} onPress={() => goToPost(item.id)}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.preview} numberOfLines={4}>
                {item.preview}
              </Text>
            </Pressable>
            <View style={styles.metaRowOuter}>
              <View style={styles.metaRow}>
                <FeedLikeControl post={item} />
                <Pressable
                  style={styles.statChip}
                  onPress={() => goToPost(item.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="chatbubble-outline" size={17} color={colors.textMuted} />
                  <Text style={styles.statChipText}>{item.commentsCount}</Text>
                </Pressable>
              </View>
            </View>
          </>
        )}
      </View>
    );
  };

  // Ошибка первого запроса: сегменты оставляем, чтобы сменить фильтр или повторить
  if (query.isError) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <SegmentBar activeFilter={ui.feedFilter} onSelect={(v) => ui.setFeedFilter(v)} />
        <View style={styles.stateFill}>
          <LoadStatePanel
            title="Не удалось загрузить публикации"
            buttonLabel="Повторить"
            onButtonPress={() => query.refetch()}
            mascotMood="sad"
          />
        </View>
      </View>
    );
  }

  // Первый fetch по текущему фильтру (ещё нет страниц в кэше)
  if (isInitialLoading) {
    return (
      <View style={[styles.root, { paddingTop: insets.top }]}>
        <SegmentBar activeFilter={ui.feedFilter} onSelect={(v) => ui.setFeedFilter(v)} />
        <View style={styles.stateFill}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <SegmentBar activeFilter={ui.feedFilter} onSelect={(v) => ui.setFeedFilter(v)} />
      <FlatList
        data={posts}
        // Без этого список мог бы не перерисоваться после правок кэша (лайки) с тем же data-референсом
        extraData={query.dataUpdatedAt}
        keyExtractor={(item) => item.id}
        renderItem={renderPost}
        contentContainerStyle={[styles.list, posts.length === 0 && styles.listEmptyGrow]}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) query.fetchNextPage();
        }}
        refreshing={query.isRefetching}
        onRefresh={() => query.refetch()}
        ListEmptyComponent={
          <View style={styles.emptyStateWrap}>
            <LoadStatePanel
              title="По вашему запросу ничего не найдено"
              buttonLabel="На главную"
              onButtonPress={() => {
                ui.setFeedFilter("all");
                void query.refetch();
              }}
              mascotMood="neutral"
            />
          </View>
        }
      />
    </View>
  );
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  stateFill: { flex: 1, justifyContent: "center", paddingBottom: spacing.xl },
  list: { paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  listEmptyGrow: { flexGrow: 1, justifyContent: "center", paddingTop: spacing.xl },
  emptyStateWrap: { flex: 1, minHeight: 360, justifyContent: "center" },
  segmentBar: {
    flexDirection: "row",
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
    padding: spacing.xs,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  segmentButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentButtonActive: {
    backgroundColor: colors.accent,
  },
  segmentLabel: {
    ...typography.bodyStrong,
    color: colors.textMuted,
  },
  segmentLabelActive: {
    color: colors.onAccent,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  avatar: {
    width: sizes.avatar,
    height: sizes.avatar,
    borderRadius: sizes.avatar / 2,
    backgroundColor: colors.border,
  },
  authorName: { color: colors.textPrimary, ...typography.bodyStrong },
  coverBlock: {
    position: "relative",
    width: "100%",
  },
  cover: {
    width: "100%",
    height: sizes.feedCover,
    backgroundColor: colors.border,
  },
  paywallOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingBottom: 56,
    backgroundColor: colors.overlayScrim,
    gap: spacing.md,
  },
  paywallIconOuter: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  paywallIconInner: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.onAccent,
    alignItems: "center",
    justifyContent: "center",
  },
  paywallDollar: {
    color: colors.accent,
    fontSize: 20,
    fontWeight: "700",
  },
  paywallMessage: {
    color: colors.onAccent,
    textAlign: "center",
    ...typography.body,
    lineHeight: 22,
  },
  donateBtn: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.md,
    backgroundColor: colors.accent,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.md,
    alignItems: "center",
  },
  donateBtnText: {
    color: colors.onAccent,
    ...typography.bodyStrong,
  },
  cardBody: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  title: { color: colors.textPrimary, ...typography.title },
  preview: { color: colors.textSecondary, ...typography.body },
  metaRowOuter: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  metaRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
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
  skeletonLine: {
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.chipSurface,
    width: "92%",
  },
  skeletonLineShort: {
    width: "68%",
  },
});
