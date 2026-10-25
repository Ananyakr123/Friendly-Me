
const mongoose = require("mongoose");

const questionnaireSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },

    age: {
      type: Number,
      min: 18,
      max: 100,
      required: true
    },

    diagnosis: {
      status: {
        type: String,
        enum: [
          "diagnosed",
          "suspected",
          "not_diagnosed",
          "unsure",
          "prefer_not_to_say"
        ],
        default: "unsure"
      },

      diagnosedBy: {
        type: String,
        trim: true
      },

      reportedType: {
        type: String,
        enum: [
          "insulin_resistance",
          "inflammatory",
          "adrenal",
          "mixed",
          "other",
          "unsure",
          "prefer_not_to_say"
        ],
        default: "unsure"
      }
    },

    symptoms: [{
      type: String,
      trim: true
    }],

    bodyMeasurements: {
      heightCm: {
        type: Number,
        min: 50,
        max: 250
      },

      weightKg: {
        type: Number,
        min: 20,
        max: 400
      }
    },

    lifestyle: {
      waterHabits: String,
      eatingPattern: String,
      sleepingPattern: String,
      sleepHours: {
        type: Number,
        min: 0,
        max: 24
      },
      activityLevel: {
        type: String,
        enum: ["low", "light", "moderate", "high"]
      },
      foodPreferences: [String],
      foodAllergies: [String]
    },

    emotionalWellbeing: {
      dayFeeling: String,
      selfBelief: {
        type: Number,
        min: 1,
        max: 5
      },
      emotionalBalance: String,
      stressLevel: {
        type: Number,
        min: 1,
        max: 5
      }
    },

    goals: [{
      type: String,
      trim: true
    }],

    additionalNotes: {
      type: String,
      maxlength: 1000,
      trim: true
    },

    completedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "Questionnaire",
  questionnaireSchema
);
