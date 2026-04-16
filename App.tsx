/**
 * Точка входа UI: порядок провайдеров важен (снаружи → внутрь):
 * SafeArea — отступы под вырезы; StoreProvider — MobX (фильтр ленты);
 * QueryClient — серверное состояние (React Query); Navigation — экраны и тема.
 */
import "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { NavigationContainer } from "@react-navigation/native";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { queryClient } from "./src/shared/query/queryClient";
import { StoreProvider } from "./src/shared/state/storeProvider";
import { appTheme } from "./src/shared/theme/tokens";

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <QueryClientProvider client={queryClient}>
          <NavigationContainer theme={appTheme}>
            <RootNavigator />
            <StatusBar style="dark" />
          </NavigationContainer>
        </QueryClientProvider>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
