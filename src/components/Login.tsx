import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle, Shield, Key } from "lucide-react";
import { useAuth } from "../context/AuthContext";

type AuthStep = "credentials" | "setup2fa" | "verify2fa" | "scan2fa";

const Login: React.FC = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // 2FA states
  const [authStep, setAuthStep] = useState<AuthStep>("credentials");
  const [twoFACode, setTwoFACode] = useState("");
  const [qrData, setQrData] = useState<{
    qr_code_image: string;
    secret_key: string;
  } | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [accessToken, setAccessToken] = useState("");

  const {
    login,
    setup2FA,
    verify2FA,
    completeAuth,
    checkUserProjectAssignment,
  } = useAuth();
  const navigate = useNavigate();

  // Step 1: Login with credentials
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const response = await login(username, password);

      setAccessToken(response.access_token);
      setUserData(response.user);

      if (response.is_2fa_enabled) {
        setAuthStep("verify2fa");
      } else {
        setAuthStep("setup2fa");
      }
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: Setup 2FA (optional for new users)
  const handleSetup2FA = async () => {
    setError("");
    setIsLoading(true);

    try {
      const response = await setup2FA();
      setQrData(response);
      setAuthStep("scan2fa");
    } catch (err: any) {
      setError(err.message || "2FA setup failed");
    } finally {
      setIsLoading(false);
    }
  };

  // Step 3: Skip 2FA setup
  const handleSkip2FA = async () => {
    await completeAuth(accessToken, userData);
    navigateBasedOnRole(userData.roles[0]);
  };

  // Step 4: Verify 2FA code
  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (twoFACode.length !== 6) return;

    setError("");
    setIsLoading(true);

    try {
      await verify2FA(twoFACode);
      await completeAuth(accessToken, userData);
      navigateBasedOnRole(userData.roles[0]);
    } catch (err: any) {
      setError(err.message || "2FA verification failed");
      setTwoFACode("");
    } finally {
      setIsLoading(false);
    }
  };

  // const navigateBasedOnRole = (role: string) => {
  //   if (["student", "staff", "mentor"].includes(role)) {
  //     navigate("/setup");
  //   } else if (role === "client") {
  //     navigate("/projects");
  //   } else {
  //     navigate("/");
  //   }
  // };

  // const navigateBasedOnRole = async (role: string) => {
  //   const routeMap: Record<string, () => Promise<void> | void> = {
  //     student: async () => {
  //       try {
  //         const hasProject = await checkUserProjectAssignment();
  //         navigate(hasProject ? "/projects" : "/setup");
  //       } catch (error) {
  //         console.error("Error checking project assignment:", error);
  //         navigate("/error");
  //       }
  //     },
  //     client: () => navigate("/projects"),
  //     staff: () => navigate("/projects"),
  //     mentor: () => navigate("/projects"),
  //   };

  //   const handler = routeMap[role];

  //   if (handler) {
  //     await handler();
  //   } else {
  //     navigate("/projects");
  //   }
  // };
  const navigateBasedOnRole = async (role: string) => {
    // if (["student"].includes(role)) {

    if (
      role === "student" ||
      role === "staff" ||
      role === "mentor" ||
      role === "client"
    ) {
      // Check if user is already assigned to a project
      const hasProject = await checkUserProjectAssignment();

      if (hasProject === true) {
        // User already has a project, redirect to projects page
        navigate("/projects");
      }
      if (role === "client") {
        navigate("/projects");
      } else {
        // User needs to join a project, redirect to setup
        navigate("/setup");
      }
    } else {
      navigate("/");
    }
  };

  const handleBackToLogin = () => {
    setAuthStep("credentials");
    setUsername("");
    setPassword("");
    setTwoFACode("");
    setQrData(null);
    setError("");
    setAccessToken("");
    setUserData(null);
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
            {authStep === "credentials" && "Sign in to your account"}
            {authStep === "setup2fa" && "Secure your account"}
            {authStep === "scan2fa" && "Scan QR code"}
            {authStep === "verify2fa" && "Enter authentication code"}
          </p>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
            <AlertCircle className="h-5 w-5 text-red-600 mr-3 flex-shrink-0" />
            <span className="text-red-700 text-sm">{error}</span>
          </div>
        )}

        {/* Step 1: Login Form */}
        {authStep === "credentials" && (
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

            {/* Forgot Password Link */}
            <div className="text-center mt-2">
              <Link
                to="/forgot-password"
                className="text-blue-500 hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#2f4f9e] text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        )}

        {/* Step 2: Setup 2FA Prompt */}
        {authStep === "setup2fa" && (
          <div className="space-y-6">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-green-100 p-3 rounded-full">
                <Shield className="w-8 h-8 text-green-600" />
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-800">
                Welcome,{" "}
                <strong>
                  {userData?.firstName} {userData?.lastName}
                </strong>
                ! We recommend setting up 2FA to protect your account.
              </p>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleSetup2FA}
                disabled={isLoading}
                className="w-full bg-[#2f4f9e] text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {isLoading
                  ? "Setting up..."
                  : "Setup Two-Factor Authentication"}
              </button>

              <button
                onClick={handleSkip2FA}
                className="w-full bg-gray-100 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Skip for Now
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Scan QR Code */}
        {authStep === "scan2fa" && qrData && (
          <div className="space-y-6">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-purple-100 p-3 rounded-full">
                <Key className="w-8 h-8 text-purple-600" />
              </div>
            </div>

            <div className="bg-white border-2 border-gray-200 rounded-lg p-4 flex items-center justify-center">
              <img
                src={qrData.qr_code_image}
                alt="2FA QR Code"
                className="w-64 h-64"
              />
            </div>

            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <p className="text-xs text-gray-600 mb-2 font-medium">
                Manual Entry Key:
              </p>
              <code className="text-sm font-mono bg-white px-3 py-2 rounded border border-gray-300 block break-all">
                {qrData.secret_key}
              </code>
            </div>

            <form onSubmit={handleVerify2FA} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter 6-digit code from your app
                </label>
                <input
                  type="text"
                  value={twoFACode}
                  onChange={(e) =>
                    setTwoFACode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-center text-2xl font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="000000"
                  maxLength={6}
                  autoFocus
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || twoFACode.length !== 6}
                className="w-full bg-[#2f4f9e] text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {isLoading ? "Verifying..." : "Verify & Enable 2FA"}
              </button>
            </form>
          </div>
        )}

        {/* Step 4: Verify 2FA (for returning users) */}
        {authStep === "verify2fa" && (
          <div className="space-y-6">
            <div className="flex items-center justify-center mb-4">
              <div className="bg-indigo-100 p-3 rounded-full">
                <Key className="w-8 h-8 text-indigo-600" />
              </div>
            </div>

            <form onSubmit={handleVerify2FA} className="space-y-6">
              <div>
                <label
                  htmlFor="twoFACode"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  6-digit authentication code
                </label>
                <input
                  id="twoFACode"
                  type="text"
                  value={twoFACode}
                  onChange={(e) =>
                    setTwoFACode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-center text-2xl font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="000000"
                  maxLength={6}
                  autoFocus
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || twoFACode.length !== 6}
                className="w-full bg-[#2f4f9e] text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {isLoading ? "Verifying..." : "Verify Code"}
              </button>

              <button
                type="button"
                onClick={handleBackToLogin}
                className="w-full text-gray-600 text-sm hover:text-gray-800"
              >
                Back to Login
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
