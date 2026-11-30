
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Auth({ mode = "login" }) {
  const [isSignup, setIsSignup] = useState(mode === "signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isSignup ? "signup" : "login";
      const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5001";

      const response = await fetch(`${baseURL}/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isSignup ? { name, email, password } : { email, password }
        ),
      });

      const data = await response.json();
      console.log("Auth response:", data);
      console.log("Onboarding completed:", data.user?.onboardingCompleted);
      if (!response.ok) {
        throw new Error(data.message || "Something went wrong");
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      navigate(
        data.user.onboardingCompleted ? "/dashboard" : "/questionnaire",
        { replace: true }
      );
    } catch (err) {
      setError(err.message || "Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-rose-50 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-2xl bg-white p-8 shadow-lg"
      >
        <Link to="/" className="text-xl font-bold text-rose-600">
          Friendly Me
        </Link>

        <h1 className="text-3xl font-bold text-gray-800">
          {isSignup ? "Create your account" : "Welcome back"}
        </h1>

        {isSignup && (
          <input
            className="w-full rounded-lg border p-3"
            placeholder="Full name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        )}

        <input
          className="w-full rounded-lg border p-3"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <input
          className="w-full rounded-lg border p-3"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={isSignup ? 8 : undefined}
          required
        />

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-rose-500 p-3  font-semibold text-white hover:bg-rose-600 disabled:opacity-60"
        >
          {loading ? "Please wait..." : isSignup ? "Sign up" : "Log in"}
        </button>

        <p className="text-center text-sm text-gray-600">
          {isSignup ? "Already have an account?" : "New to Friendly Me?"}{" "}
          <button
            type="button"
            className="font-semibold text-rose-600 "
            onClick={() => {
              setIsSignup(!isSignup);
              setError("");
            }}
          >
            {isSignup ? "Log in" : "Sign up"}
          </button>
        </p>
      </form>
    </div>
  );
}
