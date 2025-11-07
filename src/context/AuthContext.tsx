import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { User, authService, TwoFactorSetupResponse } from "../services/auth";

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  // New 2FA methods
  login: (
    username: string,
    password: string
  ) => Promise<{
    access_token: string;
    is_2fa_enabled: boolean;
    user: User;
  }>;
  setup2FA: () => Promise<TwoFactorSetupResponse>;
  verify2FA: (code: string) => Promise<void>;
  completeAuth: (token: string, user: User) => Promise<void>;

  // Legacy OTP methods
  loginRequest: (
    username: string,
    password: string
  ) => Promise<{ message: string; user_id: string }>;
  verifyOtp: (user_id: string, otp: string) => Promise<void>;

  logout: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
  checkUserProjectAssignment: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      if (authService.isAuthenticated()) {
        try {
          const currentUser = await authService.getCurrentUser();
          setUser(currentUser);
        } catch (error) {
          console.error("Failed to get current user:", error);
          setUser(null);
        }
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const login = async (username: string, password: string) => {
    const response = await authService.login({ username, password });
    return response;
  };

  const setup2FA = async () => {
    return authService.setup2FA();
  };

  const verify2FA = async (code: string) => {
    const response = await authService.verify2FA(code);
    setUser(response.user);
  };

  const completeAuth = async (token: string, userData: User) => {
    await authService.completeAuthentication(token, userData);
    setUser(userData);
  };

  const loginRequest = async (username: string, password: string) => {
    return authService.loginRequest({ username, password });
  };

  const verifyOtp = async (user_id: string, otp: string) => {
    const { user } = await authService.verifyOtp(user_id, otp);
    setUser(user);
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  const checkUserProjectAssignment = async (): Promise<boolean> => {
    try {
      const responce = await authService.checkUserProjectAssignment();
      return responce;
    } catch (error) {
      console.error("Error checking user project assignment:", error);
      return false;
    }
  };

  const hasPermission = (permission: string): boolean =>
    user?.permissions?.includes(permission) || false;

  const hasRole = (role: string): boolean =>
    user?.roles?.includes(role) || false;

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading,
    login,
    setup2FA,
    verify2FA,
    completeAuth,
    loginRequest,
    verifyOtp,
    logout,
    hasPermission,
    hasRole,
    checkUserProjectAssignment,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
