import { makeAutoObservable } from "mobx";
import { FeedFilter } from "../api/types";

class UiStore {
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
