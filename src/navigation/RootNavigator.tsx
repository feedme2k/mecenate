/**
 * Нативный stack: Feed без системного заголовка (свой сегмент-фильтр),
 * PostDetail с заголовком и кнопкой «Назад».
 */
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { FeedScreen } from "../features/feed/FeedScreen";
import { PostDetailScreen } from "../features/post-detail/PostDetailScreen";
import { colors, typography } from "../shared/theme/tokens";

export type RootStackParamList = {
  Feed: undefined;
  PostDetail: { postId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { color: colors.textPrimary, fontSize: typography.title.fontSize, fontWeight: "700" },
        headerTintColor: colors.textPrimary,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="Feed" component={FeedScreen} options={{ headerShown: false }} />
      <Stack.Screen name="PostDetail" component={PostDetailScreen} options={{ title: "Детальный пост" }} />
    </Stack.Navigator>
  );
}
