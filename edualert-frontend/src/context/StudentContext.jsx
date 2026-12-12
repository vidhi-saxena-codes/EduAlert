import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";
import { adminApi } from "../services/adminApi";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { useRole } from "./RoleContext";

const StudentContext = createContext(null);

const DEFAULT_STUDENT_ID = "STU2026001";

function sortStudentsAlphabetically(list) {
  return [...list].sort((a, b) =>
    String(a.name || "").localeCompare(String(b.name || "")) ||
    String(a.studentId || "").localeCompare(String(b.studentId || ""))
  );
}

export function StudentProvider({ children }) {
  const { role } = useRole();
  const isStudentRole = role === "student";
  const [activeStudentId, setActiveStudentId] = useLocalStorage(
    "edualert_active_student_id",
    DEFAULT_STUDENT_ID
  );
  const [studentOptions, setStudentOptions] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadStudentList = useCallback(async () => {
    try {
      const res = await adminApi.getStudents({ page: 1, limit: 100 });
      const raw = res.data?.students || [];
      const sorted = sortStudentsAlphabetically(raw);
      setStudentOptions(sorted);
      return sorted;
    } catch {
      return [];
    }
  }, []);

  const loadProfile = useCallback(
    async targetId => {
      const idToFetch = targetId || activeStudentId;
      if (!idToFetch) {
        setProfile(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const res = await adminApi.getStudentById(idToFetch);
        setProfile(res.data);
      } catch (err) {
        if (err.status === 404) {
          const list = await loadStudentList();
          if (list.length > 0 && list[0].studentId !== idToFetch) {
            setActiveStudentId(list[0].studentId);
            return;
          }
        }
        setProfile(null);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [activeStudentId, loadStudentList, setActiveStudentId]
  );

  useEffect(() => {
    if (!isStudentRole) return;
    loadStudentList();
  }, [isStudentRole, loadStudentList]);

  useEffect(() => {
    if (!isStudentRole) return;
    loadProfile(activeStudentId);
  }, [isStudentRole, activeStudentId, loadProfile]);

  const value = useMemo(
    () => ({
      activeStudentId,
      setActiveStudentId,
      studentOptions,
      profile,
      loading,
      error,
      reload: () => loadProfile(activeStudentId)
    }),
    [activeStudentId, setActiveStudentId, studentOptions, profile, loading, error, loadProfile]
  );

  return <StudentContext.Provider value={value}>{children}</StudentContext.Provider>;
}

export function useStudentPortal() {
  const ctx = useContext(StudentContext);
  if (!ctx) {
    throw new Error("useStudentPortal must be used within a StudentProvider.");
  }
  return ctx;
}
