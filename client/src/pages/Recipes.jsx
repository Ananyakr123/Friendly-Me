
import { useEffect, useState, useRef } from "react";
import "../css/recipes.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const fetchJSON = async (url, options = {}) => {
  const token = localStorage.getItem("token");

  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.message ||
        data?.error ||
        `Request failed (${response.status})`
    );
  }

  return data;
};

// Local date: YYYY-MM-DD
function getLocalDate() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Safely convert dates to YYYY-MM-DD
function normalizeDate(value) {
  if (!value) return "";

  if (typeof value === "string") {
    return value.slice(0, 10);
  }

  if (value instanceof Date && !isNaN(value)) {
    return value.toISOString().slice(0, 10);
  }

  return "";
}

// Normalize meal values into strings
function getMealName(value) {
  if (!value) return "";

  if (typeof value === "string") {
    return value.trim();
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => getMealName(item))
      .filter(Boolean)
      .join(", ");
  }

  if (typeof value === "object") {
    return (
      value.name ||
      value.meal ||
      value.food ||
      value.title ||
      value.description ||
      ""
    );
  }

  return String(value);
}

// Extract the actual plan object from API response
function extractPlan(response) {
  if (!response) return null;

  let current = response;

  for (let i = 0; i < 5; i++) {
    if (!current || typeof current !== "object") break;

    if (
      Array.isArray(current.days) ||
      Array.isArray(current.weeklyPlan) ||
      Array.isArray(current.dailyPlans) ||
      Array.isArray(current.planDays)
    ) {
      return current;
    }

    if (current.plan && typeof current.plan === "object") {
      current = current.plan;
      continue;
    }

    if (
      current.currentPlan &&
      typeof current.currentPlan === "object"
    ) {
      current = current.currentPlan;
      continue;
    }

    if (
      current.dietPlan &&
      typeof current.dietPlan === "object"
    ) {
      current = current.dietPlan;
      continue;
    }

    if (
      current.data &&
      typeof current.data === "object"
    ) {
      current = current.data;
      continue;
    }

    break;
  }

  return current;
}

// Find today's plan
function findTodayPlan(plan) {
  if (!plan) return null;

  const today = getLocalDate();

  const days =
    plan.days ||
    plan.weeklyPlan ||
    plan.dailyPlans ||
    plan.planDays;

  if (Array.isArray(days) && days.length > 0) {
    // 1. Match today's exact date
    const dateMatch = days.find((day) => {
      const dayDate = normalizeDate(
        day.date || day.dayDate || day.planDate
      );

      return dayDate === today;
    });

    if (dateMatch) return dateMatch;

    // 2. Match weekday name
    const todayName = new Date().toLocaleDateString(
      "en-US",
      { weekday: "long" }
    );

    const nameMatch = days.find((day) => {
      const name =
        day.dayName ||
        day.weekday ||
        (typeof day.day === "string" ? day.day : "");

      return (
        typeof name === "string" &&
        name.toLowerCase() === todayName.toLowerCase()
      );
    });

    if (nameMatch) return nameMatch;

    // 3. Match plan start date
    const planStartDate = normalizeDate(
      plan.startDate ||
        plan.createdAt ||
        plan.generatedAt
    );

    if (planStartDate) {
      const start = new Date(
        `${planStartDate}T00:00:00`
      );

      const current = new Date(
        `${today}T00:00:00`
      );

      const diffDays = Math.floor(
        (current - start) / (1000 * 60 * 60 * 24)
      );

      if (diffDays >= 0 && diffDays < days.length) {
        return (
          days.find(
            (day) =>
              Number(day.dayNumber) === diffDays + 1
          ) || days[diffDays]
        );
      }
    }

    // 4. Plan generated today: use Day 1
    if (
      normalizeDate(plan.createdAt) === today ||
      normalizeDate(plan.generatedAt) === today
    ) {
      return (
        days.find(
          (day) => Number(day.dayNumber) === 1
        ) || days[0]
      );
    }

    // 5. Seven-day plan fallback
    if (days.length === 7) {
      const mondayIndex =
        (new Date().getDay() + 6) % 7;

      return days[mondayIndex];
    }

    // 6. Last fallback
    return days[0];
  }

  // Weekday-keyed plan
  const weekday = new Date().toLocaleDateString(
    "en-US",
    { weekday: "long" }
  );

  if (plan[weekday]) {
    return plan[weekday];
  }

  // Single-day plan
  if (
    plan.meals ||
    plan.breakfast ||
    plan.lunch ||
    plan.dinner
  ) {
    return plan;
  }

  return null;
}

// Extract today's meals
function getTodayMeals(response) {
  const plan = extractPlan(response);

  if (!plan) return [];

  const todayPlan = findTodayPlan(plan);

  if (!todayPlan) {
    console.log("Plan structure:", plan);
    console.log("Could not find today's plan.");
    return [];
  }

  const mealsData =
    todayPlan.meals ||
    todayPlan.diet ||
    todayPlan.food ||
    todayPlan;

  const meals = [];

  // Breakfast
  if (mealsData.breakfast) {
    meals.push({
      mealName: getMealName(mealsData.breakfast),
      mealType: "Breakfast",
    });
  }

  // Morning snack
  if (mealsData.morningSnack) {
    meals.push({
      mealName: getMealName(mealsData.morningSnack),
      mealType: "Morning Snack",
    });
  }

  // Lunch
  if (mealsData.lunch) {
    meals.push({
      mealName: getMealName(mealsData.lunch),
      mealType: "Lunch",
    });
  }

  // Snacks
  if (mealsData.snacks) {
    const snacks = Array.isArray(mealsData.snacks)
      ? mealsData.snacks
      : [mealsData.snacks];

    snacks.forEach((snack, index) => {
      const name = getMealName(snack);

      if (name) {
        meals.push({
          mealName: name,
          mealType:
            snacks.length > 1
              ? `Snack ${index + 1}`
              : "Snack",
        });
      }
    });
  }

  // Evening snack
  if (mealsData.eveningSnack) {
    meals.push({
      mealName: getMealName(mealsData.eveningSnack),
      mealType: "Evening Snack",
    });
  }

  // Dinner
  if (mealsData.dinner) {
    meals.push({
      mealName: getMealName(mealsData.dinner),
      mealType: "Dinner",
    });
  }

  // Brunch
  if (mealsData.brunch) {
    meals.push({
      mealName: getMealName(mealsData.brunch),
      mealType: "Brunch",
    });
  }

  // Tea
  if (mealsData.tea) {
    meals.push({
      mealName: getMealName(mealsData.tea),
      mealType: "Tea",
    });
  }

  // Remove empty meals and duplicates
  const uniqueMeals = [];
  const seen = new Set();

  meals.forEach((meal) => {
    const name = meal.mealName?.trim();

    if (!name) return;

    const key =
      `${meal.mealType}-${name}`.toLowerCase();

    if (seen.has(key)) return;

    seen.add(key);

    uniqueMeals.push({
      mealName: name,
      mealType: meal.mealType,
    });
  });

  console.log("Today's extracted meals:", uniqueMeals);

  return uniqueMeals;
}

// Format meal types
function formatMealType(type = "") {
  return type
    .replace(/([A-Z])/g, " $1")
    .replace(/[_-]/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();
}

// Extract recipes from API response
function getRecipeList(response) {
  if (!response) return [];

  if (Array.isArray(response.recipes)) {
    return response.recipes;
  }

  if (Array.isArray(response.data?.recipes)) {
    return response.data.recipes;
  }

  if (Array.isArray(response.data)) {
    return response.data;
  }

  if (response.recipe) {
    return [response.recipe];
  }

  if (response.data?.recipe) {
    return [response.data.recipe];
  }

  return [];
}

export default function Recipes() {
  const [recipes, setRecipes] = useState([]);
  const [todayMeals, setTodayMeals] = useState([]);

  const [loading, setLoading] = useState(true);
  const [recipeLoading, setRecipeLoading] = useState(false);
  const [error, setError] = useState("");

  const requestControllerRef = useRef(null);
  const requestIdRef = useRef(0);

  async function loadTodayRecipes() {
    // Cancel previous request
    requestControllerRef.current?.abort();

    const controller = new AbortController();

    requestControllerRef.current = controller;

    const requestId = ++requestIdRef.current;

    setLoading(true);
    setRecipeLoading(false);
    setError("");
    setRecipes([]);
    setTodayMeals([]);

    try {
      // 1. Fetch current saved plan
      const planResponse = await fetchJSON(
        `${API_URL}/api/plan/current`,
        {
          method: "GET",
          signal: controller.signal,
        }
      );

      if (requestId !== requestIdRef.current) {
        return;
      }

      console.log(
        "Current plan response:",
        planResponse
      );

      // 2. Extract today's meals
      const meals = getTodayMeals(planResponse);

      setTodayMeals(meals);

      if (!meals.length) {
        throw new Error(
          "We couldn't find today's meals in your saved plan. Please check your Plan page."
        );
      }

      // 3. Generate recipes
      setRecipeLoading(true);

      const recipeResponse = await fetchJSON(
        `${API_URL}/api/recipes/generate`,
        {
          method: "POST",
          signal: controller.signal,
          body: JSON.stringify({
            meals,
            date: getLocalDate(),
          }),
        }
      );

      if (requestId !== requestIdRef.current) {
        return;
      }

      console.log(
        "Generated recipes:",
        recipeResponse
      );

      // 4. Extract recipes
      const recipeList = getRecipeList(recipeResponse);

      if (!recipeList.length) {
        throw new Error(
          "Recipes were generated, but we couldn't display them. Please try again."
        );
      }

      setRecipes(recipeList);
    } catch (err) {
      if (err.name === "AbortError") return;

      if (requestId !== requestIdRef.current) {
        return;
      }

      console.error("Recipes page error:", err);

      setError(
        err.message ||
          "Something went wrong while preparing your recipes."
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
        setRecipeLoading(false);
      }
    }
  }

  // Retry
  function handleRetry() {
    loadTodayRecipes();
  }

  // Go back
  function handleGoBack() {
    requestControllerRef.current?.abort();

    requestIdRef.current++;

    setLoading(false);
    setRecipeLoading(false);
    setError("");

    window.history.back();
  }

  useEffect(() => {
    loadTodayRecipes();

    return () => {
      requestControllerRef.current?.abort();
    };
  }, []);

  // Loading screen
  if (loading) {
    return (
      <div className="recipes-page">
        <div className="recipe-loading">
          <div className="loading-illustration">
            <span>🥣</span>
          </div>

          <p className="loading-eyebrow">
            A LITTLE SOMETHING FOR YOU
          </p>

          <h2>
            Let's make today's meals a little easier.
          </h2>

          <p className="loading-description">
            We're putting together recipes from your
            meal plan, with simple ingredients and
            ideas you can actually enjoy.
          </p>

          {recipeLoading && (
            <p className="loading-status">
              Just a moment — finding the right recipes...
            </p>
          )}

          <div className="loading-line">
            <span></span>
          </div>

          <div className="recipe-loading-actions">
            <button
              className="recipe-retry-btn"
              onClick={handleRetry}
            >
              Try again
            </button>

            <button
              className="recipe-back-btn"
              onClick={handleGoBack}
            >
              Go back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Error screen
  if (error) {
    return (
      <div className="recipes-page">
        <div className="recipe-error">
          <div className="recipe-error-icon">
            🌷
          </div>

          <h2>Oops, something didn't work.</h2>

          <p>{error}</p>

          <div className="recipe-loading-actions">
            <button
              className="recipe-retry-btn"
              onClick={handleRetry}
            >
              Try again
            </button>

            <button
              className="recipe-back-btn"
              onClick={handleGoBack}
            >
              Go back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Main Recipes page
  return (
    <div className="recipes-page">
      <div className="recipes-header">
        <div className="recipes-header-content">
          <p className="recipes-eyebrow">
            YOUR DAILY NOURISHMENT
          </p>

          <h1>Today's Recipes</h1>

          <p className="recipes-subtitle">
            Simple, nourishing meals made around
            your daily plan.
          </p>
        </div>
      </div>

      <div className="recipes-content">
        {/* Today's meal plan */}
        {todayMeals.length > 0 && (
          <section className="today-meals-section">
            <h2>Today's meal plan</h2>

            <div className="today-meals-list">
              {todayMeals.map((meal, index) => (
                <div
                  className="today-meal-item"
                  key={`${meal.mealType}-${index}`}
                >
                  <span className="today-meal-type">
                    {formatMealType(meal.mealType)}
                  </span>

                  <span className="today-meal-name">
                    {meal.mealName}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Generated recipes */}
        {recipes.length > 0 ? (
          <div className="recipes-list">
            {recipes.map((recipe, index) => (
              <article
                className="recipe-card"
                key={
                  recipe._id ||
                  recipe.id ||
                  index
                }
              >
                <div className="recipe-card-header">
                  <div>
                    <span className="recipe-meal-label">
                      {formatMealType(
                        recipe.mealType ||
                          recipe.type ||
                          todayMeals[index]?.mealType
                      )}
                    </span>

                    <h2>
                      {recipe.recipeName ||
                        recipe.name ||
                        recipe.title ||
                        recipe.originalMeal ||
                        todayMeals[index]?.mealName ||
                        "Today's Meal"}
                    </h2>
                  </div>
                </div>

                {recipe.description && (
                  <p className="recipe-description">
                    {recipe.description}
                  </p>
                )}

                {/* Preparation time */}
                {(recipe.prepTime ||
                  recipe.preparationTime) && (
                  <div className="recipe-meta">
                    <span>
                      ⏱ Prep:{" "}
                      {recipe.prepTime ||
                        recipe.preparationTime}
                    </span>
                  </div>
                )}

                {/* Cooking time */}
                {(recipe.cookTime ||
                  recipe.cookingTime) && (
                  <div className="recipe-meta">
                    <span>
                      🍳 Cook:{" "}
                      {recipe.cookTime ||
                        recipe.cookingTime}
                    </span>
                  </div>
                )}

                {/* Total time */}
                {recipe.totalTime && (
                  <div className="recipe-meta">
                    <span>
                      ⏰ {recipe.totalTime}
                    </span>
                  </div>
                )}

                {/* Servings */}
                {recipe.servings && (
                  <div className="recipe-meta">
                    <span>
                      🍽 Serves {recipe.servings}
                    </span>
                  </div>
                )}

                {/* Difficulty */}
                {recipe.difficulty && (
                  <div className="recipe-meta">
                    <span>
                      Difficulty: {recipe.difficulty}
                    </span>
                  </div>
                )}

                {/* Ingredients */}
                {recipe.ingredients && (
                  <div className="recipe-section">
                    <h3>What you'll need</h3>

                    <ul className="recipe-ingredients">
                      {Array.isArray(
                        recipe.ingredients
                      ) ? (
                        recipe.ingredients.map(
                          (ingredient, ingredientIndex) => (
                            <li key={ingredientIndex}>
                              {typeof ingredient === "string"
                                ? ingredient
                                : `${ingredient.quantity || ""} ${
                                    ingredient.name ||
                                    ingredient.ingredient ||
                                    ""
                                  }`.trim()}
                            </li>
                          )
                        )
                      ) : (
                        <li>{recipe.ingredients}</li>
                      )}
                    </ul>
                  </div>
                )}

                {/* Instructions */}
                {(recipe.instructions ||
                  recipe.steps) && (
                  <div className="recipe-section">
                    <h3>How to make it</h3>

                    <ol className="recipe-instructions">
                      {Array.isArray(
                        recipe.instructions ||
                          recipe.steps
                      ) ? (
                        (
                          recipe.instructions ||
                          recipe.steps
                        ).map(
                          (step, stepIndex) => (
                            <li key={stepIndex}>
                              {typeof step === "string"
                                ? step
                                : step.instruction ||
                                  step.step ||
                                  step.text ||
                                  ""}
                            </li>
                          )
                        )
                      ) : (
                        <li>
                          {recipe.instructions ||
                            recipe.steps}
                        </li>
                      )}
                    </ol>
                  </div>
                )}

                {/* Nutrition */}
                {recipe.nutrition && (
                  <div className="recipe-section recipe-nutrition">
                    <h3>Nutrition</h3>

                    <div className="nutrition-grid">
                      {Object.entries(
                        recipe.nutrition
                      ).map(([key, value]) => (
                        <div
                          className="nutrition-item"
                          key={key}
                        >
                          <span className="nutrition-label">
                            {formatMealType(key)}
                          </span>

                          <span className="nutrition-value">
                            {value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* PCOD note */}
                {(recipe.pcodSupport ||
                  recipe.pcodBenefits ||
                  recipe.pcodNote) && (
                  <div className="recipe-section recipe-pcod-note">
                    <h3>
                      A little PCOD-friendly note
                    </h3>

                    <p>
                      {recipe.pcodSupport ||
                        recipe.pcodBenefits ||
                        recipe.pcodNote}
                    </p>
                  </div>
                )}

                {/* Substitutions */}
                {recipe.substitutions &&
                  recipe.substitutions.length > 0 && (
                    <div className="recipe-section">
                      <h3>Easy swaps</h3>

                      <ul>
                        {recipe.substitutions.map(
                          (swap, swapIndex) => (
                            <li key={swapIndex}>
                              {typeof swap === "string"
                                ? swap
                                : `${swap.original || ""} → ${
                                    swap.alternative ||
                                    swap.substitute ||
                                    ""
                                  }`}
                            </li>
                          )
                        )}
                      </ul>
                    </div>
                  )}

                {/* Tips */}
                {(recipe.tip || recipe.tips) && (
                  <div className="recipe-tip">
                    <span>💡</span>

                    <p>
                      {recipe.tip || recipe.tips}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="recipes-empty">
            <span>🥗</span>

            <h2>No recipes just yet</h2>

            <p>
              We couldn't find recipes for today's
              meals. Try generating them again.
            </p>

            <button
              className="recipe-retry-btn"
              onClick={handleRetry}
            >
              Generate recipes
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
