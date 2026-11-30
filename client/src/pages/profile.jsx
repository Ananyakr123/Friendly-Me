
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../css/Profile.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const diagnosisLabels = {
  diagnosed: "Diagnosed",
  suspected: "Suspected",
  not_diagnosed: "Not diagnosed",
  unsure: "Unsure",
  prefer_not_to_say: "Prefer not to say",
};

const typeLabels = {
  insulin_resistance: "Insulin resistance",
  inflammatory: "Inflammatory",
  adrenal: "Adrenal",
  mixed: "Mixed",
  other: "Other",
  unsure: "Unsure",
  prefer_not_to_say: "Prefer not to say",
};

const activityLabels = {
  low: "Low activity",
  light: "Light activity",
  moderate: "Moderate activity",
  high: "High activity",
};

function displayValue(value) {
  if (value === null || value === undefined || value === "") {
    return "Not provided";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return value;
}

function formatDate(date) {
  if (!date) return "Not available";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function ProfileCard({ title, children }) {
  return (
    <section className="profile-card">
      <h2>{title}</h2>
      <div className="profile-card-content">{children}</div>
    </section>
  );
}

function ProfileItem({ label, value }) {
  return (
    <div className="profile-item">
      <span className="profile-item-label">{label}</span>
      <span className="profile-item-value">
        {displayValue(value)}
      </span>
    </div>
  );
}

function ProfileList({ title, items }) {
  return (
    <div className="profile-list-group">
      <h3>{title}</h3>

      {Array.isArray(items) && items.length > 0 ? (
        <div className="profile-tags">
          {items.map((item, index) => (
            <span className="profile-tag" key={`${item}-${index}`}>
              {item}
            </span>
          ))}
        </div>
      ) : (
        <p className="profile-muted">Nothing added yet.</p>
      )}
    </div>
  );
}

export default function Profile() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchProfile() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login", { replace: true });
          return;
        }

        const response = await fetch(`${API_URL}/api/profile`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load your profile.");
        }

        if (!cancelled) {
          setProfile(data.profile);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchProfile();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  const user = profile?.user || {};
  const questionnaire = profile?.questionnaire || {};
  const diagnosis = questionnaire.diagnosis || {};
  const measurements = questionnaire.bodyMeasurements || {};
  const lifestyle = questionnaire.lifestyle || {};
  const emotional = questionnaire.emotionalWellbeing || {};

  const handleHome = () => {
    navigate("/dashboard");
  };

  if (loading) {
    return (
      <div className="profile-message">
        <span className="profile-heart">♡</span>
        <h2>Preparing your profile...</h2>
        <p>Gathering your information.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="profile-message">
        <h2>Couldn't load your profile</h2>
        <p>{error}</p>

        <button
          className="profile-primary-button"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>

        <button className="profile-secondary-button" onClick={handleHome}>
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className="friendly-profile-app">
      <aside className="profile-sidebar">
        <div className="profile-brand">Friendly Me ♡</div>

        <nav className="profile-sidebar-nav">
          <button
            className="profile-nav-item"
            onClick={handleHome}
          >
            <span className="profile-nav-dot" />
            Home
          </button>

          <button
            className="profile-nav-item"
            onClick={handleHome}
          >
            <span className="profile-nav-dot" />
            Plan
          </button>

          <button className="profile-nav-item">
            <span className="profile-nav-dot" />
            Chat
          </button>

          <button className="profile-nav-item">
            <span className="profile-nav-dot" />
            Recipes
          </button>

          <button className="profile-nav-item active">
            <span className="profile-nav-dot" />
            Profile
          </button>
        </nav>

        <p className="profile-sidebar-note">
          Friendly Me doesn't diagnose. It's here to support you.
        </p>
      </aside>

      <main className="profile-main">
        <header className="profile-header">
          <div>
            <p className="profile-eyebrow">YOUR PERSONAL SPACE</p>
            <h1>Your Profile ♡</h1>
            <p className="profile-subtitle">
              A little space for everything about you.
            </p>
          </div>

          <button
            className="profile-secondary-button"
            onClick={handleHome}
          >
            ← Back to Home
          </button>
        </header>

        <section className="profile-intro-card">
          <div className="profile-avatar">
            {(user.name || "F").charAt(0).toUpperCase()}
          </div>

          <div className="profile-intro-info">
            <h2>{user.name || "Friendly Me user"}</h2>
            <p>{user.email || "Email not available"}</p>

            <span className="profile-member-label">
              Your wellness journey ♡
            </span>
          </div>
        </section>

        <div className="profile-sections">
          <ProfileCard title="Personal Information">
            <ProfileItem label="Full name" value={user.name} />
            <ProfileItem label="Email address" value={user.email} />
            <ProfileItem label="Age" value={questionnaire.age ? `${questionnaire.age} years` : null} />
            <ProfileItem
              label="Height"
              value={measurements.heightCm ? `${measurements.heightCm} cm` : null}
            />
            <ProfileItem
              label="Weight"
              value={measurements.weightKg ? `${measurements.weightKg} kg` : null}
            />
            <ProfileItem
              label="Member since"
              value={formatDate(user.createdAt)}
            />
          </ProfileCard>

          <ProfileCard title="PCOD / PCOS Information">
            <ProfileItem
              label="Diagnosis status"
              value={diagnosisLabels[diagnosis.status] || diagnosis.status}
            />

            <ProfileItem
              label="Reported type"
              value={typeLabels[diagnosis.reportedType] || diagnosis.reportedType}
            />

            <ProfileItem
              label="Diagnosed by"
              value={diagnosis.diagnosedBy}
            />

            <ProfileList
              title="Symptoms"
              items={questionnaire.symptoms}
            />
          </ProfileCard>

          <ProfileCard title="Lifestyle & Daily Habits">
            <ProfileItem
              label="Water habits"
              value={lifestyle.waterHabits}
            />

            <ProfileItem
              label="Eating pattern"
              value={lifestyle.eatingPattern}
            />

            <ProfileItem
              label="Sleeping pattern"
              value={lifestyle.sleepingPattern}
            />

            <ProfileItem
              label="Sleep duration"
              value={
                lifestyle.sleepHours !== undefined &&
                lifestyle.sleepHours !== null
                  ? `${lifestyle.sleepHours} hours`
                  : null
              }
            />

            <ProfileItem
              label="Activity level"
              value={
                activityLabels[lifestyle.activityLevel] ||
                lifestyle.activityLevel
              }
            />
          </ProfileCard>

          <ProfileCard title="Food & Nutrition">
            <ProfileList
              title="Food preferences"
              items={lifestyle.foodPreferences}
            />

            <ProfileList
              title="Food allergies"
              items={lifestyle.foodAllergies}
            />
          </ProfileCard>

          <ProfileCard title="Emotional Wellbeing">
            <ProfileItem
              label="How you feel"
              value={emotional.dayFeeling}
            />

            <ProfileItem
              label="Self-belief"
              value={
                emotional.selfBelief
                  ? `${emotional.selfBelief} / 5`
                  : null
              }
            />

            <ProfileItem
              label="Emotional balance"
              value={emotional.emotionalBalance}
            />

            <ProfileItem
              label="Stress level"
              value={
                emotional.stressLevel
                  ? `${emotional.stressLevel} / 5`
                  : null
              }
            />
          </ProfileCard>

          <ProfileCard title="Your Personal Goals">
            <ProfileList
              title="Goals"
              items={questionnaire.goals}
            />

            <div className="profile-list-group">
              <h3>Additional notes</h3>
              <p className="profile-notes">
                {questionnaire.additionalNotes || "No additional notes provided."}
              </p>
            </div>
          </ProfileCard>
        </div>

        <footer className="profile-footer">
          <p>
            You are more than your symptoms, habits, or goals.
            Take things one day at a time. ♡
          </p>
        </footer>
      </main>
    </div>
  );
}
