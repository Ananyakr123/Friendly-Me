import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../css/Dashboard.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const navItems = [
  "Home",
  "Plan",
  "Chat",
  "Recipes",
  "Profile",
];

export default function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [plan, setPlan] = useState(null);
  const [selectedDay, setSelectedDay] = useState(0);
  const [water, setWater] = useState(0);
  const [activeNav, setActiveNav] = useState("Home");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchDashboard() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please log in to view your dashboard.");
        }

        const storedUser = localStorage.getItem("user");

        if (storedUser) {
          try {
            setUser(JSON.parse(storedUser));
          } catch {
            setUser(null);
          }
        }

        const response = await fetch(
          `${API_URL}/api/plan/current`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load your wellness plan."
          );
        }

        if (!cancelled) {
          setPlan(data.plan || null);
          setSelectedDay(0);
        }
      } catch (err) {
        console.error("Dashboard fetch error:", err);

        if (!cancelled) {
          setError(
            err.message ||
              "Something went wrong while loading your dashboard."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchDashboard();

    return () => {
      cancelled = true;
    };
  }, []);

  const today = new Date();

  const greeting =
    today.getHours() < 12
      ? "Good morning"
      : today.getHours() < 17
        ? "Good afternoon"
        : "Good evening";

  const formattedDate = today.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const days = Array.isArray(plan?.days) ? plan.days : [];

  const day = days[selectedDay] || days[0] || null;

  const formatDay = (date) => {
    if (!date || Number.isNaN(new Date(date).getTime())) {
      return "—";
    }

    return new Date(date).toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
    });
  };

  // Navigation handler
  const handleNavClick = (item) => {
    setActiveNav(item);

    if (item === "Profile") {
      navigate("/profile");
      return;
    }

    if (item === "Home") {
      navigate("/dashboard");

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });

      return;
    }

    if (item === "Plan") {
      document.getElementById("today-plan")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });

      return;
    }

    if (item === "Chat" || item === "Recipes") {
      // These sections will be implemented separately.
      return;
    }
  };

  const userName =
    user?.name ||
    user?.fullName ||
    user?.username ||
    "friend";

  // Loading screen
  if (loading) {
    return (
      <div className="dashboard-message">
        <div className="loading-heart">♡</div>

        <h2>Preparing your wellness space...</h2>

        <p>Loading your personal plan.</p>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="dashboard-message">
        <h2>Let's get things ready</h2>

        <p>{error}</p>

        <button
          type="button"
          className="primary-button"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </div>
    );
  }

  // Empty plan screen
  if (!plan || !day || days.length === 0) {
    return (
      <div className="dashboard-message">
        <h2>Your wellness plan isn't ready yet</h2>

        <p>
          Complete your questionnaire and generate your personalized plan.
        </p>

        <button
          type="button"
          className="primary-button"
          onClick={() => navigate("/profile")}
        >
          View Profile
        </button>
      </div>
    );
  }

  // Main Dashboard
  return (
    <div className="friendly-app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">Friendly Me ♡</div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <button
              key={item}
              type="button"
              className={`nav-item ${
                activeNav === item ? "active" : ""
              }`}
              onClick={() => handleNavClick(item)}
            >
              <span className="nav-dot" />
              {item}
            </button>
          ))}
        </nav>

        <p className="sidebar-note">
          Friendly Me doesn't diagnose. It's here to support you.
        </p>
      </aside>

      {/* Main Content */}
      <main className="dashboard-main">
        {/* Header */}
        <header className="dashboard-header">
          <div>
            <p className="date-label">{formattedDate}</p>

            <h1>
              {greeting}, {userName} ♡
            </h1>

            <p className="subtitle">
              {plan.summary ||
                "A little care for yourself, one day at a time."}
            </p>
          </div>

          <button type="button" className="primary-button">
            Check in ♡
          </button>
        </header>

        {/* Dashboard Grid */}
        <div className="dashboard-grid">

          {/* Note */}
          <section className="card note-card span-two">
            <p className="eyebrow">A NOTE FOR YOU</p>

            <h2>{day.theme || "Your gentle focus"}</h2>

            <p>
              {day.gentleTip ||
                "Take today one step at a time."}
            </p>
          </section>

          {/* Wellness Plan Progress */}
          <section className="card cycle-card">
            <p className="card-label">Your wellness plan</p>

            <div className="cycle-ring">
              <span className="ring-placeholder">♡</span>
            </div>

            <h3>
              Day {day.dayNumber || selectedDay + 1} of {days.length}
            </h3>

            <p className="success-text">{formatDay(day.date)}</p>
          </section>

          {/* Water Tracker */}
          <section className="card water-card">
            <p className="card-label">Water tracker</p>

            <div className="water-count">
              <strong>{water}</strong>
              <span>/ 8 glasses</span>
            </div>

            <div className="water-dots">
              {Array.from({ length: 8 }, (_, index) => (
                <button
                  key={index}
                  type="button"
                  className={`water-dot ${
                    index < water ? "filled" : ""
                  }`}
                  aria-label={`Mark ${index + 1} glasses`}
                  aria-pressed={index < water}
                  onClick={() => setWater(index + 1)}
                />
              ))}
            </div>

            <p className="small-muted">
              Tap to update your glasses.
            </p>
          </section>

          {/* Breakfast */}
          <section className="card recipe-card">
            <div className="recipe-art" aria-hidden="true">
              ♡
            </div>

            <div>
              <p className="eyebrow green">FROM YOUR PLAN</p>

              <h3>
                {day.meals?.breakfast ||
                  "Breakfast not available"}
              </h3>

              <p className="small-muted">
                Breakfast suggestion
              </p>
            </div>
          </section>

          {/* Affirmation */}
          <section className="card affirmation-card">
            <p className="eyebrow">TODAY'S REMINDER</p>

            <h3>
              {day.gentleTip ||
                "You deserve patience and care."}
            </h3>
          </section>

          {/* Weekly Plan */}
          <section className="card week-card span-two">
            <div className="section-heading">
              <div>
                <h2>Your week, gently</h2>

                <p className="small-muted">
                  Select a date to view that day's plan.
                </p>
              </div>
            </div>

            <div className="week-chart">
              {days.map((item, index) => (
                <button
                  key={item._id || item.dayNumber || index}
                  type="button"
                  className={`week-day ${
                    selectedDay === index ? "selected" : ""
                  }`}
                  onClick={() => setSelectedDay(index)}
                  aria-pressed={selectedDay === index}
                >
                  <span
                    className="week-bar"
                    style={{
                      height: `${42 + (index % 4) * 13}px`,
                    }}
                  />

                  <span className="week-label">
                    {formatDay(item.date)}
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Today's Detailed Plan */}
          <section className="card today-card" id="today-plan">
            <h2>{formatDay(day.date)}'s plan</h2>

            <p className="selected-theme">{day.theme}</p>

            <div className="plan-row">
              <strong>Breakfast</strong>

              <span>
                {day.meals?.breakfast || "Not specified"}
              </span>
            </div>

            <div className="plan-row">
              <strong>Lunch</strong>

              <span>
                {day.meals?.lunch || "Not specified"}
              </span>
            </div>

            <div className="plan-row">
              <strong>Dinner</strong>

              <span>
                {day.meals?.dinner || "Not specified"}
              </span>
            </div>

            <div className="plan-row">
              <strong>Snacks</strong>

              <span>
                {Array.isArray(day.meals?.snacks)
                  ? day.meals.snacks.join(", ")
                  : day.meals?.snacks || "Not specified"}
              </span>
            </div>

            <div className="plan-row">
              <strong>Movement</strong>

              <span>
                {day.workout?.activity || "Not specified"}
              </span>
            </div>

            <div className="plan-row">
              <strong>Duration</strong>

              <span>
                {day.workout?.durationMinutes ?? "—"}
                {day.workout?.durationMinutes != null
                  ? " minutes"
                  : ""}
              </span>
            </div>

            <div className="plan-row">
              <strong>Intensity</strong>

              <span>
                {day.workout?.intensity || "Not specified"}
              </span>
            </div>

            <div className="plan-row">
              <strong>Sleep</strong>

              <span>
                {day.sleepGoal || "Not specified"}
              </span>
            </div>

            {day.workout?.alternative && (
              <p className="alternative">
                Gentle alternative: {day.workout.alternative}
              </p>
            )}
          </section>

          {/* Emotional Check-In */}
          <section className="card emotional-card span-two">
            <p className="eyebrow">A MOMENT FOR YOU</p>

            <h3>
              {day.emotionalCheckIn ||
                "How are you feeling today?"}
            </h3>

            <p>
              {day.gentleTip ||
                "Be kind to yourself today."}
            </p>
          </section>

          {/* Daily Goal */}
          <section className="card tip-card">
            <p className="eyebrow">TODAY'S LITTLE GOAL</p>

            <h3>
              {day.workout?.activity ||
                "Choose a comfortable movement"}
            </h3>

            <p className="small-muted">
              {day.workout?.durationMinutes ?? 0} minutes ·{" "}
              {day.workout?.intensity || "gentle"}
            </p>
          </section>

        </div>
      </main>
    </div>
  );
}