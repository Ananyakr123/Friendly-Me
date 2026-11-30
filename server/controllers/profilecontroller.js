const User = require("../models/User");
const Questionnaire = require("../models/questionnaire");

const getProfile = async (req, res) => {
  try {
    const userId = req.user?._id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Please log in again."
      });
    }

    const user = await User.findById(userId).select(
      "name email wellnessDataConsent onboardingCompleted createdAt"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User profile not found."
      });
    }

    const questionnaire = await Questionnaire.findOne({
      user: userId
    });

    return res.status(200).json({
      success: true,
      profile: {
        user: {
          name: user.name,
          email: user.email,
          wellnessDataConsent: user.wellnessDataConsent,
          onboardingCompleted: user.onboardingCompleted,
          createdAt: user.createdAt
        },
        questionnaire
      }
    });
  } catch (error) {
    console.error("Get profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load your profile right now."
    });
  }
};

module.exports = {
  getProfile
};