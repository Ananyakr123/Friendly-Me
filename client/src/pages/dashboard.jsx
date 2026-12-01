
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../css/Dashboard.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const navItems = ["Home", "Plan", "Recipes", "Mia", "Profile"];

const getDayKey = (date) => {
  if (!date) return null;

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return null;

  const year = parsedDate.getFullYear();
  const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
  const day = String(parsedDate.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

export default function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [plan, setPlan] = useState(null);
  const [selectedDay, setSelectedDay] = useState(0);
  const [water, setWater] = useState(0);
  const [activeNav, setActiveNav] = useState("Home");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Completed days
  const [completedDays, setCompletedDays] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("friendlyMeCompletedDays") || "[]"
      );
    } catch {
      return [];
    }
  });

  // Mia chat states
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState("");

  const [chatMessages, setChatMessages] = useState([
    {
      role: "assistant",
      text: "Hi! I'm Mia ♡ You can talk to me about anything. How are you feeling today?",
    },
  ]);

  // Fetch dashboard data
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

        const response = await fetch(`${API_URL}/api/plan/current`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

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

  // Send message to Mia
  const sendChatMessage = async (e) => {
    e.preventDefault();

    const message = chatInput.trim();

    if (!message || chatLoading) return;

    const token = localStorage.getItem("token");

    if (!token) {
      setChatError("Please log in again to chat with Mia.");
      return;
    }

    const previousMessages = [...chatMessages];

    setChatMessages((prev) => [
      ...prev,
      { role: "user", text: message },
    ]);

    setChatInput("");
    setChatLoading(true);
    setChatError("");

    try {
      const response = await fetch(`${API_URL}/api/chat/message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message,
          history: previousMessages.map((msg) => ({
            role: msg.role === "assistant" ? "model" : "user",
            text: msg.text,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Mia couldn't respond. Please try again."
        );
      }

      if (!data.reply) {
        throw new Error("Mia returned an empty response.");
      }

      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", text: data.reply },
      ]);
    } catch (err) {
      console.error("Mia chat error:", err);
      setChatError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setChatLoading(false);
    }
  };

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

  // Check whether a day is completed
  const isDayCompleted = (item) => {
    const key = getDayKey(item?.date);
    return key ? completedDays.includes(key) : false;
  };

  // Mark selected day as completed
  const markDayCompleted = () => {
    const key = getDayKey(day?.date);

    if (!key || completedDays.includes(key)) return;

    const updatedDays = [...completedDays, key];

    setCompletedDays(updatedDays);

    localStorage.setItem(
      "friendlyMeCompletedDays",
      JSON.stringify(updatedDays)
    );
  };

  // Calculate consecutive completed days
  const getCurrentStreak = () => {
    let streak = 0;

    for (let i = 0; i < days.length; i++) {
      if (isDayCompleted(days[i])) {
        streak++;
      } else {
        streak = 0;
      }
    }

    return streak;
  };

  const currentStreak = getCurrentStreak();

  // Navigation handler
  const handleNavClick = (item) => {
    setActiveNav(item);

    if (item === "Profile") {
      navigate("/profile");
      return;
    }

    if (item === "Recipes") {
      navigate("/recipes");
      return;
    }

    if (item === "Home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (item === "Plan") {
      document.getElementById("today-plan")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
      return;
    }

    if (item === "Mia") {
      document.getElementById("mia-chat-section")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });

      setTimeout(() => {
        document.getElementById("mia-chat-input")?.focus();
      }, 500);
    }
  };

  const userName =
    user?.name || user?.fullName || user?.username || "friend";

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
              {day.gentleTip || "Take today one step at a time."}
            </p>
          </section>

          {/* Wellness Progress */}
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
                {day.meals?.breakfast || "Breakfast not available"}
              </h3>
              <p className="small-muted">Breakfast suggestion</p>
            </div>
          </section>

          {/* Affirmation */}
          <section className="card affirmation-card">
            <p className="eyebrow">TODAY'S REMINDER</p>
            <h3>
              {day.gentleTip || "You deserve patience and care."}
            </h3>
          </section>

          {/* Weekly Calendar */}
          <section className="card week-card span-two">
            <div className="section-heading">
              <div>
                <h2>Your week, gently</h2>
                <p className="small-muted">
                  Select a date to view that day's plan.
                </p>
              </div>
            </div>

            {/* Streak Counter */}
            <div className="streak-counter">
              <span className="streak-fire">🔥</span>
              <strong>{currentStreak} days streak</strong>
              <span>
                {currentStreak > 0
                  ? "Keep your gentle rhythm going!"
                  : "Complete a day to start your streak."}
              </span>
            </div>

            {/* Calendar Bars */}
            <div className="week-chart">
              {days.map((item, index) => (
                <button
                  key={item._id || item.dayNumber || index}
                  type="button"
                  className={`week-day ${
                    selectedDay === index ? "selected" : ""
                  } ${isDayCompleted(item) ? "completed" : ""}`}
                  onClick={() => setSelectedDay(index)}
                  aria-pressed={selectedDay === index}
                >
                  {isDayCompleted(item) && (
                    <span className="week-streak-icon">🔥</span>
                  )}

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

            {/* Done Button INSIDE Calendar */}
            <button
              type="button"
              className={`done-day-button ${
                isDayCompleted(day) ? "done" : ""
              }`}
              onClick={markDayCompleted}
              disabled={isDayCompleted(day)}
            >
              {isDayCompleted(day)
                ? "🔥 Day completed"
                : "Done for the day ♡"}
            </button>
          </section>

          {/* Today's Detailed Plan */}
          <section className="card today-card" id="today-plan">
            <h2>{formatDay(day.date)}'s plan</h2>
            <p className="selected-theme">{day.theme}</p>

            <div className="plan-row">
              <strong>Breakfast</strong>
              <span>{day.meals?.breakfast || "Not specified"}</span>
            </div>

            <div className="plan-row">
              <strong>Lunch</strong>
              <span>{day.meals?.lunch || "Not specified"}</span>
            </div>

            <div className="plan-row">
              <strong>Dinner</strong>
              <span>{day.meals?.dinner || "Not specified"}</span>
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
              <span>{day.workout?.activity || "Not specified"}</span>
            </div>

            <div className="plan-row">
              <strong>Duration</strong>
              <span>
                {day.workout?.durationMinutes ?? "—"}
                {day.workout?.durationMinutes != null ? " minutes" : ""}
              </span>
            </div>

            <div className="plan-row">
              <strong>Intensity</strong>
              <span>{day.workout?.intensity || "Not specified"}</span>
            </div>

            <div className="plan-row">
              <strong>Sleep</strong>
              <span>{day.sleepGoal || "Not specified"}</span>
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
              {day.emotionalCheckIn || "How are you feeling today?"}
            </h3>
            <p>
              {day.gentleTip || "Be kind to yourself today."}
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

        {/* Mia Chat Section */}
        <section className="mia-chat-section" id="mia-chat-section">
          <div className="mia-section-heading">
            <p className="eyebrow">YOUR FRIENDLY COMPANION</p>
            <h2>Talk to Mia ♡</h2>
            <p>
              A safe little space to share what's on your mind.
              I'm here to listen.
            </p>
          </div>

          <div className="mia-chatbox">
            <div className="mia-chat-header">
              <div>
                <strong>Mia ♡</strong>
                <span>Here for you, always</span>
              </div>
              <span className="mia-status">Online</span>
            </div>

            <div className="mia-chat-messages">
              {chatMessages.map((msg, index) => (
                <div
                  key={index}
                  className={`mia-message ${
                    msg.role === "user"
                      ? "user-message"
                      : "bot-message"
                  }`}
                >
                  {msg.text}
                </div>
              ))}

              {chatLoading && (
                <div className="mia-message bot-message">
                  Mia is thinking...
                </div>
              )}

              {chatError && (
                <p className="mia-error">{chatError}</p>
              )}
            </div>

            <form
              className="mia-chat-form"
              onSubmit={sendChatMessage}
            >
              <input
                id="mia-chat-input"
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Tell Mia what's on your mind..."
                disabled={chatLoading}
              />

              <button
                type="submit"
                disabled={chatLoading || !chatInput.trim()}
              >
                {chatLoading ? "Sending..." : "Send"}
              </button>
            </form>
          </div>

          <p className="mia-footer-note">
            You are not alone. Take things one moment at a time ♡
          </p>
        </section>
      </main>
    </div>
  );
}
