
"use strict";

// ============================================
// CONFIGURATION
// ============================================

const LEVELS = [
  "A1",
  "A2",
  "B1",
  "B1+",
  "B2",
  "C1",
  "C2"
];

let client = null;
let currentUser = null;
let diagnosticLevel = null;
let savedGoal = null;

const $ = id => document.getElementById(id);

// ============================================
// UI HELPERS
// ============================================

function message(text, type = "") {
  const el = $("formMessage");
  if (!el) return;

  el.textContent = text;
  el.style.color =
    type === "error" ? "#dc2626" : "#16a34a";
}

function showDiagnosticNotice(title, text, showLink = false) {
  const notice = $("diagnosticNotice");

  if (notice) notice.hidden = false;

  if ($("settingsCard")) {
    $("settingsCard").hidden = true;
  }

  if ($("diagnosticNoticeTitle")) {
    $("diagnosticNoticeTitle").textContent = title;
  }

  if ($("diagnosticNoticeText")) {
    $("diagnosticNoticeText").textContent = text;
  }

  if ($("diagnosticLink")) {
    $("diagnosticLink").style.display =
      showLink ? "inline-block" : "none";
  }
}

function hideDiagnosticNotice() {
  if ($("diagnosticNotice")) {
    $("diagnosticNotice").hidden = true;
  }

  if ($("settingsCard")) {
    $("settingsCard").hidden = false;
  }
}

// ============================================
// SUPABASE CONNECTION
// ============================================

async function connectSupabase() {
  for (let i = 0; i < 50; i++) {
    if (window.supabaseClient?.auth) {
      return window.supabaseClient;
    }

    await new Promise(resolve => setTimeout(resolve, 100));
  }

  throw new Error("Supabase client not found.");
}

// ============================================
// DATE HELPERS
// ============================================

function calculateDate(days) {
  const date = new Date();

  date.setDate(date.getDate() + Number(days));

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function formatDate(dateString) {
  if (!dateString) return "Not scheduled";

  const date = new Date(dateString + "T00:00:00");

  if (Number.isNaN(date.getTime())) {
    return dateString;
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

// ============================================
// LEVEL HELPERS
// ============================================

function normalizeLevel(level) {
  if (!level) return null;

  const normalized = String(level)
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");

  return LEVELS.includes(normalized)
    ? normalized
    : null;
}

function updateTargets(current, selected = "") {
  const target = $("targetLevel");
  if (!target) return;

  target.innerHTML = "";

  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Choose your target level";
  target.appendChild(placeholder);

  const currentIndex = LEVELS.indexOf(current);

  const availableLevels = LEVELS.slice(currentIndex + 1);

  availableLevels.forEach(level => {
    const option = document.createElement("option");

    option.value = level;
    option.textContent = level;

    target.appendChild(option);
  });

  if (availableLevels.includes(selected)) {
    target.value = selected;
  }

  if (availableLevels.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "You have reached the highest level";
    option.disabled = true;
    target.appendChild(option);
  }
}

function renderTrack(current, target) {
  const track = $("levelTrack");
  if (!track) return;

  track.innerHTML = "";

  LEVELS.forEach(level => {
    const item = document.createElement("div");

    item.textContent = level;
    item.className = "track-level";

    if (level === current) {
      item.classList.add("current");
    }

    if (level === target) {
      item.classList.add("target");
    }

    track.appendChild(item);
  });
}

function describeLevel(level) {
  const descriptions = {
    "A1": "Beginner speaking level.",
    "A2": "Elementary speaking level.",
    "B1": "Intermediate speaking level.",
    "B1+": "Strong intermediate speaking level.",
    "B2": "Upper-intermediate speaking level.",
    "C1": "Advanced speaking level.",
    "C2": "Proficient speaking level."
  };

  return descriptions[level] || "Your estimated speaking level.";
}

// ============================================
// LOAD LATEST DIAGNOSTIC
// ============================================

async function loadDiagnostic() {
  const { data, error } = await client
    .from("diagnostic_results")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  console.log("Latest diagnostic:", data);
  console.log("Diagnostic query error:", error);

  if (error) {
    throw error;
  }

  if (!data) {
    return null;
  }

  const level = normalizeLevel(data.estimated_level);

  if (!level) {
    console.warn(
      "Diagnostic result has an unsupported level:",
      data.estimated_level
    );

    return null;
  }

  return {
    level,
    result: data
  };
}

// ============================================
// LOAD EXISTING LEARNING PATH
// ============================================

async function loadExistingGoal() {
  const { data, error } = await client
    .from("user_goals")
    .select("*")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  console.log("Existing learning path:", data);
  console.log("Learning path query error:", error);

  if (error) {
    throw error;
  }

  return data;
}

// ============================================
// DISPLAY LEARNING PATH
// ============================================

function displayGoal(goal, currentLevel) {
  const currentEl = $("currentLevel");

  if (currentEl) {
    currentEl.textContent = currentLevel;
  }

  if ($("levelDescription")) {
    $("levelDescription").textContent =
      describeLevel(currentLevel);
  }

  const targetLevel = normalizeLevel(goal?.target_level);

  updateTargets(currentLevel, targetLevel || "");

  if ($("assessmentInterval")) {
    $("assessmentInterval").value = String(
      goal?.assessment_interval_days || 7
    );
  }

  if ($("savedInterval")) {
    $("savedInterval").textContent = goal
      ? `Every ${goal.assessment_interval_days} days`
      : "Not set";
  }

  if ($("savedDate")) {
    $("savedDate").textContent = goal
      ? formatDate(goal.next_assessment_date)
      : "Not scheduled";
  }

  if ($("pathStatus")) {
    $("pathStatus").textContent =
      goal?.learning_path_active
        ? "Active"
        : "Not started";
  }

  renderTrack(currentLevel, targetLevel);

  updatePreview();

  if ($("journeyMessage")) {
    $("journeyMessage").textContent = goal
      ? `Your journey from ${currentLevel} to ${targetLevel || "your next level"}.`
      : `Your starting point is ${currentLevel}. Choose your target level to create your journey.`;
  }
}

// ============================================
// SCHEDULE PREVIEW
// ============================================

function updatePreview() {
  const interval = Number(
    $("assessmentInterval")?.value || 7
  );

  const date = calculateDate(interval);

  if ($("nextAssessmentPreview")) {
    $("nextAssessmentPreview").textContent =
      formatDate(date);
  }

  return date;
}

// ============================================
// SAVE LEARNING PATH
// ============================================

async function saveGoal(event) {
  event.preventDefault();

  const button = $("savePathBtn");

  try {
    if (!diagnosticLevel) {
      throw new Error(
        "Complete your speaking diagnostic first."
      );
    }

    const currentLevel = savedGoal
      ? normalizeLevel(savedGoal.current_level) || diagnosticLevel
      : diagnosticLevel;

    const targetLevel = normalizeLevel(
      $("targetLevel")?.value
    );

    const interval = Number(
      $("assessmentInterval")?.value
    );

    if (!targetLevel) {
      throw new Error("Choose your target level.");
    }

    if (
      LEVELS.indexOf(targetLevel) <=
      LEVELS.indexOf(currentLevel)
    ) {
      throw new Error(
        "Your target level must be higher than your current level."
      );
    }

    if (![7, 14, 21, 30, 60, 90].includes(interval)) {
      throw new Error("Choose a valid assessment schedule.");
    }

    if (button) {
      button.disabled = true;
      button.textContent = "Saving...";
    }

    message("Saving your learning path...");

    const payload = {
      user_id: currentUser.id,
      goal: "Improve English speaking",
      current_level: currentLevel,
      target_level: targetLevel,
      assessment_interval_days: interval,
      next_assessment_date: calculateDate(interval),
      learning_path_active: true
    };

    console.log("Learning path payload:", payload);

    const { data, error } = await client
      .from("user_goals")
      .upsert(payload, {
        onConflict: "user_id"
      })
      .select()
      .single();

    console.log("Saved learning path:", data);
    console.log("Save error:", error);

    if (error) {
      throw error;
    }

    if (!data) {
      throw new Error("The learning path was not returned by Supabase.");
    }

    savedGoal = data;

    displayGoal(savedGoal, currentLevel);

    message(
      "Your learning path has been saved successfully!"
    );

    if ($("pathStatus")) {
      $("pathStatus").textContent = "Active";
    }

  } catch (error) {
    console.error("SAVE ERROR:", error);

    message(
      `Save failed: ${error.message || String(error)}`,
      "error"
    );

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "Save my learning path →";
    }
  }
}

// ============================================
// INITIALIZATION
// ============================================

async function initialize() {
  try {
    showDiagnosticNotice(
      "Loading your speaking results...",
      "Please wait while we retrieve your diagnostic."
    );

    client = await connectSupabase();

    const { data: authData, error: authError } =
      await client.auth.getUser();

    if (authError) throw authError;

    if (!authData?.user) {
      throw new Error("Please sign in first.");
    }

    currentUser = authData.user;

    const diagnostic = await loadDiagnostic();

    if (!diagnostic) {
      showDiagnosticNotice(
        "Speaking diagnostic required",
        "We could not find a saved speaking diagnostic result. Complete the diagnostic first to establish your current level.",
        true
      );

      if ($("currentLevel")) {
        $("currentLevel").textContent = "—";
      }

      if ($("levelDescription")) {
        $("levelDescription").textContent =
          "Your speaking level has not been established yet.";
      }

      if ($("journeyMessage")) {
        $("journeyMessage").textContent =
          "Complete your speaking diagnostic to begin your journey.";
      }

      return;
    }

    diagnosticLevel = diagnostic.level;

    savedGoal = await loadExistingGoal();

    // Existing progress is preserved.
    // For a new user, the diagnostic establishes the starting level.
    const existingCurrentLevel = normalizeLevel(
      savedGoal?.current_level
    );

    const currentLevel =
      existingCurrentLevel || diagnosticLevel;

    hideDiagnosticNotice();

    displayGoal(savedGoal, currentLevel);

    if (!savedGoal) {
      message(
        "Your diagnostic level is ready. Choose a target level and save your learning path."
      );
    } else {
      message("Your learning path has been loaded.");
    }

  } catch (error) {
    console.error("LEARNING PATH ERROR:", error);

    showDiagnosticNotice(
      "Something went wrong",
      error.message || "Unable to load your learning path.",
      false
    );
  }
}

// ============================================
// EVENT LISTENERS
// ============================================

function start() {
  const form = $("learningPathForm");

  if (form) {
    form.addEventListener("submit", saveGoal);
  }

  $("assessmentInterval")?.addEventListener(
    "change",
    updatePreview
  );

  $("targetLevel")?.addEventListener("change", () => {
    const current = savedGoal
      ? normalizeLevel(savedGoal.current_level) || diagnosticLevel
      : diagnosticLevel;

    renderTrack(current, $("targetLevel").value);
  });

  initialize();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}
