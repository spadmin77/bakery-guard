import { useCallback, useSyncExternalStore } from "react";
import { storage } from "../lib/storage";
import { identity, useAuth } from "../context/AuthContext";

export function useRealtime<T>(key: string) {
  const { user } = useAuth();
  const scope = user ? identity(user) : "";
  const subscribe = useCallback(
    (notify: () => void) => storage.onUpdate(key, scope, notify),
    [key, scope],
  );
  return useSyncExternalStore(subscribe, () => storage.snapshot(key, scope)) as
    T | undefined;
}
