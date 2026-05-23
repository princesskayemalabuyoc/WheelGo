import { createContext, useContext, ReactNode } from "react";
import { useGetMe, useLogout, getGetMeQueryKey, User } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAdmin: boolean;
  isRenter: boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useGetMe({
    query: {
      retry: false,
      staleTime: Infinity,
    } as any
  });

  const logoutMutation = useLogout();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSuccess: () => {
        // Clear the cached user immediately so no stale role data lingers
        queryClient.setQueryData(getGetMeQueryKey(), null);
        queryClient.removeQueries({ queryKey: getGetMeQueryKey() });
        setLocation("/login");
        toast({ title: "Logged out successfully" });
      }
    });
  };

  const value = {
    user: user || null,
    isLoading,
    isAdmin: user?.role === "admin",
    isRenter: user?.role === "renter",
    logout: handleLogout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
