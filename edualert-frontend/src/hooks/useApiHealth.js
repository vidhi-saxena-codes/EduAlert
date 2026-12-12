import { useState, useEffect, useCallback } from "react";
import { adminApi } from "../services/adminApi";

export function useApiHealth(enabled = true) {
  const [status, setStatus] = useState({
    loading: enabled,
    online: false,
    databaseConnected: false,
    label: enabled ? "Checking API..." : "Local Portal"
  });

  const refresh = useCallback(async () => {
    if (!enabled) return;
    setStatus(prev => ({ ...prev, loading: true }));
    try {
      const health = await adminApi.getHealth();
      const dbConnected = health?.database === "connected";
      setStatus({
        loading: false,
        online: true,
        databaseConnected: dbConnected,
        label: dbConnected ? "API & DB Connected" : "DB Disconnected"
      });
    } catch {
      setStatus({
        loading: false,
        online: false,
        databaseConnected: false,
        label: "Backend Offline"
      });
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setStatus({
        loading: false,
        online: false,
        databaseConnected: false,
        label: "Local Portal"
      });
      return;
    }
    refresh();
  }, [enabled, refresh]);

  return { ...status, refresh };
}
