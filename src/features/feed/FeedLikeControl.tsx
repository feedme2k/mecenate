/**
 * Изолированная зона лайка в карточке ленты: нажатие не всплывает к переходу в деталку.
 * Оптимистично обновляет mergePostCaches (лента + деталка, если открыта), при ошибке — invalidate.
 */
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { Pressable, StyleSheet, Text } from "react-native";
import { toggleLike } from "../../shared/api/postsApi";
import { PostDto } from "../../shared/api/types";
import { mergePostCaches } from "../../shared/query/postCacheSync";
import { colors, radius, spacing, typography } from "../../shared/theme/tokens";

const LIKE_SPRING_IN = { damping: 12, stiffness: 260 } as const;
const LIKE_SPRING_OUT = { damping: 14, stiffness: 200 } as const;

type Props = {
  post: PostDto;
};

export function FeedLikeControl({ post }: Props) {
  const queryClient = useQueryClient();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const mutation = useMutation({
    mutationFn: () => toggleLike(post.id),
    onMutate: async () => {
      scale.value = withSpring(1.28, LIKE_SPRING_IN, () => {
        scale.value = withSpring(1, LIKE_SPRING_OUT);
      });
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const nextLiked = !post.isLiked;
      const nextCount = post.isLiked ? post.likesCount - 1 : post.likesCount + 1;
      mergePostCaches(queryClient, post.id, { isLiked: nextLiked, likesCount: nextCount });
    },
    onError: () => {
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      queryClient.invalidateQueries({ queryKey: ["post", post.id] });
    },
    onSuccess: (data) => {
      mergePostCaches(queryClient, post.id, { isLiked: data.isLiked, likesCount: data.likesCount });
    },
  });

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        style={styles.statChip}
        onPress={() => mutation.mutate()}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons
          name={post.isLiked ? "heart" : "heart-outline"}
          size={18}
          color={post.isLiked ? colors.danger : colors.textMuted}
        />
        <Text style={styles.statChipText}>{post.likesCount}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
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
});
