
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const initialAnswers = {
  age: "",
  height: "",
  weight: "",
  diet: "Vegetarian",
  activity: "Lightly active",
  exerciseTime: "20–30 minutes",
  sleep: "7–8 hours",
  stress: "Sometimes",
  energy: "Moderate",
  diagnosisStatus: "unsure",
  reportedType: "unsure",
  diagnosedBy: "",
  symptoms: [],
  waterHabits: "",
  eatingPattern: "",
  sleepingPattern: "",
  foodAllergies: [],
  dayFeeling: "",
  selfBelief: 3,
  emotionalBalance: "",
  goals: [],
  additionalInfo: "",
};

const goalOptions = [
  "Manage PCOD symptoms",
  "Improve fitness",
  "Build a balanced diet",
  "Improve sleep",
  "Manage stress and mood",
  "Build consistent habits",
];

const symptomOptions = [
  "Irregular periods",
  "Acne",
  "Hair thinning",
  "Unwanted hair growth",
  "Weight changes",
  "Fatigue",
  "Mood changes",
  "None of these",
  "Prefer not to say",
];

const foodAllergyOptions = [
  "Dairy",
  "Nuts",
  "Peanuts",
  "Gluten",
  "Soy",
  "Other",
  "No known food allergies",
  "Prefer not to say",
];

const BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-pink-400 focus:ring-2 focus:ring-pink-100";

const activityMap = {
  Sedentary: "low",
  "Lightly active": "light",
  "Moderately active": "moderate",
  "Very active": "high",
};

const sleepMap = {
  "Less than 5 hours": 4,
  "5–6 hours": 5.5,
  "6–7 hours": 6.5,
  "7–8 hours": 7.5,
  "More than 8 hours": 9,
};

const stressMap = {
  Rarely: 1,
  Sometimes: 3,
  Often: 4,
  "Almost always": 5,
};

async function requestJson(path, token, options = {}) {
  let response;

  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      "Cannot connect to the server. Make sure your backend is running on port 5001."
    );
  }

  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      response.ok
        ? "The server returned an unexpected response."
        : `Server request failed (${response.status}). Check your backend routes.`
    );
  }

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed (${response.status}).`
    );
  }

  return data;
}

function buildPayload(answers) {
  return {
    age: Number(answers.age),

    diagnosis: {
      status: answers.diagnosisStatus,
      diagnosedBy: answers.diagnosedBy.trim(),
      reportedType: answers.reportedType,
    },

    symptoms: answers.symptoms.filter(
      (symptom) =>
        symptom !== "None of these" &&
        symptom !== "Prefer not to say"
    ),

    bodyMeasurements: {
      heightCm: Number(answers.height),
      weightKg: Number(answers.weight),
    },

    lifestyle: {
      waterHabits: answers.waterHabits,
      eatingPattern: answers.eatingPattern,
      sleepingPattern: answers.sleepingPattern,
      sleepHours: sleepMap[answers.sleep],
      activityLevel: activityMap[answers.activity],
      foodPreferences: [answers.diet],
      foodAllergies: answers.foodAllergies.filter(
        (item) =>
          item !== "No known food allergies" &&
          item !== "Prefer not to say"
      ),
    },

    emotionalWellbeing: {
      dayFeeling: answers.dayFeeling || answers.energy,
      selfBelief: Number(answers.selfBelief),
      emotionalBalance: answers.emotionalBalance || answers.stress,
      stressLevel: stressMap[answers.stress],
    },

    goals: answers.goals,
    additionalNotes: answers.additionalInfo.trim(),
  };
}

export default function Questionnaire() {
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(initialAnswers);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const updateAnswer = (field, value) => {
    setAnswers((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const toggleItem = (field, item, exclusiveItems = []) => {
    setAnswers((previous) => {
      const current = previous[field];

      if (exclusiveItems.includes(item)) {
        return {
          ...previous,
          [field]: current.includes(item) ? [] : [item],
        };
      }

      const withoutExclusive = current.filter(
        (value) => !exclusiveItems.includes(value)
      );

      return {
        ...previous,
        [field]: withoutExclusive.includes(item)
          ? withoutExclusive.filter((value) => value !== item)
          : [...withoutExclusive, item],
      };
    });
  };

  const saveQuestionnaire = async (token) => {
    return requestJson("/api/questionnaire", token, {
      method: "POST",
      body: JSON.stringify(buildPayload(answers)),
    });
  };

  const generatePlan = async (token) => {
    const data = await requestJson("/api/plan/generate", token, {
      method: "POST",
    });

    if (!data.plan) {
      throw new Error(
        "The server did not return a plan. Please try again."
      );
    }

    return data.plan;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (loading) return;

    if (step === 0) {
      const age = Number(answers.age);
      const height = Number(answers.height);
      const weight = Number(answers.weight);

      if (
        !Number.isFinite(age) ||
        age < 18 ||
        age > 100 ||
        !Number.isFinite(height) ||
        height < 50 ||
        height > 250 ||
        !Number.isFinite(weight) ||
        weight < 20 ||
        weight > 400
      ) {
        setError(
          "Enter a valid age (18–100), height (50–250 cm), and weight (20–400 kg)."
        );
        return;
      }

      setStep(1);
      return;
    }

    if (step === 1) {
      setStep(2);
      return;
    }

    if (answers.goals.length === 0) {
      setError("Please select at least one wellness goal.");
      return;
    }

    const token = localStorage.getItem("token");

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    setLoading(true);

    try {
      await saveQuestionnaire(token);
      await generatePlan(token);

      const storedUser = localStorage.getItem("user");
      let user = {};

      try {
        user = storedUser ? JSON.parse(storedUser) : {};
      } catch {
        user = {};
      }

      localStorage.setItem(
        "user",
        JSON.stringify({
          ...user,
          onboardingCompleted: true,
        })
      );

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-purple-50 px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <header className="mb-8 text-center">
          <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-pink-600">
            Friendly Me
          </p>

          <h1 className="text-3xl font-bold text-gray-800 sm:text-4xl">
            Let's get to know you
          </h1>

          <p className="mt-3 text-gray-600">
            Your wellness journey starts with understanding your
            needs. No pressure, just one step at a time.
          </p>
        </header>

        <div className="mb-6 flex items-center justify-center gap-3">
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className={`h-2 w-16 rounded-full transition-colors ${
                item <= step ? "bg-pink-500" : "bg-pink-100"
              }`}
            />
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-pink-100 bg-white p-6 shadow-lg sm:p-8"
        >
          {step === 0 && (
            <section>
              <h2 className="text-xl font-semibold text-gray-800">
                A little about you
              </h2>

              <p className="mb-6 mt-2 text-sm text-gray-500">
                These details help personalize your general wellness
                guidance.
              </p>

              <div className="grid gap-5 sm:grid-cols-2">
                <Field label="Age" required>
                  <input
                    type="number"
                    min="18"
                    max="100"
                    required
                    value={answers.age}
                    onChange={(e) => updateAnswer("age", e.target.value)}
                    placeholder="Your age"
                    className={inputClass}
                  />
                </Field>

                <Field label="Height (cm)" required>
                  <input
                    type="number"
                    min="50"
                    max="250"
                    required
                    value={answers.height}
                    onChange={(e) => updateAnswer("height", e.target.value)}
                    placeholder="Height in cm"
                    className={inputClass}
                  />
                </Field>

                <Field label="Weight (kg)" required>
                  <input
                    type="number"
                    min="20"
                    max="400"
                    step="0.1"
                    required
                    value={answers.weight}
                    onChange={(e) => updateAnswer("weight", e.target.value)}
                    placeholder="Weight in kg"
                    className={inputClass}
                  />
                </Field>

                <Field label="Diet preference" required>
                  <select
                    value={answers.diet}
                    onChange={(e) => updateAnswer("diet", e.target.value)}
                    className={inputClass}
                  >
                    <option>Vegetarian</option>
                    <option>Non-vegetarian</option>
                    <option>Vegan</option>
                    <option>Eggetarian</option>
                    <option>Other</option>
                  </select>
                </Field>

                <Field label="PCOD/PCOS status">
                  <select
                    value={answers.diagnosisStatus}
                    onChange={(e) =>
                      updateAnswer("diagnosisStatus", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="unsure">Not sure</option>
                    <option value="diagnosed">Diagnosed by a professional</option>
                    <option value="suspected">Suspected, not confirmed</option>
                    <option value="not_diagnosed">Not diagnosed</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </Field>

                <Field label="Reported type (if known)">
                  <select
                    value={answers.reportedType}
                    onChange={(e) =>
                      updateAnswer("reportedType", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="unsure">Not sure / not assessed</option>
                    <option value="insulin_resistance">Insulin resistance</option>
                    <option value="inflammatory">Inflammatory</option>
                    <option value="adrenal">Adrenal</option>
                    <option value="mixed">Mixed</option>
                    <option value="other">Other</option>
                    <option value="prefer_not_to_say">Prefer not to say</option>
                  </select>
                </Field>

                {answers.diagnosisStatus === "diagnosed" && (
                  <div className="sm:col-span-2">
                    <Field label="Who diagnosed you? (Optional)">
                      <input
                        value={answers.diagnosedBy}
                        onChange={(e) =>
                          updateAnswer("diagnosedBy", e.target.value)
                        }
                        placeholder="For example, a gynecologist"
                        className={inputClass}
                      />
                    </Field>
                  </div>
                )}
              </div>

              <div className="mt-6">
                <Field label="Symptoms you experience (Optional)">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {symptomOptions.map((item) => (
                      <CheckOption
                        key={item}
                        label={item}
                        checked={answers.symptoms.includes(item)}
                        onChange={() =>
                          toggleItem("symptoms", item, [
                            "None of these",
                            "Prefer not to say",
                          ])
                        }
                      />
                    ))}
                  </div>
                </Field>
              </div>
            </section>
          )}

          {step === 1 && (
            <section>
              <h2 className="text-xl font-semibold text-gray-800">
                Your everyday routine
              </h2>

              <p className="mb-6 mt-2 text-sm text-gray-500">
                Share what your current routine looks like. There are no
                right or wrong answers.
              </p>

              <div className="space-y-5">
                <Field label="Activity level">
                  <select
                    value={answers.activity}
                    onChange={(e) => updateAnswer("activity", e.target.value)}
                    className={inputClass}
                  >
                    <option>Sedentary</option>
                    <option>Lightly active</option>
                    <option>Moderately active</option>
                    <option>Very active</option>
                  </select>
                </Field>

                <Field label="Time available for exercise">
                  <select
                    value={answers.exerciseTime}
                    onChange={(e) =>
                      updateAnswer("exerciseTime", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option>Less than 10 minutes</option>
                    <option>10–20 minutes</option>
                    <option>20–30 minutes</option>
                    <option>30–45 minutes</option>
                    <option>More than 45 minutes</option>
                  </select>
                </Field>

                <Field label="Usual sleep duration">
                  <select
                    value={answers.sleep}
                    onChange={(e) => updateAnswer("sleep", e.target.value)}
                    className={inputClass}
                  >
                    {Object.keys(sleepMap).map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </Field>

                <Field label="How often do you feel stressed?">
                  <select
                    value={answers.stress}
                    onChange={(e) => updateAnswer("stress", e.target.value)}
                    className={inputClass}
                  >
                    <option>Rarely</option>
                    <option>Sometimes</option>
                    <option>Often</option>
                    <option>Almost always</option>
                  </select>
                </Field>

                <Field label="How is your energy usually?">
                  <select
                    value={answers.energy}
                    onChange={(e) => updateAnswer("energy", e.target.value)}
                    className={inputClass}
                  >
                    <option>Low</option>
                    <option>Moderate</option>
                    <option>High</option>
                    <option>It varies</option>
                  </select>
                </Field>

                <Field label="How much water do you usually drink?">
                  <select
                    value={answers.waterHabits}
                    onChange={(e) =>
                      updateAnswer("waterHabits", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">Choose an option</option>
                    <option>Less than 4 glasses</option>
                    <option>4–6 glasses</option>
                    <option>7–8 glasses</option>
                    <option>More than 8 glasses</option>
                    <option>It varies</option>
                  </select>
                </Field>

                <Field label="Usual eating pattern">
                  <select
                    value={answers.eatingPattern}
                    onChange={(e) =>
                      updateAnswer("eatingPattern", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">Choose an option</option>
                    <option>Regular meals</option>
                    <option>Sometimes skip meals</option>
                    <option>Irregular meal timings</option>
                    <option>Small frequent meals</option>
                    <option>It varies</option>
                  </select>
                </Field>

                <Field label="Usual sleep routine">
                  <select
                    value={answers.sleepingPattern}
                    onChange={(e) =>
                      updateAnswer("sleepingPattern", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">Choose an option</option>
                    <option>Consistent bedtime</option>
                    <option>Sleep late most nights</option>
                    <option>Wake up frequently</option>
                    <option>Schedule changes often</option>
                    <option>It varies</option>
                  </select>
                </Field>

                <Field label="Food allergies or restrictions (Optional)">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {foodAllergyOptions.map((item) => (
                      <CheckOption
                        key={item}
                        label={item}
                        checked={answers.foodAllergies.includes(item)}
                        onChange={() =>
                          toggleItem("foodAllergies", item, [
                            "No known food allergies",
                            "Prefer not to say",
                          ])
                        }
                      />
                    ))}
                  </div>
                </Field>

                <Field label="How have you been feeling lately?">
                  <select
                    value={answers.dayFeeling}
                    onChange={(e) => updateAnswer("dayFeeling", e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Choose an option</option>
                    <option>Mostly positive</option>
                    <option>Okay, with ups and downs</option>
                    <option>Overwhelmed</option>
                    <option>Low or unmotivated</option>
                    <option>Prefer not to say</option>
                  </select>
                </Field>

                <Field label={`How confident do you feel about your habits? (${answers.selfBelief}/5)`}>
                  <input
                    type="range"
                    min="1"
                    max="5"
                    step="1"
                    value={answers.selfBelief}
                    onChange={(e) =>
                      updateAnswer("selfBelief", Number(e.target.value))
                    }
                    className="w-full accent-pink-500"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    1 = not very confident · 5 = very confident
                  </p>
                </Field>

                <Field label="What kind of emotional support feels helpful?">
                  <select
                    value={answers.emotionalBalance}
                    onChange={(e) =>
                      updateAnswer("emotionalBalance", e.target.value)
                    }
                    className={inputClass}
                  >
                    <option value="">Choose an option</option>
                    <option>Gentle encouragement</option>
                    <option>Small achievable steps</option>
                    <option>Relaxation and mindfulness</option>
                    <option>Planning and structure</option>
                    <option>I'm not sure yet</option>
                  </select>
                </Field>
              </div>
            </section>
          )}

          {step === 2 && (
            <section>
              <h2 className="text-xl font-semibold text-gray-800">
                What would you like to work on?
              </h2>

              <p className="mb-6 mt-2 text-sm text-gray-500">
                Select all the goals that matter to you.
              </p>

              <div className="space-y-3">
                {goalOptions.map((goal) => (
                  <CheckOption
                    key={goal}
                    label={goal}
                    checked={answers.goals.includes(goal)}
                    onChange={() => toggleItem("goals", goal)}
                  />
                ))}
              </div>

              <div className="mt-6">
                <Field label="Anything else you'd like us to know? (Optional)">
                  <textarea
                    rows={4}
                    maxLength={1000}
                    value={answers.additionalInfo}
                    onChange={(e) =>
                      updateAnswer("additionalInfo", e.target.value)
                    }
                    placeholder="Your schedule, preferences, or activities you enjoy..."
                    className={inputClass}
                  />
                </Field>
              </div>

              <p className="mt-4 rounded-xl bg-pink-50 p-3 text-xs leading-relaxed text-pink-800">
                Your answers are used to personalize general wellness
                guidance. This app does not diagnose PCOD/PCOS or replace
                advice from a qualified healthcare professional.
              </p>
            </section>
          )}

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="mt-8 flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={step === 0 || loading}
              onClick={() => {
                setError("");
                setStep((current) => current - 1);
              }}
              className="rounded-xl border border-gray-200 px-5 py-3 font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Back
            </button>

            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-pink-500 px-6 py-3 font-semibold text-white shadow-md transition hover:bg-pink-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Creating your plan..."
                : step < 2
                  ? "Continue"
                  : "Create Plan"}
            </button>
          </div>

          {step === 2 && loading && (
            <p className="mt-4 text-center text-sm text-gray-500">
              Saving your answers and preparing your plan...
            </p>
          )}
        </form>

        <p className="mt-5 text-center text-xs leading-relaxed text-gray-500">
          Friendly Me provides general wellness guidance, not medical
          diagnosis or treatment.
        </p>
      </div>
    </main>
  );
}

function Field({ label, required = false, children }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="ml-1 text-pink-500">*</span>}
      </label>
      {children}
    </div>
  );
}

function CheckOption({ label, checked, onChange }) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition ${
        checked
          ? "border-pink-400 bg-pink-50"
          : "border-gray-200 hover:border-pink-200"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 accent-pink-500"
      />
      <span className="text-sm text-gray-700">{label}</span>
    </label>
  );
}
