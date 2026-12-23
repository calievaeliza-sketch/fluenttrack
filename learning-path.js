
const client = window.supabaseClient;

const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];

const form = document.getElementById("learningPathForm");
const currentLevelElement = document.getElementById("currentLevel");
const levelDescription = document.getElementById("levelDescription");
const targetLevelSelect = document.getElementById("targetLevel");
const intervalSelect = document.getElementById("assessmentInterval");
const preview = document.getElementById("nextAssessmentPreview");
const saveButton = document.getElementById("savePathBtn");
const message = document.getElementById("formMessage");

let currentUser = null;
let currentLevel = null;
let existingGoal = null;

// --------------------------------------------------
// DATE HELPERS
// --------------------------------------------------

function getLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function addDays(dateString, days) {
  const date = new Date(`${dateString}T12:00:00`);
  date.setDate(date.getDate() + Number(days));
  return getLocalDateString(date);
}

function formatDate(dateString) {
  if (!dateString) return "Not scheduled";

  const date = new Date(`${dateString}T12:00:00`);

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

// --------------------------------------------------
// LOAD USER
// --------------------------------------------------

async function loadUser() {
  if (!client) {
    throw new Error("Supabase client is not available.");
  }

  const { data, error } = await client.auth.getUser();

  if (error || !data.user) {
    window.location.href = "auth.html";
    return false;
  }

  currentUser = data.user;
  return true;
}

// --------------------------------------------------
// LOAD CURRENT LEVEL AND SAVED GOAL
// --------------------------------------------------

async function loadLearningPath() {
  const { data: goal, error: goalError } = await client
    .from("user_goals")
    .select("*")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (goalError) {
    throw goalError;
  }

  existingGoal = goal || null;

  const { data: diagnostic, error: diagnosticError } = await client
    .from("diagnostic_results")
    .select("estimated_level, created_at")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (diagnosticError) {
    console.warn("Could not load diagnostic result:", diagnosticError.message);
  }

  currentLevel =
    goal?.current_level ||
    diagnostic?.estimated_level ||
    null;

  if (currentLevel && !levels.includes(currentLevel)) {
    currentLevel = null;
  }

  renderCurrentLevel();

  if (goal) {
    targetLevelSelect.value = goal.target_level || "";
    intervalSelect.value = String(goal.assessment_interval_days || 7);
  }

  updateTargetOptions();
  updatePreview();
  renderSavedSchedule();
  renderJourney();
}

// --------------------------------------------------
// CURRENT LEVEL
// --------------------------------------------------

function renderCurrentLevel() {
  if (!currentLevel) {
    currentLevelElement.textContent = "—";
    levelDescription.textContent =
      "Complete your diagnostic test to discover your starting level.";
    return;
  }

  currentLevelElement.textContent = currentLevel;

  levelDescription.textContent =
    `Your current estimated English level is ${currentLevel}. Your next goal is to progress further.`;
}

// --------------------------------------------------
// TARGET LEVEL
// --------------------------------------------------

function updateTargetOptions() {
  const currentIndex = levels.indexOf(currentLevel);

  Array.from(targetLevelSelect.options).forEach(option => {
    if (!option.value) return;

    const targetIndex = levels.indexOf(option.value);

    option.disabled =
      currentIndex !== -1 && targetIndex <= currentIndex;
  });

  if (
    targetLevelSelect.value &&
    targetLevelSelect.selectedOptions[0]?.disabled
  ) {
    targetLevelSelect.value = "";
  }
}

targetLevelSelect.addEventListener("change", renderJourney);

// --------------------------------------------------
// NEXT ASSESSMENT PREVIEW
// --------------------------------------------------

function updatePreview() {
  const interval = Number(intervalSelect.value);

  if (!interval) {
    preview.textContent = "Choose your schedule";
    return;
  }

  const today = getLocalDateString(new Date());
  const nextDate = addDays(today, interval);

  preview.textContent =
    `${formatDate(nextDate)} · In ${interval} days`;
}

intervalSelect.addEventListener("change", updatePreview);

// --------------------------------------------------
// LEVEL JOURNEY
// --------------------------------------------------

function renderJourney() {
  const track = document.getElementById("levelTrack");
  const targetLevel = targetLevelSelect.value;

  track.innerHTML = "";

  levels.forEach(level => {
    const item = document.createElement("div");
    item.className = "track-level";
    item.textContent = level;

    if (level === currentLevel) {
      item.classList.add("current");
    }

    if (level === targetLevel) {
      item.classList.add("target");
    }

    track.appendChild(item);
  });

  const journeyMessage = document.getElementById("journeyMessage");

  if (!currentLevel) {
    journeyMessage.textContent =
      "Complete your diagnostic test to begin your journey.";
  } else if (!targetLevel) {
    journeyMessage.textContent =
      `You are currently at ${currentLevel}. Choose a target level to continue.`;
  } else {
    journeyMessage.textContent =
      `Your goal is to progress from ${currentLevel} to ${targetLevel}.`;
  }
}

// --------------------------------------------------
// SAVED SCHEDULE
// --------------------------------------------------

function renderSavedSchedule() {
  document.getElementById("savedInterval").textContent =
    existingGoal?.assessment_interval_days
      ? `Every ${existingGoal.assessment_interval_days} days`
      : "Not set";

  document.getElementById("savedDate").textContent =
    formatDate(existingGoal?.next_assessment_date);

  document.getElementById("pathStatus").textContent =
    existingGoal?.learning_path_active
      ? "Active"
      : "Not started";
}

// --------------------------------------------------
// SAVE LEARNING PATH
// --------------------------------------------------

form.addEventListener("submit", async event => {
  event.preventDefault();

  message.textContent = "";
  message.className = "message";

  if (!currentLevel) {
    message.textContent =
      "Please complete your diagnostic test before setting your learning path.";
    message.classList.add("error");
    return;
  }

  const targetLevel = targetLevelSelect.value;
  const interval = Number(intervalSelect.value);

  if (!targetLevel) {
    message.textContent = "Please choose your target level.";
    message.classList.add("error");
    return;
  }

  if (levels.indexOf(targetLevel) <= levels.indexOf(currentLevel)) {
    message.textContent =
      "Your target level must be higher than your current level.";
    message.classList.add("error");
    return;
  }

  saveButton.disabled = true;
  saveButton.textContent = "Saving...";

  try {
    const today = getLocalDateString(new Date());
    const nextDate = addDays(today, interval);

    const goalText = `Progress from ${currentLevel} to ${targetLevel}`;

    const { error } = await client
      .from("user_goals")
      .upsert({
        user_id: currentUser.id,
        goal: goalText,
        current_level: currentLevel,
        target_level: targetLevel,
        assessment_interval_days: interval,
        next_assessment_date: nextDate,
        learning_path_active: true
      }, {
        onConflict: "user_id"
      });

    if (error) throw error;

    const { data: updatedGoal, error: fetchError } = await client
      .from("user_goals")
      .select("*")
      .eq("user_id", currentUser.id)
      .single();

    if (fetchError) throw fetchError;

    existingGoal = updatedGoal;

    renderSavedSchedule();
    updatePreview();

    message.textContent =
      "Your Learning Path has been saved successfully.";

    message.classList.add("success");

  } catch (error) {
    console.error("Learning Path save error:", error);

    message.textContent =
      error.message || "Could not save your Learning Path.";

    message.classList.add("error");

  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Save my learning path →";
  }
});

// --------------------------------------------------
// INITIALISE
// --------------------------------------------------

async function initialise() {
  try {
    const authenticated = await loadUser();

    if (!authenticated) return;

    await loadLearningPath();

  } catch (error) {
    console.error("Learning Path initialisation error:", error);

    message.textContent =
      "Could not load your Learning Path. Please refresh the page.";

    message.classList.add("error");
  }
}

initialise();
