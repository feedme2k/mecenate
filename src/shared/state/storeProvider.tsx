/** React Context над singleton rootStore — доступ к MobX из компонентов через useRootStore(). */
import { createContext, PropsWithChildren, useContext } from "react";
import { rootStore, RootStore } from "./rootStore";

const StoreContext = createContext<RootStore>(rootStore);

export function StoreProvider({ children }: PropsWithChildren) {
  return <StoreContext.Provider value={rootStore}>{children}</StoreContext.Provider>;
}

export function useRootStore() {
  return useContext(StoreContext);
}
