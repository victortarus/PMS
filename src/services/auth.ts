import { apiClient } from "./api";

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  roles: string[];
  permissions: string[];
  createdAt: string;
}

export interface Course {
  id: string;
  name: string;
  code: string;
}

export interface StudentPreference {
  userId: string;
  courseId: string;
  semester: string;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: string;
}

export interface TwoFactorSetupResponse {
  qr_code_image: string;
  secret_key: string;
}

export interface LoginResponse {
  access_token: string;
  is_2fa_enabled: boolean;
  user: User;
}

export interface messaqgeResponse {
  message: string;
}

export class AuthService {
  /**
   * Login - Authenticate user and store temp token for 2FA
   */
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = (await apiClient.post("/auth/login2", credentials)) as {
      response: LoginResponse;
    };

    const { access_token, user, is_2fa_enabled } = response;

    // Temporarily store token for 2FA setup
    apiClient.setToken(access_token);
    localStorage.setItem("auth_token", access_token);

    if (user) {
      localStorage.setItem("user", JSON.stringify(user));
    }

    return { access_token, user, is_2fa_enabled };
  }

  /**
   * Setup 2FA - Get QR code and secret
   */
  async setup2FA(): Promise<TwoFactorSetupResponse> {
    const response = await apiClient.get<TwoFactorSetupResponse>(
      "/auth/setup-2fa"
    );
    return response;
  }

  /**
   * Verify 2FA code
   */
  async verify2FA(
    totp_code: string
  ): Promise<{ message: string; user: User; token: string }> {
    const response = await apiClient.post("/auth/verify-2fa", { totp_code });

    if (response.auth_token && response.user) {
      await this.completeAuthentication(response.auth_token, response.user);
    }

    return response;
  }

  /**
   * Complete authentication - Store tokens and user
   */
  async completeAuthentication(token: string, user: User): Promise<void> {
    apiClient.setToken(token);
    localStorage.setItem("auth_token", token);
    localStorage.setItem("userId", user.id);
    localStorage.setItem("roles", JSON.stringify(user.roles));
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("roleInProject", user.roles[0] || "member");
  }

  /** Legacy OTP flow */
  async loginRequest(
    credentials: LoginCredentials
  ): Promise<{ message: string; user_id: string }> {
    const response = await apiClient.post("/auth/login-em", credentials);
    return response.data;
  }

  async verifyOtp(
    user_id: string,
    otp: string
  ): Promise<{ user: User; access_token: string; refresh_token: string }> {
    const response = await apiClient.post("/auth/verify-otp", { user_id, otp });
    const { access_token, refresh_token, user } = response;

    apiClient.setToken(access_token);
    localStorage.setItem("auth_token", access_token);
    localStorage.setItem("refresh_token", refresh_token);
    localStorage.setItem("userId", user.id);
    localStorage.setItem("roles", JSON.stringify(user.roles));
    localStorage.setItem("roleInProject", user.roles[0] || "member");
    localStorage.setItem("user", JSON.stringify(user));

    return { user, access_token, refresh_token };
  }

  async register(data: RegisterData): Promise<{ user: User }> {
    const response = await apiClient.post("/auth/register", data);
    return response.data;
  }

  // get profile

  async getProfile(): Promise<User> {
    const response = await apiClient.get("/auth/me");
    return response;
  }

  async updateProfile(profileData: {
    firstName: string;
    lastName: string;
  }): Promise<{ message: string }> {
    const response = await apiClient.put("/auth/update-profile", profileData);
    return response;
  }

  async updatePassword(passwordData: {
    old_password: string;
    new_password: string;
  }): Promise<{ message: string }> {
    const response = await apiClient.put("/auth/update-password", passwordData);
    return response;
  }

  async logout(): Promise<void> {
    try {
      await apiClient.post("/auth/logout", {});
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      apiClient.clearToken();
      localStorage.clear();
    }
  }

  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get("/auth/me");
    return response;
  }

  async checkUserProjectAssignment(): Promise<boolean> {
    const userId = localStorage.getItem("userId");
    if (!userId) return false;

    try {
      const response = await apiClient.get(
        `/projects/check-assignment/${userId}`
      );
      return response.hasProject;
    } catch (error) {
      console.error("Error checking project assignment:", error);
      return false;
    }
  }

  async getCourses(): Promise<Course[]> {
    const response = await apiClient.get("/projects/courses");
    return response.courses;
  }

  async updateStudentPreference(
    preference: StudentPreference
  ): Promise<{ message: string }> {
    const response = await apiClient.put(
      "/auth/student/profile/update",
      preference
    );
    return response;
  }

  isAuthenticated(): boolean {
    const token = localStorage.getItem("auth_token");
    if (!token) return false;

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      const currentTime = Date.now() / 1000;
      return payload.exp > currentTime;
    } catch (error) {
      console.error("Token validation error:", error);
      localStorage.removeItem("auth_token");
      return false;
    }
  }

  hasPermission(permission: string): boolean {
    const user = localStorage.getItem("user");
    if (!user) return false;
    const parsed = JSON.parse(user) as User;
    return parsed.permissions.includes(permission);
  }

  hasRole(role: string): boolean {
    const user = localStorage.getItem("user");
    if (!user) return false;
    const parsed = JSON.parse(user) as User;
    return parsed.roles.includes(role);
  }
}

export const authService = new AuthService();
