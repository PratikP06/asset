"use client";

import { useCallback, useEffect, useState } from "react";

export default function useAdminData(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const response = await fetch(url);
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload.error || "Request failed.");
        }
        if (active) setData(payload);
      } catch (err) {
        if (active) setError(err.message || "Request failed.");
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [url]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(url);
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "Request failed.");
      }
      setData(payload);
    } catch (err) {
      setError(err.message || "Request failed.");
    } finally {
      setLoading(false);
    }
  }, [url]);

  return { data, loading, error, reload };
}