/**
 * MobX: только UI-состояние, не пришедшее с сервера (здесь — таб-фильтр ленты).
 * Список постов живёт в React Query (useFeedQuery).
 */
import { makeAutoObservable } from "mobx";
import { FeedFilter } from "../api/types";

class UiStore {
  /** Текущий сегмент: Все | Бесплатные | Платные — влияет на queryKey и запрос getPosts. */
  feedFilter: FeedFilter = "all";

  constructor() {
    makeAutoObservable(this);
  }

  setFeedFilter(value: FeedFilter) {
    this.feedFilter = value;
  }
}

export class RootStore {
  ui = new UiStore();
}

export const rootStore = new RootStore();
