"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ProjectResponse, UserResponse } from "@codevision/shared-types";
import { ApiClientError } from "@codevision/api-client";
import { apiClient } from "@/lib/api";

interface AuthContextValue {
  user: UserResponse | null;
  loading: boolean;
  projects: ProjectResponse[];
  activeProjectId: string | null;
  setActiveProjectId: (id: string | null) => void;
  refreshAuth: () => Promise<void>;
  refreshProjects: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<ProjectResponse[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const refreshProjects = useCallback(async () => {
    try {
      const list = await apiClient.listProjects();
      setProjects(list);
      setActiveProjectId((current) => {
        if (current && list.some((p) => p.id === current)) return current;
        return list[0]?.id ?? null;
      });
    } catch {
      setProjects([]);
      setActiveProjectId(null);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getMe();
      setUser(res.user);
      await refreshProjects();
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setUser(null);
      } else {
        setUser(null);
      }
      setProjects([]);
      setActiveProjectId(null);
    } finally {
      setLoading(false);
    }
  }, [refreshProjects]);

  const logout = useCallback(async () => {
    try {
      await apiClient.logout();
    } finally {
      setUser(null);
      setProjects([]);
      setActiveProjectId(null);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        projects,
        activeProjectId,
        setActiveProjectId,
        refreshAuth,
        refreshProjects,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
