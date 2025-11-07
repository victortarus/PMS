import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import QRCodeSetup from "./QRCodeSetup";

const Login: React.FC = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loginStep, setLoginStep] = useState<
    "credentials" | "totp" | "2fa_setup"
  >("credentials");
  const [twoFactorSecret, setTwoFactorSecret] = useState<string>("");

  const { loginRequest, verifyOtp, setup2FA, verify2FASetup } = useAuth();
  const navigate = useNavigate();

  // Step 1: Username/Password login
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const result = await loginRequest(username, password);
      setUserId(result.user_id);

      if (result.requires_2fa) {
        // User has 2FA enabled, show TOTP input
        setLoginStep("totp");
      } else {
        // User doesn't have 2FA, set it up
        const { secret } = await setup2FA(result.user_id);
        setTwoFactorSecret(secret);
        setLoginStep("2fa_setup");
      }
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Login failed";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Verify TOTP for existing 2FA users
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      await verifyOtp(userId!, otp);
      navigateBasedOnRole();
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Authentication failed";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: Complete 2FA setup for new users
  const handleSetupComplete = async (totpCode: string) => {
    setError("");
    setIsLoading(true);

    try {
      await verify2FASetup(userId!, totpCode, twoFactorSecret);
      navigateBasedOnRole();
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error ? err.message : "Setup verification failed";
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const navigateBasedOnRole = () => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      const role = user.roles[0];

      if (["student", "staff", "mentor"].includes(role)) {
        navigate("/setup");
      } else if (role === "client") {
        navigate("/projects");
      } else {
        navigate("/");
      }
    }
  };

  const handleBackToLogin = () => {
    setLoginStep("credentials");
    setUserId(null);
    setOtp("");
    setTwoFactorSecret("");
    setError("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <img src="/logo.jpeg" alt="logo" className="h-auto w-24" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Secure PMS</h1>
          <p className="text-gray-600 mt-2">
            {loginStep === "credentials" && "Sign in to your account"}
            {loginStep === "totp" && "Enter your authenticator code"}
            {loginStep === "2fa_setup" && "Set up two-factor authentication"}
          </p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
            <AlertCircle className="h-5 w-5 text-red-600 mr-3" />
            <span className="text-red-700 text-sm">{error}</span>
          </div>
        )}

        {/* Step 1: Username/Password Form */}
        {loginStep === "credentials" && (
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label
                htmlFor="username"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter your username"
                required
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 pr-12"
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#2f4f9e] text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        )}

        {/* Step 2: TOTP Verification for existing 2FA users */}
        {loginStep === "totp" && (
          <form onSubmit={handleVerifyOtp} className="space-y-6">
            <div>
              <label
                htmlFor="otp"
                className="block text-sm font-medium text-gray-700 mb-2"
              >
                Authenticator Code
              </label>
              <input
                id="otp"
                type="text"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-center text-lg font-mono"
                placeholder="000000"
                maxLength={6}
                required
              />
              <p className="text-sm text-gray-500 mt-2">
                Enter the 6-digit code from your authenticator app
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="submit"
                disabled={isLoading || otp.length !== 6}
                className="w-full bg-[#2f4f9e] text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? "Verifying..." : "Verify Code"}
              </button>

              <button
                type="button"
                onClick={handleBackToLogin}
                className="w-full text-gray-600 py-2 px-4 rounded-lg hover:bg-gray-50"
              >
                Back to Login
              </button>
            </div>
          </form>
        )}

        {/* Step 3: 2FA Setup for new users */}
        {loginStep === "2fa_setup" && (
          <div>
            <QRCodeSetup
              secret={twoFactorSecret}
              accountName={username}
              onSetupComplete={handleSetupComplete}
              isLoading={isLoading}
              error={error}
            />

            <button
              type="button"
              onClick={handleBackToLogin}
              className="w-full mt-4 text-gray-600 py-2 px-4 rounded-lg hover:bg-gray-50"
            >
              Back to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
