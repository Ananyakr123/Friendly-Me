
const Questionnaire = require("../models/questionnaire");
const Plan = require("../models/plan");
const User = require("../models/User");
const { generateWeeklyPlan } = require("../aiservice/ailayer");

const generatePlan = async (req, res) => {
  try {
    const userId = req.user._id;

    const questionnaire = await Questionnaire.findOne({
      user: userId
    });

    if (!questionnaire) {
      return res.status(404).json({
        success: false,
        message: "Please complete your questionnaire first."
      });
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const existingPlan = await Plan.findOne({
      user: userId,
      status: "active",
      weekStart: { $lte: today },
      weekEnd: { $gte: today }
    }).sort({ createdAt: -1 });

    // if (existingPlan) {
    //   return res.status(200).json({
    //     success: true,
    //     message: "Your current plan has been retrieved.",
    //     plan: existingPlan
    //   });
    // }

    await Plan.updateMany(
      {
        user: userId,
        status: "active",
        weekEnd: { $lt: today }
      },
      {
        $set: { status: "archived" }
      }
    );

    const planData = await generateWeeklyPlan(
      questionnaire.toObject(),
      today
    );
console.log(planData);
    if (
      !planData ||
      !Array.isArray(planData.days) ||
      planData.days.length !== 7
    ) {
      return res.status(502).json({
        success: false,
        message: "The AI did not return a valid seven-day plan."
      });
    }

    const days = planData.days.map((day, index) => {
      if (day.dayNumber !== index + 1) {
        throw new Error(
          `Invalid day numbering for day ${index + 1}`
        );
      }

      const date = new Date(day.date);

if (Number.isNaN(date.getTime())) {
  throw new Error(`Invalid date for day ${index + 1}`);
}

      if (Number.isNaN(date.getTime())) {
        throw new Error(`Invalid date for day ${index + 1}`);
      }

      return {
        dayNumber: day.dayNumber,
        date,
        theme: day.theme,
        meals: {
          breakfast: day.meals.breakfast,
          lunch: day.meals.lunch,
          dinner: day.meals.dinner,
          snacks: day.meals.snacks
        },
        workout: {
          activity: day.workout.activity,
          durationMinutes: day.workout.durationMinutes,
          intensity: day.workout.intensity,
          alternative: day.workout.alternative
        },
        sleepGoal: day.sleepGoal,
        emotionalCheckIn: day.emotionalCheckIn,
        gentleTip: day.gentleTip
      };
    });

    const weekStart = new Date(
      `${days[0].date.toISOString().slice(0, 10)}T00:00:00.000Z`
    );

    const weekEnd = new Date(
      `${days[6].date.toISOString().slice(0, 10)}T00:00:00.000Z`
    );

    const savedPlan = await Plan.create({
      user: userId,
      questionnaire: questionnaire._id,
      title: planData.title || "Your Friendly Me Weekly Plan",
      summary: planData.summary,
      weekStart,
      weekEnd,
      days,
      status: "active",
      generatedBy: "gemini"
    });
    await User.findByIdAndUpdate(req.user._id, {
      onboardingCompleted: true,
    });

    console.log("Onboarding completed for:", req.user._id);
    return res.status(201).json({
      success: true,
      message: "Your weekly plan has been generated and saved.",
      plan: savedPlan
    });
   
  } catch (error) {
    console.error("Generate plan error:", error);
  
    return res.status(500).json({
      success: false,
      message: error.message || "Unable to generate your plan."
    });
  }
};

const getCurrentPlan = async (req, res) => {
  try {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const plan = await Plan.findOne({
      user: req.user._id,
      status: "active",
      weekStart: { $lte: today },
      weekEnd: { $gte: today }
    }).sort({ createdAt: -1 });

    if (!plan) {
      return res.status(404).json({
        success: false,
        message: "No current plan found. Generate your weekly plan first."
      });
    }

    return res.status(200).json({
      success: true,
      plan
    });
  } catch (error) {
    console.error("Get current plan error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve your plan right now."
    });
  }
};

module.exports = {
  generatePlan,
  getCurrentPlan
};
