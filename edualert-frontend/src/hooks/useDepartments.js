import { useState, useEffect, useCallback } from "react";
import { adminApi } from "../services/adminApi";

export function useDepartments(sortBy = "name", order = "asc") {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getDepartments({ sortBy, order });
      setDepartments(res?.data?.departments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [sortBy, order]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  return { departments, loading, error, reload: fetchDepartments };
}
