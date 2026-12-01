
const { GoogleGenAI } = require("@google/genai");
const Questionnaire = require("../models/questionnaire");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const generateRecipe = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id || req.user?.userId;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User authentication required.",
      });
    }

    // Accept either a single meal or multiple meals
    const { mealName, mealType, meals, availableIngredients } = req.body;

    let requestedMeals = [];

    if (Array.isArray(meals) && meals.length > 0) {
      requestedMeals = meals;
    } else if (mealName && mealType) {
      requestedMeals = [
        {
          mealName,
          mealType,
        },
      ];
    }

    if (requestedMeals.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one meal is required.",
      });
    }

    // Validate meals
    const validMeals = requestedMeals.every(
      (meal) => meal.mealName && meal.mealType
    );

    if (!validMeals) {
      return res.status(400).json({
        success: false,
        message: "Every meal must contain a mealName and mealType.",
      });
    }

    // Fetch questionnaire belonging to the authenticated user
    const questionnaire = await Questionnaire.findOne({
      user: userId,
    }).lean();

    if (!questionnaire) {
      return res.status(404).json({
        success: false,
        message: "Please complete your questionnaire first.",
      });
    }

    // Extract user preferences
    const userPreferences = {
      age: questionnaire.age || "Not specified",

      dietaryPreference:
        questionnaire.foodType ||
        questionnaire.dietaryPreference ||
        questionnaire.foodPreference ||
        "Not specified",

      pcodType:
        questionnaire.diagnosis?.pcodType ||
        questionnaire.diagnosis?.type ||
        questionnaire.pcodType ||
        "Not specified",

      allergies:
        questionnaire.allergies ||
        questionnaire.dietaryRestrictions ||
        [],

      dislikes:
        questionnaire.dislikes ||
        questionnaire.foodDislikes ||
        [],

      budget:
        questionnaire.budget ||
        "Budget-friendly",

      goals:
        questionnaire.goals ||
        questionnaire.healthGoals ||
        "General PCOD wellness",

      symptoms:
        questionnaire.symptoms ||
        [],

      availableIngredients:
        availableIngredients || "Not specified",
    };

    const prompt = `
You are Friendly Me's personalized recipe assistant.

Friendly Me is a PCOD support and wellness application.

Generate practical, personalized recipes for the meals provided
by the user's existing diet plan.

USER PREFERENCES:

${JSON.stringify(userPreferences, null, 2)}

MEALS TO PREPARE:

${JSON.stringify(requestedMeals, null, 2)}

NUTRITION GUIDELINES:

1. PROTEIN-RICH

Include appropriate protein sources such as dal, paneer, tofu,
curd, chickpeas, beans, sprouts, eggs, chicken, fish or other
suitable sources according to the user's dietary preference.

2. FIBER-RICH

Include vegetables, legumes, seeds, fruits or whole grains
where appropriate.

3. BALANCED CARBOHYDRATES

Do not unnecessarily eliminate carbohydrates.

Use reasonable portions of roti, rice, millets, potatoes,
fruits or other suitable carbohydrate sources.

Prefer minimally processed carbohydrate sources when practical.

Balance carbohydrates with protein, fiber and healthy fats.

4. LIMITED ADDED SUGAR

Avoid unnecessary added sugar, syrups and sweeteners,
especially in breakfast, snacks and drinks.

5. HEALTHY FATS

Use reasonable quantities of nuts, seeds and cooking oils.

Avoid excessive oil and deep frying.

6. AFFORDABLE AND PRACTICAL

Prefer affordable, easily available Indian ingredients.

Recipes must be realistic for students, hostel kitchens
and ordinary home kitchens.

Use simple cooking methods and minimal equipment.

Avoid expensive or exotic ingredients.

7. PERSONALIZATION

Respect the user's dietary preference, allergies, dislikes,
budget and available ingredients.

Never include an allergen or food the user cannot consume.

If ingredients are unavailable, suggest affordable alternatives.

8. PCOD SUPPORT

Prepare balanced meals that support general wellness,
sustainable eating and nutritional adequacy for people with PCOD.

Avoid crash diets, extreme calorie restriction,
unnecessary food restrictions and fear of carbohydrates.

Never claim a recipe cures PCOD, reverses PCOD
or treats hormonal conditions.

9. MEAL APPROPRIATENESS

Each recipe must match its meal category.

Breakfast should be appropriate for breakfast.
Lunch should be a practical lunch.
Snacks should have suitable snack portions.
Dinner should be a realistic dinner.

10. PRESERVE THE DIET PLAN

Use the exact meal names provided by the user's diet plan.

Do not replace the prescribed meals with unrelated recipes.

You may improve the nutritional balance, ingredients
or cooking method while preserving the original meal.

OUTPUT FORMAT:

Return valid JSON only, in the following structure:

{
  "recipes": [
    {
      "recipeName": "Recipe name",
      "originalMeal": "Meal prescribed in diet plan",
      "mealType": "Breakfast",
      "description": "Short description",
      "prepTime": 10,
      "cookTime": 20,
      "servings": 1,
      "ingredients": [
        {
          "name": "Ingredient name",
          "quantity": "Exact quantity"
        }
      ],
      "instructions": [
        "Step 1",
        "Step 2",
        "Step 3"
      ],
      "nutrition": {
        "calories": 0,
        "protein": 0,
        "carbohydrates": 0,
        "fat": 0,
        "fiber": 0
      },
      "substitutions": [
        "Affordable alternative"
      ],
      "pcodSupport": "Explain the nutritional benefits.",
      "tip": "Practical cooking tip."
    }
  ]
}

OUTPUT RULES:

- Generate one recipe for every meal provided.
- Do not omit any meal.
- Keep recipes in the same order as the provided meals.
- Nutrition values are approximate per serving.
- Use realistic ingredient quantities.
- Give clear instructions suitable for beginners.
- Do not return markdown.
- Do not return text outside the JSON.
`;

    // Generate all recipes in one Gemini request
    const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.7,
      },
    });

    if (!response.text) {
      return res.status(502).json({
        success: false,
        message: "AI did not return recipes.",
      });
    }

    let result;

    try {
      result = JSON.parse(response.text);
    } catch (error) {
      console.error("Recipe JSON parsing error:", error);

      return res.status(502).json({
        success: false,
        message: "Unable to process AI-generated recipes.",
      });
    }

    if (!Array.isArray(result.recipes)) {
      return res.status(502).json({
        success: false,
        message: "AI returned an invalid recipe format.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Recipes generated successfully.",
      recipes: result.recipes,
    });
  } catch (error) {
    console.error("Recipe generation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to generate recipes.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};

module.exports = {
  generateRecipe,
};
