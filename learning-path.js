let client = null;

const levels = [
  "A1",
  "A2",
  "B1",
  "B1+",
  "B2",
  "C1",
  "C2"
];

const form = document.getElementById("learningPathForm");
const currentLevelElement = document.getElementById("currentLevel");
const levelDescription = document.getElementById("levelDescription");
const targetLevelSelect = document.getElementById("targetLevel");
const intervalSelect = document.getElementById("assessmentInterval");
const preview = document.getElementById("nextAssessmentPreview");
const saveButton = document.getElementById("savePathBtn");
const message = document.getElementById("formMessage");
const track = document.getElementById("levelTrack");
const journeyMessage = document.getElementById("journeyMessage");

let currentUser = null;
let currentLevel = null;
let existingGoal = null;

// --------------------------------------------------
// SUPABASE CONNECTION
// --------------------------------------------------

async function getSupabaseClient() {
  for (let i = 0; i < 30; i++) {
    if (window.supabaseClient?.auth) {
      return window.supabaseClient;
    }

    await new Promise(resolve => setTimeout(resolve, 100));
  }

  throw new Error(
    "Supabase connection is unavailable. Check supabase.js."
  );
}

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

  return new Date(`${dateString}T12:00:00`)
    .toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
}

// --------------------------------------------------
// MESSAGES
// --------------------------------------------------

function showMessage(text, type = "") {
  message.textContent = text;
  message.className = `message ${type}`;
}

// --------------------------------------------------
// LOAD USER
// --------------------------------------------------

async function loadUser() {
  const { data, error } = await client.auth.getUser();

  if (error || !data?.user) {
    window.location.href = "auth.html";
    return false;
  }

  currentUser = data.user;
  return true;
}

// --------------------------------------------------
// TARGET OPTIONS
// --------------------------------------------------

function createTargetOptions() {
  targetLevelSelect.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Choose your target level";

  targetLevelSelect.appendChild(placeholder);

  levels.forEach(level => {
    const option = document.createElement("option");

    option.value = level;
    option.textContent = level;

    targetLevelSelect.appendChild(option);
  });
}

function updateTargetOptions() {
  const currentIndex = levels.indexOf(currentLevel);

  Array.from(targetLevelSelect.options).forEach(option => {
    if (!option.value) return;

    const targetIndex = levels.indexOf(option.value);

    option.disabled =
      currentIndex !== -1 &&
      targetIndex <= currentIndex;
  });

  if (
    targetLevelSelect.selectedOptions[0]?.disabled
  ) {
    targetLevelSelect.value = "";
  }
}

// --------------------------------------------------
// LOAD LEARNING PATH
// --------------------------------------------------

async function loadLearningPath() {
  const { data: goal, error: goalError } = await client
    .from("user_goals")
    .select("*")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (goalError) throw goalError;

  existingGoal = goal || null;

  const { data: diagnostic, error: diagnosticError } =
    await client
      .from("diagnostic_results")
      .select("estimated_level, created_at")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

  if (diagnosticError) {
    console.warn(
      "Diagnostic:",
      diagnosticError.message
    );
  }

  currentLevel =
    goal?.current_level ||
    diagnostic?.estimated_level ||
    null;

  if (!levels.includes(currentLevel)) {
    currentLevel = null;
  }

  createTargetOptions();
  updateTargetOptions();

  if (goal) {
    targetLevelSelect.value =
      levels.includes(goal.target_level)
        ? goal.target_level
        : "";

    intervalSelect.value =
      String(goal.assessment_interval_days || 7);
  }

  renderCurrentLevel();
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

  if (currentLevel === "C2") {
    levelDescription.textContent =
      "You have reached the highest level in FluentTrack.";

    return;
  }

  levelDescription.textContent =
    `Your current English level is ${currentLevel}. Keep building your skills and progress to the next stage.`;
}

// --------------------------------------------------
// PREVIEW
// --------------------------------------------------

function updatePreview() {
  const interval = Number(intervalSelect.value);

  if (!interval) {
    preview.textContent = "Choose your schedule";
    return;
  }

  if (existingGoal?.next_assessment_date) {
    preview.textContent =
      `${formatDate(existingGoal.next_assessment_date)} · Every ${interval} days`;

    return;
  }

  const today = getLocalDateString(new Date());
  const nextDate = addDays(today, interval);

  preview.textContent =
    `${formatDate(nextDate)} · In ${interval} days`;
}

// --------------------------------------------------
// LEVEL JOURNEY
// --------------------------------------------------

function renderJourney() {
  const targetLevel = targetLevelSelect.value;
  const currentIndex = levels.indexOf(currentLevel);

  track.innerHTML = "";

  levels.forEach((level, index) => {
    const item = document.createElement("div");

    item.className = "track-level";
    item.textContent = level;

    if (index < currentIndex) {
      item.classList.add("completed");
    }

    if (level === currentLevel) {
      item.classList.add("current");
    }

    if (level === targetLevel) {
      item.classList.add("target");
    }

    track.appendChild(item);
  });

  if (!currentLevel) {
    journeyMessage.textContent =
      "Complete your diagnostic test to begin your journey.";

  } else if (currentLevel === "C2") {
    journeyMessage.textContent =
      "You have completed all FluentTrack levels.";

  } else if (!targetLevel) {
    journeyMessage.textContent =
      `You are currently at ${currentLevel}. Choose your target level.`;

  } else {
    const nextLevel = levels[currentIndex + 1];

    journeyMessage.textContent =
      `Your journey: ${currentLevel} → ${targetLevel}. Next assessment: ${nextLevel}.`;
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
// SAVE PATH
// --------------------------------------------------

form.addEventListener("submit", async event => {
  event.preventDefault();

  showMessage("");

  if (!currentLevel) {
    showMessage(
      "Complete your diagnostic test first.",
      "error"
    );
    return;
  }

  if (currentLevel === "C2") {
    showMessage(
      "You have already reached the highest level.",
      "success"
    );
    return;
  }

  const targetLevel = targetLevelSelect.value;
  const interval = Number(intervalSelect.value);

  if (!targetLevel) {
    showMessage(
      "Please choose your target level.",
      "error"
    );
    return;
  }

  if (
    levels.indexOf(targetLevel) <=
    levels.indexOf(currentLevel)
  ) {
    showMessage(
      "Your target must be higher than your current level.",
      "error"
    );
    return;
  }

  if (!Number.isInteger(interval) || interval < 1) {
    showMessage(
      "Please choose a valid assessment interval.",
      "error"
    );
    return;
  }

  saveButton.disabled = true;
  saveButton.textContent = "Saving...";

  try {
    const today = getLocalDateString(new Date());

    const nextDate = addDays(today, interval);

    const { error } = await client
      .from("user_goals")
      .upsert({
        user_id: currentUser.id,
        goal: `Progress from ${currentLevel} to ${targetLevel}`,
        current_level: currentLevel,
        target_level: targetLevel,
        assessment_interval_days: interval,
        next_assessment_date: nextDate,
        learning_path_active: true
      }, {
        onConflict: "user_id"
      });

    if (error) throw error;

    const { data, error: fetchError } = await client
      .from("user_goals")
      .select("*")
      .eq("user_id", currentUser.id)
      .single();

    if (fetchError) throw fetchError;

    existingGoal = data;

    renderSavedSchedule();
    updatePreview();
    renderJourney();

    showMessage(
      "Your Learning Path has been saved successfully.",
      "success"
    );

  } catch (error) {
    console.error("Save error:", error);

    showMessage(
      error.message || "Could not save your Learning Path.",
      "error"
    );

  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Save my learning path →";
  }
});

// --------------------------------------------------
// EVENTS
// --------------------------------------------------

targetLevelSelect.addEventListener("change", renderJourney);

intervalSelect.addEventListener("change", () => {
  const interval = Number(intervalSelect.value);

  if (interval > 0) {
    const today = getLocalDateString(new Date());

    preview.textContent =
      `${formatDate(addDays(today, interval))} · In ${interval} days`;
  } else {
    preview.textContent = "Choose your schedule";
  }
});

// --------------------------------------------------
// INITIALISE
// --------------------------------------------------

async function initialise() {
  try {
    client = await getSupabaseClient();

    const authenticated = await loadUser();

    if (!authenticated) return;

    await loadLearningPath();

  } catch (error) {
    console.error("Learning Path error:", error);

    showMessage(
      error.message ||
      "Could not load your Learning Path.",
      "error"
    );
  }
}

initialise();
