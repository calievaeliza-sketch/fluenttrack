"use strict";

const AI_URL =
  "https://fluenttrack-ai.calievaeliza.workers.dev/assessment";

const LEVELS = [
  "A1",
  "A2",
  "B1",
  "B1+",
  "B2",
  "C1",
  "C2"
];

const PASS_SCORE = 85;

const CRITERIA = [
  { key: "fluency", name: "Fluency" },
  { key: "grammar", name: "Grammar" },
  { key: "vocabulary", name: "Vocabulary" },
  { key: "coherence", name: "Coherence" },
  { key: "pronunciation", name: "Pronunciation" },
  { key: "task_achievement", name: "Task achievement" }
];

const TASKS = {
  A2: [
    ["Personal response", "Describe your favourite place.", 60],
    ["Daily life", "Describe your usual school day.", 60],
    ["Comparison", "Compare studying at home and at school.", 75],
    ["Experience", "Talk about a memorable weekend.", 75],
    ["Opinion", "Is learning English important? Why?", 75]
  ],

  B1: [
    ["Personal response", "Describe a challenge you overcame.", 75],
    ["Experience", "Talk about a memorable learning experience.", 75],
    ["Comparison", "Compare online and classroom learning.", 90],
    ["Problem solving", "How can students manage their time better?", 90],
    ["Opinion", "Is success mainly the result of hard work?", 90]
  ],

  "B1+": [
    ["Personal response", "Describe a decision that changed your routine.", 90],
    ["Experience", "Explain a mistake that taught you something important.", 90],
    ["Comparison", "Compare independent learning with learning in a group.", 105],
    ["Problem solving", "How can schools make lessons more engaging?", 105],
    ["Discussion", "Is talent more important than discipline? Explain both sides.", 120]
  ],

  B2: [
    ["Personal response", "Describe an experience that changed your perspective.", 90],
    ["Experience", "Explain how you dealt with a difficult situation.", 105],
    ["Comparison", "Compare traditional education and personalised learning.", 120],
    ["Problem solving", "How should schools prepare students for future careers?", 120],
    ["Discussion", "Does technology improve the quality of human communication?", 120]
  ],

  C1: [
    ["Personal response", "Describe a belief you have reconsidered.", 105],
    ["Experience", "Explain how failure can contribute to personal growth.", 120],
    ["Comparison", "Compare individual responsibility and collective responsibility.", 135],
    ["Problem solving", "How should society address inequality in education?", 150],
    ["Discussion", "Should technological progress be limited by ethical considerations?", 150]
  ],

  C2: [
    ["Reflection", "Discuss the relationship between knowledge and wisdom.", 120],
    ["Analysis", "Explain why certainty can be misleading.", 150],
    ["Comparison", "Compare competing definitions of progress.", 150],
    ["Problem solving", "Discuss how institutions should respond to complex global challenges.", 180],
    ["Discussion", "Is individual freedom compatible with collective responsibility?", 180]
  ]
};

let client = null;
let currentUser = null;
let currentLevel = "";
let targetLevel = "";
let tasks = [];
let taskIndex = 0;
let recordings = [];

let recorder = null;
let stream = null;
let chunks = [];
let timerId = null;
let secondsLeft = 0;
let recordingStarted = 0;
let previewUrl = null;

let initialized = false;
let submitting = false;
let lastAction = "initialize";

const elements = {};

const IDS = [
  "loadingScreen",
  "introScreen",
  "taskScreen",
  "processingScreen",
  "resultScreen",
  "errorScreen",
  "currentLevel",
  "targetLevel",
  "startAssessmentBtn",
  "taskCounter",
  "timer",
  "progressDots",
  "taskType",
  "taskQuestion",
  "taskInstruction",
  "recordingIndicator",
  "recordingStatus",
  "recordBtn",
  "recordingHint",
  "audioPreview",
  "retryBtn",
  "nextTaskBtn",
  "resultBadge",
  "resultTitle",
  "resultDescription",
  "resultCurrentLevel",
  "resultTargetLevel",
  "overallScore",
  "overallScoreBar",
  "criteriaResults",
  "strengthsList",
  "improvementsList",
  "nextFocus",
  "saveStatus",
  "errorMessage",
  "retryConnectionBtn"
];

function $(id) {
  return document.getElementById(id);
}

function collectElements() {
  IDS.forEach(id => {
    elements[id] = $(id);
  });
}

function setText(element, value) {
  if (element) {
    element.textContent = value;
  }
}

function show(element) {
  element?.classList.remove("hidden");
}

function hide(element) {
  element?.classList.add("hidden");
}

function showScreen(name) {
  [
    "loadingScreen",
    "introScreen",
    "taskScreen",
    "processingScreen",
    "resultScreen",
    "errorScreen"
  ].forEach(key => hide(elements[key]));

  show(elements[name]);
  window.scrollTo(0, 0);
}

function showError(message, action = "initialize") {
  lastAction = action;

  console.error("FluentTrack assessment:", message);

  showScreen("errorScreen");

  setText(
    elements.errorMessage,
    String(message || "An unexpected error occurred.")
  );
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function getClient() {
  for (let i = 0; i < 40; i++) {
    if (window.supabaseClient?.auth) {
      return window.supabaseClient;
    }

    await wait(150);
  }

  throw new Error(
    "Supabase is not connected. Check your supabase.js file and internet connection."
  );
}

async function initialize() {
  showScreen("loadingScreen");

  try {
    client = await getClient();

    const { data: authData, error: authError } =
      await client.auth.getUser();

    if (authError) throw authError;

    currentUser = authData?.user;

    if (!currentUser) {
      throw new Error(
        "Please sign in before starting the assessment."
      );
    }

    const { data: goal, error: goalError } = await client
      .from("user_goals")
      .select("current_level,target_level")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (goalError) throw goalError;

    if (!goal) {
      throw new Error(
        "Set up your learning path before taking this assessment."
      );
    }

    currentLevel = String(
      goal.current_level || ""
    ).trim().toUpperCase();

    const index = LEVELS.indexOf(currentLevel);

    if (index === -1) {
      throw new Error(
        `Unknown current level: ${currentLevel || "empty"}.`
      );
    }

    if (index === LEVELS.length - 1) {
      throw new Error(
        "You have already reached the highest available level."
      );
    }

    targetLevel = LEVELS[index + 1];

    if (!TASKS[targetLevel]) {
      throw new Error(
        `Speaking tasks for ${targetLevel} are unavailable.`
      );
    }

    tasks = TASKS[targetLevel];

    recordings = Array(tasks.length).fill(null);
    taskIndex = 0;

    setText(elements.currentLevel, currentLevel);
    setText(elements.targetLevel, targetLevel);

    initialized = true;

    showScreen("introScreen");

  } catch (error) {
    showError(
      error.message || "Could not load your learning path.",
      "initialize"
    );
  }
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(remaining).padStart(2, "0")
  );
}

function clearTimer() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function stopStream() {
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }
}

function clearPreview() {
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl);
    previewUrl = null;
  }

  if (elements.audioPreview) {
    elements.audioPreview.removeAttribute("src");
    elements.audioPreview.load();
    hide(elements.audioPreview);
  }
}

function renderProgress() {
  if (!elements.progressDots) return;

  elements.progressDots.replaceChildren();

  tasks.forEach((_, index) => {
    const dot = document.createElement("span");

    dot.className = "progress-dot";

    if (index < taskIndex) {
      dot.classList.add("completed");
    }

    if (index === taskIndex) {
      dot.classList.add("active");
    }

    elements.progressDots.appendChild(dot);
  });
}

function renderTask() {
  const task = tasks[taskIndex];

  if (!task) {
    showError("Speaking task not found.");
    return;
  }

  clearTimer();
  clearPreview();

  recorder = null;
  chunks = [];

  secondsLeft = task[2];

  setText(
    elements.taskCounter,
    `Task ${taskIndex + 1} of ${tasks.length}`
  );

  setText(elements.taskType, task[0]);
  setText(elements.taskQuestion, task[1]);

  setText(
    elements.taskInstruction,
    "Speak naturally, explain your ideas and give examples where appropriate."
  );

  setText(elements.timer, formatTime(secondsLeft));

  setText(
    elements.recordingStatus,
    "Ready to record"
  );

  setText(
    elements.recordingHint,
    "Press the microphone and start speaking."
  );

  elements.recordBtn.disabled = false;
  elements.nextTaskBtn.disabled = true;

  elements.recordBtn.classList.remove("recording");

  hide(elements.retryBtn);

  setText(
    elements.nextTaskBtn,
    taskIndex === tasks.length - 1
      ? "Submit assessment"
      : "Next task"
  );

  renderProgress();
  showScreen("taskScreen");
}

function startTimer() {
  clearTimer();

  timerId = setInterval(() => {
    secondsLeft = Math.max(0, secondsLeft - 1);

    setText(
      elements.timer,
      formatTime(secondsLeft)
    );

    if (secondsLeft === 0) {
      clearTimer();

      if (recorder?.state === "recording") {
        recorder.stop();
      }
    }
  }, 1000);
}

function getAudioType() {
  if (!window.MediaRecorder?.isTypeSupported) {
    return "";
  }

  const formats = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4"
  ];

  return formats.find(type =>
    MediaRecorder.isTypeSupported(type)
  ) || "";
}

async function startRecording() {
  if (!navigator.mediaDevices?.getUserMedia) {
    setText(
      elements.recordingHint,
      "Your browser does not support microphone recording."
    );
    return;
  }

  if (!window.MediaRecorder) {
    setText(
      elements.recordingHint,
      "Audio recording is not supported in this browser."
    );
    return;
  }

  try {
    elements.recordBtn.disabled = true;

    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true
      }
    });

    const mimeType = getAudioType();

    recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);

    chunks = [];

    recorder.ondataavailable = event => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onerror = event => {
      clearTimer();
      stopStream();

      setText(
        elements.recordingHint,
        event.error?.message || "Recording failed."
      );

      elements.recordBtn.disabled = false;
    };

    recorder.onstop = finishRecording;

    recorder.start();

    recordingStarted = Date.now();

    elements.recordBtn.disabled = false;
    elements.recordBtn.classList.add("recording");

    setText(
      elements.recordingStatus,
      "Recording..."
    );

    setText(
      elements.recordingHint,
      "Speak now. Press the microphone again to finish."
    );

    startTimer();

  } catch (error) {
    stopStream();

    elements.recordBtn.disabled = false;

    setText(
      elements.recordingStatus,
      "Microphone unavailable"
    );

    setText(
      elements.recordingHint,
      "Allow microphone access and try again."
    );
  }
}

function finishRecording() {
  clearTimer();
  stopStream();

  elements.recordBtn.classList.remove("recording");

  const duration = Math.round(
    (Date.now() - recordingStarted) / 1000
  );

  const blob = new Blob(chunks, {
    type: recorder?.mimeType || "audio/webm"
  });

  if (!blob.size || duration < 3) {
    recordings[taskIndex] = null;

    elements.recordBtn.disabled = false;
    elements.nextTaskBtn.disabled = true;

    setText(
      elements.recordingStatus,
      "Recording too short"
    );

    setText(
      elements.recordingHint,
      "Please record at least three seconds."
    );

    return;
  }

  recordings[taskIndex] = {
    blob,
    duration,
    mimeType: blob.type
  };

  clearPreview();

  previewUrl = URL.createObjectURL(blob);

  elements.audioPreview.src = previewUrl;

  show(elements.audioPreview);
  show(elements.retryBtn);

  elements.recordBtn.disabled = true;
  elements.nextTaskBtn.disabled = false;

  setText(
    elements.recordingStatus,
    "Answer recorded"
  );

  setText(
    elements.recordingHint,
    "Listen to your answer or continue."
  );
}

async function toggleRecording() {
  if (recorder?.state === "recording") {
    recorder.stop();
    return;
  }

  await startRecording();
}

function retryRecording() {
  if (recorder?.state === "recording") {
    recorder.stop();
  }

  recordings[taskIndex] = null;

  renderTask();
}

function nextTask() {
  if (!recordings[taskIndex]) {
    setText(
      elements.recordingHint,
      "Record your answer before continuing."
    );

    return;
  }

  if (taskIndex < tasks.length - 1) {
    taskIndex++;
    renderTask();
  } else {
    submitAssessment();
  }
}

function extensionFor(type) {
  if (type.includes("ogg")) return "ogg";
  if (type.includes("mp4")) return "m4a";
  return "webm";
}

async function submitAssessment() {
  if (submitting) return;

  if (recordings.some(item => !item)) {
    showError(
      "Please complete all five speaking tasks.",
      "submit"
    );
    return;
  }

  submitting = true;
  lastAction = "submit";

  showScreen("processingScreen");

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    120000
  );

  try {
    const form = new FormData();

    form.append("currentLevel", currentLevel);
    form.append("targetLevel", targetLevel);

    form.append(
      "tasks",
      JSON.stringify(
        tasks.map((task, index) => ({
          index: index + 1,
          type: task[0],
          question: task[1],
          duration: recordings[index].duration
        }))
      )
    );

    recordings.forEach((recording, index) => {
      form.append(
        `audio_${index + 1}`,
        recording.blob,
        `task-${index + 1}.${extensionFor(recording.mimeType)}`
      );
    });

    const response = await fetch(AI_URL, {
      method: "POST",
      body: form,
      signal: controller.signal
    });

    const raw = await response.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error(
        `AI server returned an invalid response (${response.status}).`
      );
    }

    if (!response.ok) {
      throw new Error(
        data.error ||
        data.message ||
        `AI server error: ${response.status}`
      );
    }

    if (!data.criteria) {
      throw new Error(
        "AI response does not contain evaluation criteria."
      );
    }

    const result = normalizeResult(data);

    renderResult(result);

    showScreen("resultScreen");

    await saveResult(result, data);

  } catch (error) {
    const message = error.name === "AbortError"
      ? "AI analysis took too long. Please try again."
      : error.message || "Could not analyse your speaking.";

    showError(message, "submit");

  } finally {
    clearTimeout(timeout);
    submitting = false;
  }
}

function normalizeResult(data) {
  const criteria = {};

  CRITERIA.forEach(criterion => {
    const item = data.criteria[criterion.key];

    let rawScore;
    let feedback = "";

    if (typeof item === "number") {
      rawScore = item;
    } else if (item && typeof item === "object") {
      rawScore = item.score;
      feedback = String(item.feedback || "");
    }

    if (
      rawScore === null ||
      rawScore === undefined ||
      !Number.isFinite(Number(rawScore))
    ) {
      criteria[criterion.key] = {
        score: null,
        feedback
      };
      return;
    }

    criteria[criterion.key] = {
      score: Math.max(
        0,
        Math.min(100, Number(rawScore))
      ),
      feedback
    };
  });

  const allScores = CRITERIA.map(
    criterion => criteria[criterion.key].score
  );

  const fullyEvaluated = allScores.every(
    score => score !== null
  );

  const overall = fullyEvaluated
    ? allScores.reduce((sum, score) => sum + score, 0)
      / allScores.length
    : null;

  const pronunciationVerified =
    data.pronunciationEvaluated === true;

  const passed =
    data.passed === true &&
    pronunciationVerified &&
    fullyEvaluated &&
    overall >= PASS_SCORE &&
    allScores.every(score => score >= PASS_SCORE);

  return {
    criteria,
    overall,
    passed,
    fullyEvaluated,
    pronunciationVerified,
    strengths: Array.isArray(data.strengths)
      ? data.strengths
      : [],
    improvements: Array.isArray(data.improvements)
      ? data.improvements
      : [],
    nextFocus: Array.isArray(data.nextFocus)
      ? data.nextFocus.join(", ")
      : String(data.nextFocus || "Continue practising speaking.")
  };
}

function renderList(element, items, fallback) {
  if (!element) return;

  element.replaceChildren();

  if (!items.length) {
    setText(element, fallback);
    return;
  }

  const list = document.createElement("ul");

  items.forEach(item => {
    const li = document.createElement("li");
    li.textContent = String(item);
    list.appendChild(li);
  });

  element.appendChild(list);
}

function renderResult(result) {
  setText(elements.resultCurrentLevel, currentLevel);
  setText(elements.resultTargetLevel, targetLevel);

  if (result.passed) {
    setText(elements.resultBadge, "PASSED");
    setText(elements.resultTitle, "Congratulations!");
    setText(
      elements.resultDescription,
      `Your speaking meets the requirements for ${targetLevel}.`
    );
  } else if (!result.fullyEvaluated) {
    setText(elements.resultBadge, "INCOMPLETE EVALUATION");
    setText(elements.resultTitle, "Your preliminary results");
    setText(
      elements.resultDescription,
      "Some speaking criteria could not be verified. Your level has not been unlocked."
    );
  } else {
    setText(elements.resultBadge, "NOT PASSED");
    setText(elements.resultTitle, "Keep practising");
    setText(
      elements.resultDescription,
      "You need at least 85% in every criterion."
    );
  }

  setText(
    elements.overallScore,
    result.overall === null
      ? "Pending"
      : `${Math.round(result.overall)}%`
  );

  if (elements.overallScoreBar) {
    elements.overallScoreBar.style.width =
      `${result.overall ?? 0}%`;
  }

  if (elements.criteriaResults) {
    elements.criteriaResults.replaceChildren();

    CRITERIA.forEach(criterion => {
      const item = result.criteria[criterion.key];

      const row = document.createElement("div");
      row.className = "criterion-row";

      const heading = document.createElement("div");
      heading.className = "criterion-heading";

      const name = document.createElement("strong");
      name.textContent = criterion.name;

      const score = document.createElement("span");

      score.textContent = item.score === null
        ? "Not verified"
        : `${Math.round(item.score)}%`;

      heading.append(name, score);

      const track = document.createElement("div");
      track.className = "score-track";

      const bar = document.createElement("div");
      bar.style.width = `${item.score ?? 0}%`;

      track.appendChild(bar);

      const feedback = document.createElement("p");
      feedback.textContent = item.feedback;

      row.append(heading, track, feedback);

      elements.criteriaResults.appendChild(row);
    });
  }

  renderList(
    elements.strengthsList,
    result.strengths,
    "No detailed feedback available yet."
  );

  renderList(
    elements.improvementsList,
    result.improvements,
    "No detailed feedback available yet."
  );

  setText(elements.nextFocus, result.nextFocus);
}

async function saveResult(result, rawData) {
  setText(
    elements.saveStatus,
    "Saving your assessment..."
  );

  try {
    const payload = {
      user_id: currentUser.id,
      level_before: currentLevel,
      target_level: targetLevel,
      overall_score: result.overall,
      fluency_score: result.criteria.fluency.score,
      grammar_score: result.criteria.grammar.score,
      vocabulary_score: result.criteria.vocabulary.score,
      coherence_score: result.criteria.coherence.score,
      pronunciation_score: result.criteria.pronunciation.score,
      task_achievement_score: result.criteria.task_achievement.score,
      passed: result.passed,
      verification_status: result.pronunciationVerified
        ? "verified"
        : "pending",
      feedback: {
        criteria: result.criteria,
        strengths: result.strengths,
        improvements: result.improvements,
        nextFocus: result.nextFocus
      }
    };

    const { error } = await client
      .from("level_assessments")
      .insert(payload);

    if (error) throw error;

    setText(
      elements.saveStatus,
      "Assessment saved."
    );

  } catch (error) {
    console.error("Assessment saving error:", error);

    setText(
      elements.saveStatus,
      `Results could not be saved: ${error.message}`
    );
  }
}

function bindEvents() {
  elements.startAssessmentBtn.addEventListener(
    "click",
    () => {
      if (!initialized) return;
      renderTask();
    }
  );

  elements.recordBtn.addEventListener(
    "click",
    toggleRecording
  );

  elements.retryBtn.addEventListener(
    "click",
    retryRecording
  );

  elements.nextTaskBtn.addEventListener(
    "click",
    nextTask
  );

  elements.retryConnectionBtn.addEventListener(
    "click",
    () => {
      if (
        lastAction === "submit" &&
        recordings.every(Boolean)
      ) {
        submitAssessment();
      } else {
        initialize();
      }
    }
  );
}

function startApp() {
  collectElements();

  const missing = IDS.filter(id => !elements[id]);

  if (missing.length) {
    console.error("Missing HTML elements:", missing);

    const errorScreen = $("errorScreen");
    const loadingScreen = $("loadingScreen");
    const errorMessage = $("errorMessage");

    loadingScreen?.classList.add("hidden");
    errorScreen?.classList.remove("hidden");

    if (errorMessage) {
      errorMessage.textContent =
        `HTML and JavaScript mismatch. Missing: ${missing.join(", ")}`;
    }

    return;
  }

  bindEvents();
  initialize();
}

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    startApp,
    { once: true }
  );
} else {
  startApp();
}
