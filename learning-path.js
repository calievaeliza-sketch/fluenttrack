"use strict";

const LEVELS = [
  "A1", "A2", "B1", "B1+", "B2", "C1", "C2"
];

let client = null;
let currentUser = null;

const $ = id => document.getElementById(id);

function message(text, type = "") {
  const el = $("formMessage");

  if (!el) {
    console.log(text);
    return;
  }

  el.textContent = text;
  el.style.color =
    type === "error" ? "#dc2626" : "#16a34a";
}

async function connectSupabase() {
  for (let i = 0; i < 50; i++) {
    if (window.supabaseClient?.auth) {
      return window.supabaseClient;
    }

    await new Promise(resolve => setTimeout(resolve, 100));
  }

  throw new Error("Supabase client not found");
}

function formatDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function calculateDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + Number(days));
  return formatDate(date);
}

function getCurrentLevel() {
  const el = $("currentLevel");

  return el?.value || el?.textContent?.trim() || "";
}

function updatePreview() {
  const interval = Number($("assessmentInterval")?.value || 7);
  const date = calculateDate(interval);

  if ($("nextAssessmentPreview")) {
    $("nextAssessmentPreview").textContent = date;
  }

  return date;
}

function updateTargets(current, selected = "") {
  const target = $("targetLevel");
  if (!target) return;

  const index = LEVELS.indexOf(current);
  const nextLevels = LEVELS.slice(index + 1);

  target.innerHTML = "";

  nextLevels.forEach(level => {
    const option = document.createElement("option");
    option.value = level;
    option.textContent = level;
    target.appendChild(option);
  });

  if (nextLevels.includes(selected)) {
    target.value = selected;
  }
}

function renderTrack(current, target) {
  const track = $("levelTrack");
  if (!track) return;

  track.innerHTML = "";

  LEVELS.forEach(level => {
    const item = document.createElement("div");
    item.textContent = level;
    item.className = "level-item";

    if (level === current) {
      item.classList.add("current");
    }

    if (level === target) {
      item.classList.add("target");
    }

    track.appendChild(item);
  });
}

function displayGoal(goal) {
  if (!goal) {
    message("Create your learning path to begin.");
    return;
  }

  const current = goal.current_level || "B1";
  const target = goal.target_level || "";

  const currentEl = $("currentLevel");

  if (currentEl) {
    if ("value" in currentEl) {
      currentEl.value = current;
    } else {
      currentEl.textContent = current;
    }
  }

  updateTargets(current, target);

  if ($("assessmentInterval")) {
    $("assessmentInterval").value =
      String(goal.assessment_interval_days || 7);
  }

  if ($("savedInterval")) {
    $("savedInterval").textContent =
      String(goal.assessment_interval_days || 7);
  }

  if ($("savedDate")) {
    $("savedDate").textContent =
      goal.next_assessment_date || "Not scheduled";
  }

  if ($("pathStatus")) {
    $("pathStatus").textContent =
      goal.learning_path_active ? "Active" : "Inactive";
  }

  renderTrack(current, target);
  updatePreview();

  message("Your learning path is loaded.");
}

async function loadGoal() {
  const { data, error } = await client
    .from("user_goals")
    .select("*")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  console.log("Learning path loaded:", data);
  console.log("Learning path load error:", error);

  if (error) {
    throw error;
  }

  if (data) {
    displayGoal(data);
  } else {
    updateTargets(getCurrentLevel() || "B1");
    updatePreview();
    message("Choose your levels and save your learning path.");
  }
}

async function saveGoal(event) {
  event?.preventDefault();

  const button = $("savePathBtn");

  try {
    if (button) {
      button.disabled = true;
      button.textContent = "Saving...";
    }

    message("Saving your learning path...");

    const currentLevel = getCurrentLevel();
    const targetLevel = $("targetLevel")?.value;
    const interval = Number($("assessmentInterval")?.value);

    if (!LEVELS.includes(currentLevel)) {
      throw new Error("Choose a valid current level.");
    }

    if (
      !LEVELS.includes(targetLevel) ||
      LEVELS.indexOf(targetLevel) <= LEVELS.indexOf(currentLevel)
    ) {
      throw new Error("Choose a higher target level.");
    }

    if (!Number.isFinite(interval) || interval <= 0) {
      throw new Error("Choose a valid assessment interval.");
    }

    const payload = {
      user_id: currentUser.id,
      goal: "Improve English speaking",
      current_level: currentLevel,
      target_level: targetLevel,
      assessment_interval_days: interval,
      next_assessment_date: calculateDate(interval),
      learning_path_active: true
    };

    console.log("Saving learning path:", payload);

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
      throw new Error("Supabase did not return the saved plan.");
    }

    displayGoal(data);

    message(
      "Learning path saved successfully!",
      "success"
    );

  } catch (error) {
    console.error("SAVE ERROR:", error);

    message(
      `Save failed: ${error.message || JSON.stringify(error)}`,
      "error"
    );

  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = "Save learning path";
    }
  }
}

async function initialize() {
  try {
    message("Loading learning path...");

    client = await connectSupabase();

    const { data, error } =
      await client.auth.getUser();

    if (error) throw error;

    if (!data?.user) {
      throw new Error("Please sign in first.");
    }

    currentUser = data.user;

    await loadGoal();

  } catch (error) {
    console.error("INITIALIZATION ERROR:", error);

    message(
      `Error: ${error.message || JSON.stringify(error)}`,
      "error"
    );
  }
}

function start() {
  const form = $("learningPathForm");
  const button = $("savePathBtn");
  const current = $("currentLevel");
  const target = $("targetLevel");
  const interval = $("assessmentInterval");

  if (form) {
    form.addEventListener("submit", saveGoal);
  } else if (button) {
    button.addEventListener("click", saveGoal);
  }

  current?.addEventListener("change", () => {
    updateTargets(getCurrentLevel());
    renderTrack(getCurrentLevel(), target?.value);
  });

  target?.addEventListener("change", () => {
    renderTrack(getCurrentLevel(), target.value);
  });

  interval?.addEventListener("change", updatePreview);

  initialize();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start);
} else {
  start();
}
