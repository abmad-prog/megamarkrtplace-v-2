import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type ProfileRow = Tables<"profiles">;
export type AppRole = "user" | "admin" | "super_admin";

export interface AuthContextValue {
  userId: string | null;
  email: string | null;
  profile: ProfileRow | null;
  roles: Array<AppRole>;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isBanned: boolean;
  isLoading: boolean;
  unreadNotifications: number;
  unreadMessages: number;
  refreshUnreadCounts: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [roles, setRoles] = useState<Array<AppRole>>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isBanned, setIsBanned] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const queryClient = useQueryClient();
  const router = useRouter();

  const loadUnreadCounts = useCallback(async (uid: string): Promise<void> => {
    const [notifRes, msgRes] = await Promise.all([
      supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", uid)
        .eq("is_read", false)
        .neq("type", "MESSAGE"),
      supabase
        .from("messages")
        .select("id", { count: "exact", head: true })
        .eq("recipient_id", uid)
        .eq("is_read", false),
    ]);
    setUnreadNotifications(notifRes.count ?? 0);
    setUnreadMessages(msgRes.count ?? 0);
  }, []);

  const loadUserDetails = useCallback(
    async (uid: string, userEmail: string | null): Promise<void> => {
      const [profileRes, rolesRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", uid),
        loadUnreadCounts(uid),
      ]);

      const loadedProfile = profileRes.data ?? null;
      if (loadedProfile?.status === "DELETED") {
        await supabase.auth.signOut();
        setUserId(null);
        setEmail(null);
        setProfile(null);
        setRoles([]);
        setIsAdmin(false);
        setIsSuperAdmin(false);
        setIsBanned(false);
        setUnreadNotifications(0);
        setUnreadMessages(0);
        setIsLoading(false);
        void router.navigate({ to: "/account/deleted", replace: true });
        return;
      }
      setUserId(uid);
      setEmail(userEmail);
      setProfile(loadedProfile);
      const roleList: Array<AppRole> = (rolesRes.data ?? []).map((r) => r.role);
      setRoles(roleList);
      setIsSuperAdmin(roleList.includes("super_admin"));
      setIsAdmin(roleList.includes("admin") || roleList.includes("super_admin"));
      setIsBanned(loadedProfile?.status === "BANNED");
      setIsLoading(false);
    },
    [loadUnreadCounts],
  );

  const refreshUnreadCounts = useCallback(async (): Promise<void> => {
    if (userId === null) {
      setUnreadNotifications(0);
      setUnreadMessages(0);
      return;
    }
    await loadUnreadCounts(userId);
  }, [loadUnreadCounts, userId]);

  const refreshProfile = useCallback(async (): Promise<void> => {
    const { data } = await supabase.auth.getUser();
    if (data.user === null) {
      setUserId(null);
      setEmail(null);
      setProfile(null);
      setRoles([]);
      setIsAdmin(false);
      setIsSuperAdmin(false);
      setIsBanned(false);
      setUnreadNotifications(0);
      setUnreadMessages(0);
      setIsLoading(false);
    } else {
      await loadUserDetails(data.user.id, data.user.email ?? null);
    }
  }, [loadUserDetails]);

  useEffect(() => {
    void refreshProfile();

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (session !== null) {
        // Private Realtime channels read this token for their database policies.
        void supabase.realtime.setAuth(session.access_token);
      }
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") {
        return;
      }
      if (event === "SIGNED_OUT" || session === null) {
        setUserId(null);
        setEmail(null);
        setProfile(null);
        setRoles([]);
        setIsAdmin(false);
        setIsSuperAdmin(false);
        setIsBanned(false);
        setUnreadNotifications(0);
        setUnreadMessages(0);
        setIsLoading(false);
        void router.invalidate();
        return;
      }
      void loadUserDetails(session.user.id, session.user.email ?? null);
      void router.invalidate();
      void queryClient.invalidateQueries();
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, [loadUserDetails, queryClient, refreshProfile, router]);

  useEffect(() => {
    if (userId === null) {
      return () => {
        // no-op
      };
    }
    const channel = supabase
      .channel(`notif-${userId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          void loadUnreadCounts(userId);
          void queryClient.invalidateQueries({ queryKey: ["notifications"] });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${userId}`,
        },
        () => {
          void loadUnreadCounts(userId);
          void queryClient.invalidateQueries({ queryKey: ["conversations", userId] });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadUnreadCounts, queryClient, userId]);

  const signOut = useCallback(async (): Promise<void> => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    setUserId(null);
    setEmail(null);
    setProfile(null);
    setRoles([]);
    setIsAdmin(false);
    setIsSuperAdmin(false);
    setIsBanned(false);
    setUnreadNotifications(0);
    setUnreadMessages(0);
    void router.navigate({ to: "/login", replace: true });
  }, [queryClient, router]);

  return (
    <AuthContext.Provider
      value={{
        userId,
        email,
        profile,
        roles,
        isAdmin,
        isSuperAdmin,
        isBanned,
        isLoading,
        unreadNotifications,
        unreadMessages,
        refreshUnreadCounts,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (ctx === null) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
