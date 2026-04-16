import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { FeedScreen } from "../features/feed/FeedScreen";
import { PostDetailScreen } from "../features/post-detail/PostDetailScreen";

export type RootStackParamList = {
  Feed: undefined;
  PostDetail: { postId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Feed" component={FeedScreen} options={{ title: "Mecenate" }} />
      <Stack.Screen name="PostDetail" component={PostDetailScreen} options={{ title: "Публикация" }} />
    </Stack.Navigator>
  );
}
