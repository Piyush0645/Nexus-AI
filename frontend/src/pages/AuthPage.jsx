import { useState } from "react";

import {
  Sparkles,
  Mail,
  Lock,
  UserRound,
  Eye,
  EyeOff,
  ArrowRight,
  LoaderCircle,
  ShieldCheck,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

import {
  registerUser,
  loginUser,
} from "../services/api";


function AuthPage({ onLogin }) {

  const [isLogin, setIsLogin] = useState(true);

  const [name, setName] = useState("");

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");


  // Switch between login and registration
  const toggleMode = () => {

    if (loading) return;

    setIsLogin(!isLogin);

    setError("");
    setSuccess("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);

  };


  // Handle form submission
  const handleSubmit = async (event) => {

    event.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");


    // Basic validation
    if (!email.trim() || !password) {

      setError("Please fill in all required fields.");

      return;

    }


    // Registration validation
    if (!isLogin) {

      if (name.trim().length < 2) {

        setError("Please enter your full name.");

        return;

      }

      if (password.length < 8) {

        setError(
          "Password must contain at least 8 characters."
        );

        return;

      }

      if (password !== confirmPassword) {

        setError("Passwords do not match.");

        return;

      }

    }


    setLoading(true);


    try {

      // Login
      if (isLogin) {

        const data = await loginUser(
          email.trim(),
          password
        );

        if (!data.access_token || !data.user) {

          throw new Error(
            "Invalid login response."
          );

        }

        onLogin(
          data.user,
          data.access_token
        );

      }


      // Registration
      else {

        await registerUser(
          name.trim(),
          email.trim(),
          password
        );

        setSuccess(
          "Account created successfully. Please sign in."
        );

        setIsLogin(true);

        setPassword("");
        setConfirmPassword("");
        setShowPassword(false);

      }

    } catch (err) {

      const detail = err.response?.data?.detail;

      if (typeof detail === "string") {

        setError(detail);

      } else if (Array.isArray(detail)) {

        setError(
          detail.map(
            (item) => item.msg
          ).join(". ")
        );

      } else {

        setError(
          "Unable to complete your request. Please check the backend connection."
        );

      }

    } finally {

      setLoading(false);

    }

  };


  const inputClass =
    "w-full bg-zinc-900 border border-zinc-700 rounded-xl py-3 pl-11 pr-4 text-white outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-500 transition placeholder:text-zinc-600";


  return (

    <div className="min-h-screen bg-zinc-950 text-white flex items-center justify-center p-5 relative overflow-hidden">

      {/* Background decoration */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-violet-700/10 rounded-full blur-3xl pointer-events-none" />

      <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-700/10 rounded-full blur-3xl pointer-events-none" />


      {/* Authentication card */}
      <div className="relative w-full max-w-md bg-zinc-900/70 border border-zinc-800 rounded-3xl p-8 shadow-2xl backdrop-blur-xl">


        {/* Logo */}
        <div className="flex flex-col items-center mb-8">

          <div className="bg-violet-600 rounded-2xl p-4 shadow-lg shadow-violet-600/20 mb-4">

            <Sparkles size={32} />

          </div>

          <h1 className="text-3xl font-bold tracking-tight">
            Nexus AI
          </h1>

          <p className="text-zinc-500 text-sm mt-2">
            Your intelligent AI assistant
          </p>

        </div>


        {/* Heading */}
        <div className="text-center mb-6">

          <h2 className="text-2xl font-semibold">

            {isLogin
              ? "Welcome back"
              : "Create your account"}

          </h2>

          <p className="text-zinc-400 text-sm mt-2">

            {isLogin
              ? "Sign in to continue to Nexus AI"
              : "Start your journey with Nexus AI"}

          </p>

        </div>


        {/* Error message */}
        {error && (

          <div
            role="alert"
            className="flex items-start gap-3 bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm mb-5"
          >

            <AlertCircle
              size={18}
              className="shrink-0"
            />

            <span>{error}</span>

          </div>

        )}


        {/* Success message */}
        {success && (

          <div
            role="status"
            className="flex items-start gap-3 bg-green-500/10 border border-green-500/30 rounded-xl p-3 text-green-400 text-sm mb-5"
          >

            <CheckCircle
              size={18}
              className="shrink-0"
            />

            <span>{success}</span>

          </div>

        )}


        {/* Authentication form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >


          {/* Full name */}
          {!isLogin && (

            <div>

              <label
                htmlFor="name"
                className="block text-sm font-medium text-zinc-300 mb-2"
              >
                Full Name
              </label>

              <div className="relative">

                <UserRound
                  size={18}
                  className="absolute left-4 top-3.5 text-zinc-500"
                />

                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) =>
                    setName(e.target.value)
                  }
                  placeholder="Enter your full name"
                  autoComplete="name"
                  maxLength={100}
                  className={inputClass}
                  disabled={loading}
                  required
                />

              </div>

            </div>

          )}


          {/* Email */}
          <div>

            <label
              htmlFor="email"
              className="block text-sm font-medium text-zinc-300 mb-2"
            >
              Email Address
            </label>

            <div className="relative">

              <Mail
                size={18}
                className="absolute left-4 top-3.5 text-zinc-500"
              />

              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                placeholder="Enter your email"
                autoComplete="email"
                className={inputClass}
                disabled={loading}
                required
              />

            </div>

          </div>


          {/* Password */}
          <div>

            <label
              htmlFor="password"
              className="block text-sm font-medium text-zinc-300 mb-2"
            >
              Password
            </label>

            <div className="relative">

              <Lock
                size={18}
                className="absolute left-4 top-3.5 text-zinc-500"
              />

              <input
                id="password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                placeholder="Enter your password"
                autoComplete={
                  isLogin
                    ? "current-password"
                    : "new-password"
                }
                maxLength={128}
                className={`${inputClass} pr-12`}
                disabled={loading}
                required
              />

              <button
                type="button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                className="absolute right-4 top-3.5 text-zinc-500 hover:text-white"
              >

                {showPassword
                  ? <EyeOff size={18} />
                  : <Eye size={18} />}

              </button>

            </div>

          </div>


          {/* Confirm password */}
          {!isLogin && (

            <div>

              <label
                htmlFor="confirm-password"
                className="block text-sm font-medium text-zinc-300 mb-2"
              >
                Confirm Password
              </label>

              <div className="relative">

                <Lock
                  size={18}
                  className="absolute left-4 top-3.5 text-zinc-500"
                />

                <input
                  id="confirm-password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  value={confirmPassword}
                  onChange={(e) =>
                    setConfirmPassword(e.target.value)
                  }
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  maxLength={128}
                  className={inputClass}
                  disabled={loading}
                  required
                />

              </div>

              <p className="text-xs text-zinc-500 mt-2">
                Use at least 8 characters.
              </p>

            </div>

          )}


          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-xl py-3.5 font-semibold flex items-center justify-center gap-2 transition"
          >

            {loading ? (

              <>
                <LoaderCircle
                  size={20}
                  className="animate-spin"
                />

                Please wait...
              </>

            ) : (

              <>

                {isLogin
                  ? "Sign In"
                  : "Create Account"}

                <ArrowRight size={18} />

              </>

            )}

          </button>

        </form>


        {/* Switch authentication mode */}
        <div className="text-center mt-6 text-sm text-zinc-400">

          {isLogin
            ? "Don't have an account?"
            : "Already have an account?"}

          {" "}

          <button
            type="button"
            onClick={toggleMode}
            disabled={loading}
            className="text-violet-400 hover:text-violet-300 font-semibold"
          >

            {isLogin
              ? "Sign Up"
              : "Sign In"}

          </button>

        </div>


        {/* Security information */}
        <div className="flex items-center justify-center gap-2 mt-8 pt-5 border-t border-zinc-800 text-xs text-zinc-500">

          <ShieldCheck
            size={16}
            className="text-violet-400"
          />

          JWT Authentication

        </div>

      </div>

    </div>

  );

}


export default AuthPage;