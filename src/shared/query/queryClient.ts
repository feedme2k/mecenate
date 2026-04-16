/** Глобальный клиент React Query: кэш постов, ленты, комментариев; общий для всего приложения. */
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
    },
  },
});
