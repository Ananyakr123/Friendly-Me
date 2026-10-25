
const mongoose = require("mongoose");

const daySchema = new mongoose.Schema(
  {
    dayNumber: {
      type: Number,
      required: true,
      min: 1,
      max: 7
    },

    date: {
      type: Date,
      required: true
    },

    theme: {
      type: String,
      required: true
    },

    meals: {
      breakfast: { type: String, required: true },
      lunch: { type: String, required: true },
      dinner: { type: String, required: true },
      snacks: [String]
    },

    workout: {
      activity: { type: String, required: true },
      durationMinutes: {
        type: Number,
        min: 0,
        max: 180
      },
      intensity: {
        type: String,
        enum: ["gentle", "light", "moderate", "rest"],
        required: true
      },
      alternative: String
    },

    sleepGoal: {
      type: String,
      required: true
    },

    emotionalCheckIn: {
      type: String,
      required: true
    },

    gentleTip: {
      type: String,
      required: true
    }
  },
  { _id: false }
);

const planSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    questionnaire: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Questionnaire",
      required: true
    },

    title: {
      type: String,
      default: "Your Friendly Me Weekly Plan"
    },

    summary: {
      type: String,
      required: true
    },

    weekStart: {
      type: Date,
      required: true
    },

    weekEnd: {
      type: Date,
      required: true
    },

    days: {
      type: [daySchema],
      required: true,
      validate: {
        validator: days =>
          days.length === 7 &&
          days.every((day, index) => day.dayNumber === index + 1),
        message: "A plan must contain seven correctly numbered days."
      }
    },

    status: {
      type: String,
      enum: ["active", "archived"],
      default: "active"
    },

    generatedBy: {
      type: String,
      default: "gemini"
    }
  },
  { timestamps: true }
);

planSchema.index({ user: 1, createdAt: -1 });
planSchema.index({ user: 1, status: 1, weekStart: -1 });

module.exports = mongoose.model("Plan", planSchema);
