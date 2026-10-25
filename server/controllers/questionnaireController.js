
const Questionnaire = require("../models/questionnaire");

const saveQuestionnaire = async (req, res) => {
  try {
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please log in again."
      });
    }

    const body = req.body || {};

    const age = Number(body.age);
    const heightCm = Number(
      body.heightCm ?? body.height ?? body.bodyMeasurements?.heightCm
    );
    const weightKg = Number(
      body.weightKg ?? body.weight ?? body.bodyMeasurements?.weightKg
    );

    if (!Number.isFinite(age) || age < 18 || age > 100) {
      return res.status(400).json({
        success: false,
        message: "Age must be between 18 and 100."
      });
    }

    if (!Number.isFinite(heightCm) || heightCm < 50 || heightCm > 250) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid height in centimetres."
      });
    }

    if (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 400) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid weight in kilograms."
      });
    }

    const validActivityLevels = ["low", "light", "moderate", "high"];
    const activityInput = body.activityLevel ?? body.activity ?? "light";
    const activityMap = {
      sedentary: "low",
      beginner: "light",
      active: "moderate",
      very_active: "high"
    };
    const activityLevel = activityMap[activityInput] || activityInput;

    if (!validActivityLevels.includes(activityLevel)) {
      return res.status(400).json({
        success: false,
        message: "Choose a valid activity level."
      });
    }

    const diagnosisInput = body.diagnosis || {};
    const lifestyleInput = body.lifestyle || {};
    const emotionalInput = body.emotionalWellbeing || {};

    const questionnaireData = {
      user: userId,
      age,
      diagnosis: {
        status: diagnosisInput.status || body.diagnosisStatus || "unsure",
        diagnosedBy: diagnosisInput.diagnosedBy || "",
        reportedType: diagnosisInput.reportedType || "unsure"
      },
      symptoms: Array.isArray(body.symptoms) ? body.symptoms : [],
      bodyMeasurements: {
        heightCm,
        weightKg
      },
      lifestyle: {
        waterHabits: lifestyleInput.waterHabits || body.waterHabits || "",
        eatingPattern: lifestyleInput.eatingPattern || body.eatingPattern || body.diet || "",
        sleepingPattern: lifestyleInput.sleepingPattern || body.sleepingPattern || "",
        sleepHours: Number(
          lifestyleInput.sleepHours ?? body.sleepHours ?? body.sleep
        ),
        activityLevel,
        foodPreferences: Array.isArray(lifestyleInput.foodPreferences)
          ? lifestyleInput.foodPreferences
          : Array.isArray(body.foodPreferences)
            ? body.foodPreferences
            : body.diet
              ? [String(body.diet)]
              : [],
        foodAllergies: Array.isArray(lifestyleInput.foodAllergies)
          ? lifestyleInput.foodAllergies
          : Array.isArray(body.foodAllergies)
            ? body.foodAllergies
            : []
      },
      emotionalWellbeing: {
        dayFeeling: emotionalInput.dayFeeling || body.dayFeeling || "",
        selfBelief: Number(emotionalInput.selfBelief ?? body.selfBelief ?? 3),
        emotionalBalance: emotionalInput.emotionalBalance || body.emotionalBalance || "",
        stressLevel: Number(emotionalInput.stressLevel ?? body.stressLevel ?? body.stress ?? 3)
      },
      goals: Array.isArray(body.goals)
        ? body.goals
        : body.goals
          ? [String(body.goals)]
          : [],
      additionalNotes: body.additionalNotes || body.additionalInfo || ""
    };

    if (
      !Number.isFinite(questionnaireData.lifestyle.sleepHours) ||
      questionnaireData.lifestyle.sleepHours < 0 ||
      questionnaireData.lifestyle.sleepHours > 24
    ) {
      return res.status(400).json({
        success: false,
        message: "Sleep hours must be between 0 and 24."
      });
    }

    if (
      questionnaireData.emotionalWellbeing.selfBelief < 1 ||
      questionnaireData.emotionalWellbeing.selfBelief > 5 ||
      questionnaireData.emotionalWellbeing.stressLevel < 1 ||
      questionnaireData.emotionalWellbeing.stressLevel > 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Self-belief and stress ratings must be between 1 and 5."
      });
    }
    const questionnaire = await Questionnaire.findOneAndUpdate(
      { user: userId },
      { $set: questionnaireData },
      {
        returnDocument: "after",
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    return res.status(200).json({
      success: true,
      message: "Questionnaire saved successfully.",
      questionnaire
    });
  } catch (error) {
    console.error("Save questionnaire error:", error);

    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Some questionnaire answers are invalid.",
        details: error.message
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to save questionnaire right now."
    });
  }
};

const getQuestionnaire = async (req, res) => {
  try {
    const questionnaire = await Questionnaire.findOne({
      user: req.user._id
    });

    if (!questionnaire) {
      return res.status(404).json({
        success: false,
        message: "Complete your questionnaire first."
      });
    }

    return res.status(200).json({
      success: true,
      questionnaire
    });
  } catch (error) {
    console.error("Get questionnaire error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve questionnaire right now."
    });
  }
};

module.exports = { saveQuestionnaire, getQuestionnaire };
