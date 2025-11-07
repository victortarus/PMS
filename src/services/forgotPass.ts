import { apiClient } from "./api";

interface ForgotPasswordData {
  email: string;
}

interface ResetPasswordData {
  token: string;
  password: string;
}

export const forgotPassService = {
  async requestReset(data: ForgotPasswordData): Promise<{ message: string }> {
    return apiClient.post("/auth/forgot-password", data);
  },

  async resetPassword(data: ResetPasswordData): Promise<{ message: string }> {
    return apiClient.post("/auth/reset-password", data);
  },
};
