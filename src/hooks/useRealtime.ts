import { useState, useEffect } from "react";
import { storage } from "../lib/storage";
import { useAuth } from "../context/AuthContext";
export function useRealtime<T>(key: string) {
  const { user } = useAuth();
  const [data, setData] = useState<T>();
  useEffect(() => {
    if (user) return storage.onUpdate(key, (rows) => setData(rows as T));
  }, [key, user]);
  return data;
}
