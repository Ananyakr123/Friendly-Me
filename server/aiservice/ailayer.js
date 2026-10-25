const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const generateWeeklyPlan = async (
  questionnaire,
  weekStartDate = new Date()
) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing from .env");
  }

  const startDate = new Date(weekStartDate);
  startDate.setUTCHours(0, 0, 0, 0);

  const dates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(startDate);
    date.setUTCDate(date.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });

  const prompt = `
You are Friendly Me, a supportive PCOD wellness companion.

Create a personalized 7-day wellness plan using the questionnaire below.

USER QUESTIONNAIRE:
${JSON.stringify(questionnaire, null, 2)}

PLAN DATES:
${JSON.stringify(dates)}

Return only valid JSON using this structure:

{
  "title": "Your Friendly Me Weekly Plan",
  "summary": "A short, encouraging summary",
  "days": [
    {
      "dayNumber": 1,
      "date": "${dates[0]}",
      "theme": "Daily theme",
      "meals": {
        "breakfast": "Breakfast suggestion",
        "lunch": "Lunch suggestion",
        "dinner": "Dinner suggestion",
        "snacks": ["Snack suggestion"]
      },
      "workout": {
        "activity": "Activity description",
        "durationMinutes": 20,
        "intensity": "light",
        "alternative": "Gentler alternative"
      },
      "sleepGoal": "Realistic sleep goal",
      "emotionalCheckIn": "Supportive reflection question",
      "gentleTip": "Practical daily tip"
    }
  ]
}

REQUIREMENTS:
1. Generate exactly 7 days, numbered 1 through 7.
2. Use each supplied date in the correct order.
3. Personalize the plan to the user's goals, lifestyle,
   food preferences, allergies, activity level and sleep.
4. Keep meals practical, balanced and affordable.
5. Provide flexible movement and rest options.
6. Never recommend extreme calorie restriction or excessive exercise.
7. Never diagnose PCOS or claim to identify a PCOS subtype.
8. Do not recommend medication or supplements.
9. Do not promise to cure PCOD or guarantee hormonal changes.
10. Use supportive, non-judgmental language.
11. Workout intensity must be exactly one of:
    "gentle", "light", "moderate", "rest".
12. For rest days, use durationMinutes: 0 and intensity: "rest".
13. Each day must contain every field in the JSON structure.
14. Return JSON only. Do not include Markdown code fences.
`;

  const response = await ai.models.generateContent({
    
    model: "gemini-3.5-flash-lite",
    
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      temperature: 0.4,
      maxOutputTokens: 6000,
    },
  });

  const responseText = response.text;

  if (!responseText) {
    throw new Error("Gemini returned an empty response");
  }

  let plan;

  try {
    plan = JSON.parse(responseText);
  } catch {
    throw new Error("Gemini returned invalid JSON");
  }

  if (
    !plan ||
    typeof plan.title !== "string" ||
    typeof plan.summary !== "string" ||
    !Array.isArray(plan.days) ||
    plan.days.length !== 7
  ) {
    throw new Error("Gemini returned an invalid weekly plan");
  }

  plan.days.forEach((day, index) => {
    if (
      day.dayNumber !== index + 1 ||
      day.date !== dates[index] ||
      typeof day.theme !== "string" ||
      typeof day.meals?.breakfast !== "string" ||
      typeof day.meals?.lunch !== "string" ||
      typeof day.meals?.dinner !== "string" ||
      !Array.isArray(day.meals?.snacks) ||
      typeof day.workout?.activity !== "string" ||
      !Number.isFinite(day.workout?.durationMinutes) ||
      day.workout.durationMinutes < 0 ||
      day.workout.durationMinutes > 180 ||
      !["gentle", "light", "moderate", "rest"].includes(
        day.workout.intensity
      ) ||
      typeof day.workout.alternative !== "string" ||
      typeof day.sleepGoal !== "string" ||
      typeof day.emotionalCheckIn !== "string" ||
      typeof day.gentleTip !== "string"
    ) {
      throw new Error(
        `Gemini returned invalid data for day ${index + 1}`
      );
    }

    day.date = new Date(`${day.date}T00:00:00.000Z`);
  });

  return plan;
};

module.exports = { generateWeeklyPlan };