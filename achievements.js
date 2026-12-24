"use strict";

const AI_URL =
  "https://fluenttrack-ai.calievaeliza.workers.dev/assessment";

const LEVELS = [
  "A1", "A2", "B1", "B1+", "B2", "C1", "C2"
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

// ==========================================
// SPEAKING TASKS
// ==========================================

const TASKS = {
  A2: [
    {
      type: "Personal response",
      question: "Tell me about your typical school day.",
      instruction: "Describe what you usually do.",
      time: 60
    },
    {
      type: "Description",
      question: "Describe a place you like.",
      instruction: "Explain what it looks like and why you like it.",
      time: 75
    },
    {
      type: "Past experience",
      question: "Tell me about a memorable weekend.",
      instruction: "Explain what happened.",
      time: 90
    },
    {
      type: "Preference",
      question: "Do you prefer spending time alone or with friends?",
      instruction: "Give reasons.",
      time: 90
    },
    {
      type: "Future plans",
      question: "What would you like to learn next year?",
      instruction: "Explain why.",
      time: 90
    }
  ],

  B1: [
    {
      type: "Personal response",
      question: "Describe a skill you want to improve.",
      instruction: "Explain why.",
      time: 60
    },
    {
      type: "Past experience",
      question: "Describe a time you helped someone.",
      instruction: "Explain what you learned.",
      time: 90
    },
    {
      type: "Opinion",
      question: "Is English important for teenagers?",
      instruction: "Give reasons and an example.",
      time: 90
    },
    {
      type: "Comparison",
      question: "Compare studying at home and at school.",
      instruction: "Discuss advantages and disadvantages.",
      time: 120
    },
    {
      type: "Discussion",
      question: "How can students become more confident?",
      instruction: "Give practical suggestions.",
      time: 120
    }
  ],

  "B1+": [
    {
      type: "Personal response",
      question: "Describe a habit you want to change.",
      instruction: "Explain why and how.",
      time: 60
    },
    {
      type: "Situation",
      question: "Describe an unexpected problem you solved.",
      instruction: "Explain the result.",
      time: 90
    },
    {
      type: "Opinion",
      question: "Do teenagers spend too much time online?",
      instruction: "Support your opinion with examples.",
      time: 120
    },
    {
      type: "Comparison",
      question: "Compare studying alone and in a group.",
      instruction: "Discuss both options.",
      time: 120
    },
    {
      type: "Discussion",
      question: "How can schools encourage independence?",
      instruction: "Develop your ideas.",
      time: 120
    }
  ],

  B2: [
    {
      type: "Reflection",
      question: "Describe a goal that required determination.",
      instruction: "Explain the difficulties and lessons.",
      time: 90
    },
    {
      type: "Situation",
      question: "Describe a time you changed your opinion.",
      instruction: "Explain what influenced you.",
      time: 120
    },
    {
      type: "Opinion",
      question: "Should schools prioritise practical skills?",
      instruction: "Support your position.",
      time: 150
    },
    {
      type: "Comparison",
      question: "Discuss technology in education.",
      instruction: "Consider benefits and drawbacks.",
      time: 150
    },
    {
      type: "Discussion",
      question: "How can young people prepare for future jobs?",
      instruction: "Consider long-term challenges.",
      time: 150
    }
  ],

  C1: [
    {
      type: "Reflection",
      question: "Describe an experience that changed your perspective.",
      instruction: "Discuss its long-term influence.",
      time: 120
    },
    {
      type: "Argument",
      question: "Should universities prioritise potential over grades?",
      instruction: "Present a balanced argument.",
      time: 150
    },
    {
      type: "Discussion",
      question: "Does competition encourage personal development?",
      instruction: "Consider contrasting perspectives.",
      time: 180
    },
    {
      type: "Problem solving",
      question: "How should education respond to automation?",
      instruction: "Evaluate possible solutions.",
      time: 180
    },
    {
      type: "Critical thinking",
      question: "Is access to information enough to create an informed society?",
      instruction: "Develop a nuanced argument.",
      time: 180
    }
  ],

  C2: [
    {
      type: "Reflection",
      question: "How can ambition conflict with collective responsibility?",
      instruction: "Explore wider implications.",
      time: 150
    },
    {
      type: "Argument",
      question: "Can education be genuinely neutral?",
      instruction: "Evaluate underlying assumptions.",
      time: 180
    },
    {
      type: "Discussion",
      question: "Is individual freedom compatible with equality?",
      instruction: "Construct a balanced argument.",
      time: 210
    },
    {
      type: "Evaluation",
      question: "Should ethical considerations limit technological progress?",
      instruction: "Evaluate competing priorities.",
      time: 210
    },
    {
      type: "Synthesis",
      question: "What responsibilities shape society's future?",
      instruction: "Connect perspectives and conclude.",
      time: 210
    }
  ]
};

// ==========================================
// STATE
// ==========================================

let elements = {};
let client = null;
let currentUser = null;
let currentLevel = "";
let targetLevel = "";

let currentTasks = [];
let taskIndex = 0;
let answers = [];

let mediaRecorder = null;
let mediaStream = null;
let chunks = [];
let currentAudio = null;
let audioURL = null;

let timerInterval = null;
let remainingTime = 0;
let startedAt = 0;

let recording = false;
let preparing = false;
let submitting = false;
let initializing = false;
let lastAnalysis = null;

// ==========================================
// HELPERS
// ==========================================

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function withTimeout(promise, ms, message) {
  let timer;

  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(message)),
        ms
      );
    })
  ]).finally(() => clearTimeout(timer));
}

function setText(element, value) {
  if (element) {
    element.textContent = value;
  }
}

function setHidden(element, hidden) {
  if (element) {
    element.classList.toggle("hidden", hidden);
  }
}

function setDisabled(element, disabled) {
  if (element) {
    element.disabled = disabled;
  }
}

function listen(element, event, callback) {
  if (element) {
    element.addEventListener(event, callback);
  }
}

function getScore(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  if (
    !Number.isFinite(number) ||
    number < 0 ||
    number > 100
  ) {
    throw new Error("Invalid AI score.");
  }

  return number;
}

function formatTime(seconds) {
  return (
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0")
  );
}

// ==========================================
// DOM INITIALIZATION
// ==========================================

function setupElements() {
  const byId = id => document.getElementById(id);

  elements = {
    loading: byId("loadingScreen"),
    intro: byId("introScreen"),
    task: byId("taskScreen"),
    processing: byId("processingScreen"),
    result: byId("resultScreen"),
    error: byId("errorScreen"),

    currentLevel: byId("currentLevel"),
    targetLevel: byId("targetLevel"),

    startBtn: byId("startAssessmentBtn"),

    taskCounter: byId("taskCounter"),
    taskType: byId("taskType"),
    taskQuestion: byId("taskQuestion"),
    taskInstruction: byId("taskInstruction"),
    progressDots: byId("progressDots"),

    timer: byId("timer"),
    timerBox: document.querySelector(".timer-box"),

    recordBtn: byId("recordBtn"),
    retryBtn: byId("retryBtn"),
    nextBtn: byId("nextTaskBtn"),

    recordingIndicator: byId("recordingIndicator"),
    recordingStatus: byId("recordingStatus"),
    recordingHint: byId("recordingHint"),
    audioPreview: byId("audioPreview"),

    resultBadge: byId("resultBadge"),
    resultTitle: byId("resultTitle"),
    resultDescription: byId("resultDescription"),
    resultCurrentLevel: byId("resultCurrentLevel"),
    resultTargetLevel: byId("resultTargetLevel"),

    overallScore: byId("overallScore"),
    overallScoreBar: byId("overallScoreBar"),

    criteriaResults: byId("criteriaResults"),
    strengthsList: byId("strengthsList"),
    improvementsList: byId("improvementsList"),
    nextFocus: byId("nextFocus"),
    saveStatus: byId("saveStatus"),

    errorMessage: byId("errorMessage"),
    retryConnectionBtn: byId("retryConnectionBtn")
  };

  const required = [
    "loading", "intro", "task", "processing",
    "result", "error", "startBtn", "recordBtn",
    "retryBtn", "nextBtn", "taskQuestion"
  ];

  const missing = required.filter(
    key => !elements[key]
  );

  if (missing.length) {
    throw new Error(
      "assessment.html is missing required elements: " +
      missing.join(", ")
    );
  }
}

function showScreen(name) {
  const names = [
    "loading", "intro", "task",
    "processing", "result", "error"
  ];

  names.forEach(key => {
    setHidden(elements[key], key !== name);
  });

  window.scrollTo(0, 0);
}

function showError(message) {
  clearInterval(timerInterval);

  console.error("FluentTrack Assessment:", message);

  if (elements.error && elements.errorMessage) {
    setText(elements.errorMessage, message);
    showScreen("error");
  } else {
    const fallback = document.createElement("div");

    fallback.style.cssText =
      "padding:20px;margin:20px;border:1px solid #dc2626;" +
      "border-radius:12px;color:#dc2626;";

    fallback.textContent = message;

    document.body.appendChild(fallback);

    setHidden(elements.loading, true);
  }
}

// ==========================================
// SUPABASE INITIALIZATION
// ==========================================

async function getSupabaseClient() {
  for (let i = 0; i < 40; i++) {
    if (
      window.supabaseClient &&
      window.supabaseClient.auth
    ) {
      return window.supabaseClient;
    }

    await delay(100);
  }

  throw new Error(
    "Supabase connection is unavailable. Check supabase.js."
  );
}

async function initialize() {
  if (initializing) return;

  initializing = true;

  try {
    showScreen("loading");

    client = await getSupabaseClient();

    const auth = await withTimeout(
      client.auth.getUser(),
      12000,
      "Authentication timed out."
    );

    if (auth.error) throw auth.error;

    currentUser = auth.data.user;

    if (!currentUser) {
      window.location.href = "auth.html";
      return;
    }

    const response = await withTimeout(
      client
        .from("user_goals")
        .select("current_level")
        .eq("user_id", currentUser.id)
        .maybeSingle(),
      15000,
      "Learning path request timed out."
    );

    if (response.error) throw response.error;

    currentLevel = String(
      response.data?.current_level || ""
    ).trim().toUpperCase();

    if (!currentLevel) {
      throw new Error(
        "Please set up your learning path first."
      );
    }

    const index = LEVELS.indexOf(currentLevel);

    if (index === -1) {
      throw new Error(
        "Unsupported current level: " + currentLevel
      );
    }

    if (index === LEVELS.length - 1) {
      throw new Error(
        "You have reached the highest available level."
      );
    }

    targetLevel = LEVELS[index + 1];
    currentTasks = TASKS[targetLevel];

    if (!currentTasks) {
      throw new Error("No tasks for " + targetLevel);
    }

    setText(elements.currentLevel, currentLevel);
    setText(elements.targetLevel, targetLevel);

    showScreen("intro");

  } catch (error) {
    console.error("Initialization:", error);

    showError(
      error.message || "Could not load assessment."
    );

  } finally {
    initializing = false;
  }
}

// ==========================================
// ASSESSMENT
// ==========================================

function startAssessment() {
  taskIndex = 0;
  answers = [];
  lastAnalysis = null;

  renderTask();
  showScreen("task");
}

function releaseMicrophone() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(
      track => track.stop()
    );
  }

  mediaStream = null;
}

function releaseAudio() {
  if (audioURL) {
    URL.revokeObjectURL(audioURL);
    audioURL = null;
  }

  if (elements.audioPreview) {
    elements.audioPreview.removeAttribute("src");
    elements.audioPreview.load();
    setHidden(elements.audioPreview, true);
  }
}

function updateTimer() {
  setText(elements.timer, formatTime(remainingTime));
}

function renderProgress() {
  if (!elements.progressDots) return;

  elements.progressDots.replaceChildren();

  currentTasks.forEach((_, index) => {
    const dot = document.createElement("div");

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
  const task = currentTasks[taskIndex];

  clearInterval(timerInterval);
  releaseAudio();
  releaseMicrophone();

  mediaRecorder = null;
  chunks = [];
  currentAudio = null;
  recording = false;
  preparing = false;

  remainingTime = task.time;

  setText(
    elements.taskCounter,
    `Task ${taskIndex + 1} of ${currentTasks.length}`
  );

  setText(elements.taskType, task.type);
  setText(elements.taskQuestion, task.question);
  setText(elements.taskInstruction, task.instruction);

  setText(elements.recordingStatus, "Ready to record");

  setText(
    elements.recordingHint,
    "Press the microphone and start speaking."
  );

  elements.recordBtn?.classList.remove("recording");
  elements.recordingIndicator?.classList.remove("active");
  elements.timerBox?.classList.remove("warning");

  setDisabled(elements.recordBtn, false);
  setDisabled(elements.nextBtn, true);
  setHidden(elements.retryBtn, true);

  setText(
    elements.nextBtn,
    taskIndex === currentTasks.length - 1
      ? "Submit assessment"
      : "Next task"
  );

  updateTimer();
  renderProgress();
}

// ==========================================
// MICROPHONE
// ==========================================

function getAudioType() {
  const formats = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus"
  ];

  return formats.find(type =>
    MediaRecorder.isTypeSupported(type)
  ) || "";
}

async function startRecording() {
  if (recording || preparing || currentAudio) return;

  if (!navigator.mediaDevices?.getUserMedia) {
    setText(
      elements.recordingHint,
      "Microphone access is unavailable. Use HTTPS."
    );
    return;
  }

  if (typeof MediaRecorder === "undefined") {
    setText(
      elements.recordingHint,
      "Audio recording is not supported."
    );
    return;
  }

  preparing = true;
  setDisabled(elements.recordBtn, true);

  try {
    releaseAudio();
    releaseMicrophone();

    chunks = [];

    setText(
      elements.recordingStatus,
      "Requesting microphone access..."
    );

    mediaStream =
      await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

    const type = getAudioType();

    mediaRecorder = type
      ? new MediaRecorder(mediaStream, {
          mimeType: type
        })
      : new MediaRecorder(mediaStream);

    const recorder = mediaRecorder;

    recorder.ondataavailable = event => {
      if (event.data?.size) {
        chunks.push(event.data);
      }
    };

    recorder.onstop = () => finishRecording(recorder);

    recorder.onerror = error => {
      console.error("Recording error:", error);

      clearInterval(timerInterval);
      releaseMicrophone();

      recording = false;

      setText(elements.recordingStatus, "Recording failed");
      setText(elements.recordingHint, "Please try again.");

      setHidden(elements.retryBtn, false);
      setDisabled(elements.recordBtn, false);
    };

    recorder.start(250);

    startedAt = Date.now();
    recording = true;

    setDisabled(elements.recordBtn, false);

    elements.recordBtn?.classList.add("recording");
    elements.recordingIndicator?.classList.add("active");

    setText(elements.recordingStatus, "Recording...");

    setText(
      elements.recordingHint,
      "Speak naturally. Press again to finish."
    );

    startTimer();

  } catch (error) {
    console.error("Microphone:", error);

    releaseMicrophone();

    setText(
      elements.recordingStatus,
      "Microphone access failed"
    );

    setText(
      elements.recordingHint,
      "Allow microphone access and try again."
    );

  } finally {
    preparing = false;

    if (!recording) {
      setDisabled(elements.recordBtn, false);
    }
  }
}

function stopRecording() {
  if (
    !recording ||
    !mediaRecorder ||
    mediaRecorder.state === "inactive"
  ) return;

  clearInterval(timerInterval);

  recording = false;
  setDisabled(elements.recordBtn, true);

  mediaRecorder.stop();
}

function finishRecording(recorder) {
  const type =
    recorder.mimeType ||
    chunks[0]?.type ||
    "audio/webm";

  const blob = new Blob(chunks, { type });

  const durationSeconds = Math.min(
    currentTasks[taskIndex].time,
    Math.round((Date.now() - startedAt) / 1000)
  );

  releaseMicrophone();

  elements.recordBtn?.classList.remove("recording");
  elements.recordingIndicator?.classList.remove("active");

  if (blob.size < 1000 || durationSeconds < 3) {
    currentAudio = null;

    setText(elements.recordingStatus, "Recording too short");

    setText(
      elements.recordingHint,
      "Please record at least 3 seconds."
    );

    setHidden(elements.retryBtn, false);
    setDisabled(elements.nextBtn, true);

    return;
  }

  currentAudio = {
    blob,
    mimeType: type,
    durationSeconds
  };

  audioURL = URL.createObjectURL(blob);

  if (elements.audioPreview) {
    elements.audioPreview.src = audioURL;
    setHidden(elements.audioPreview, false);
  }

  setText(elements.recordingStatus, "Answer recorded");

  setText(
    elements.recordingHint,
    "Listen to your answer or continue."
  );

  setHidden(elements.retryBtn, false);
  setDisabled(elements.nextBtn, false);
}

function retryRecording() {
  if (recording || preparing) return;

  currentAudio = null;
  chunks = [];

  releaseAudio();

  remainingTime = currentTasks[taskIndex].time;

  elements.timerBox?.classList.remove("warning");

  setText(elements.recordingStatus, "Ready to record again");
  setText(elements.recordingHint, "Press the microphone.");

  setDisabled(elements.recordBtn, false);
  setDisabled(elements.nextBtn, true);
  setHidden(elements.retryBtn, true);

  updateTimer();
}

function startTimer() {
  clearInterval(timerInterval);

  const deadline =
    Date.now() + remainingTime * 1000;

  timerInterval = setInterval(() => {
    remainingTime = Math.max(
      0,
      Math.ceil((deadline - Date.now()) / 1000)
    );

    updateTimer();

    if (remainingTime <= 15) {
      elements.timerBox?.classList.add("warning");
    }

    if (remainingTime === 0) {
      stopRecording();
    }
  }, 250);
}

// ==========================================
// NEXT TASK
// ==========================================

function nextTask() {
  if (!currentAudio || recording || preparing) return;

  const task = currentTasks[taskIndex];

  answers[taskIndex] = {
    taskNumber: taskIndex + 1,
    type: task.type,
    question: task.question,
    instruction: task.instruction,
    durationSeconds: currentAudio.durationSeconds,
    mimeType: currentAudio.mimeType,
    blob: currentAudio.blob
  };

  if (taskIndex < currentTasks.length - 1) {
    taskIndex++;
    renderTask();
  } else {
    submitAssessment();
  }
}

// ==========================================
// AI REQUEST
// ==========================================

function getExtension(type) {
  if (type.includes("mp4")) return "m4a";
  if (type.includes("ogg")) return "ogg";
  if (type.includes("wav")) return "wav";
  return "webm";
}

async function requestAIAnalysis() {
  const form = new FormData();

  // Exact fields expected by your Cloudflare Worker.

  form.append("currentLevel", currentLevel);
  form.append("targetLevel", targetLevel);

  form.append(
    "tasks",
    JSON.stringify(
      answers.map(answer => ({
        title: answer.type,
        question: answer.question,
        instruction: answer.instruction,
        durationSeconds: answer.durationSeconds
      }))
    )
  );

  answers.forEach(answer => {
    form.append(
      "audio_" + answer.taskNumber,
      answer.blob,
      "task_" + answer.taskNumber + "." +
        getExtension(answer.mimeType)
    );
  });

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    120000
  );

  try {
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
        "Worker returned an invalid response (HTTP " +
        response.status + ")."
      );
    }

    if (!response.ok || data.success === false) {
      throw new Error(
        data.error ||
        "AI service error (HTTP " + response.status + ")."
      );
    }

    return data;

  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        "AI analysis timed out. Try submitting again."
      );
    }

    throw error;

  } finally {
    clearTimeout(timeout);
  }
}

// ==========================================
// VALIDATE RESULTS
// ==========================================

function validateAnalysis(data) {
  if (
    data.status !== "complete" ||
    data.targetLevel !== targetLevel ||
    !data.criteria
  ) {
    throw new Error(
      "The AI returned incomplete assessment data."
    );
  }

  const scores = {};
  const criterionFeedback = {};

  CRITERIA.forEach(criterion => {
    const item = data.criteria[criterion.key];

    scores[criterion.key] = getScore(
      typeof item === "object"
        ? item?.score
        : item
    );

    criterionFeedback[criterion.key] =
      item?.feedback || "";
  });

  const pronunciationVerified =
    data.pronunciationEvaluated === true &&
    scores.pronunciation !== null;

  if (!pronunciationVerified) {
    scores.pronunciation = null;
  }

  const available = CRITERIA.filter(
    item => scores[item.key] !== null
  );

  if (!available.length) {
    throw new Error("No valid AI scores were returned.");
  }

  const calculatedOverall =
    available.reduce(
      (sum, item) => sum + scores[item.key],
      0
    ) / available.length;

  const overall = getScore(
    data.overallScore ?? calculatedOverall
  );

  // Never promote based on an unverified result.

  const passed =
    pronunciationVerified &&
    data.passed === true &&
    CRITERIA.every(
      item =>
        scores[item.key] !== null &&
        scores[item.key] >= PASS_SCORE
    ) &&
    overall >= PASS_SCORE;

  return {
    scores,
    criterionFeedback,
    overall,
    passed,
    pronunciationVerified,

    transcripts: Array.isArray(data.transcripts)
      ? data.transcripts
      : [],

    strengths: Array.isArray(data.strengths)
      ? data.strengths
      : [],

    improvements: Array.isArray(data.improvements)
      ? data.improvements
      : [],

    nextFocus: Array.isArray(data.nextFocus)
      ? data.nextFocus.join(" · ")
      : String(data.nextFocus || ""),

    feedback: String(data.feedback || "")
  };
}

// ==========================================
// SUBMISSION
// ==========================================

async function submitAssessment() {
  if (submitting) return;

  if (answers.length !== currentTasks.length) {
    showError("Complete all five speaking tasks.");
    return;
  }

  submitting = true;
  setDisabled(elements.nextBtn, true);

  showScreen("processing");

  try {
    const data = await requestAIAnalysis();

    lastAnalysis = validateAnalysis(data);

    renderResults(lastAnalysis);
    showScreen("result");

    await saveAssessment(lastAnalysis);

  } catch (error) {
    console.error("Assessment:", error);

    showError(
      error.message || "Could not analyse your answers."
    );

  } finally {
    submitting = false;
    setDisabled(elements.nextBtn, false);
  }
}

// ==========================================
// DISPLAY RESULTS
// ==========================================

function renderResults(result) {
  setText(elements.resultCurrentLevel, currentLevel);
  setText(elements.resultTargetLevel, targetLevel);

  setText(
    elements.overallScore,
    Math.floor(result.overall) + "%"
  );

  if (elements.overallScoreBar) {
    elements.overallScoreBar.style.width =
      result.overall + "%";
  }

  if (result.passed) {
    setText(elements.resultBadge, "TARGET SCORE REACHED");

    if (elements.resultBadge) {
      elements.resultBadge.className =
        "result-badge passed";
    }

    setText(elements.resultTitle, "Excellent performance.");
    setText(
      elements.resultDescription,
      "All verified criteria reached the required threshold."
    );

  } else if (!result.pronunciationVerified) {
    setText(elements.resultBadge, "PRELIMINARY RESULT");

    if (elements.resultBadge) {
      elements.resultBadge.className = "result-badge";
    }

    setText(
      elements.resultTitle,
      "Your speaking analysis is ready."
    );

    setText(
      elements.resultDescription,
      "Pronunciation has not been directly verified. The displayed overall score covers only the available criteria. Your level remains unchanged."
    );

  } else {
    setText(elements.resultBadge, "MORE PRACTICE NEEDED");

    if (elements.resultBadge) {
      elements.resultBadge.className =
        "result-badge failed";
    }

    setText(
      elements.resultTitle,
      "Keep working towards your next level."
    );

    setText(
      elements.resultDescription,
      "One or more criteria are below 85%."
    );
  }

  renderCriteria(result);

  renderFeedbackList(
    elements.strengthsList,
    result.strengths,
    "Continue developing your strengths."
  );

  renderFeedbackList(
    elements.improvementsList,
    result.improvements,
    "Continue practising spoken English."
  );

  setText(
    elements.nextFocus,
    result.nextFocus || "Develop your weakest skill."
  );

  setText(elements.saveStatus, "Saving your assessment...");
}

function renderCriteria(result) {
  if (!elements.criteriaResults) return;

  elements.criteriaResults.replaceChildren();

  CRITERIA.forEach(criterion => {
    const score = result.scores[criterion.key];

    const item = document.createElement("div");
    item.className = "criterion";

    const top = document.createElement("div");
    top.className = "criterion-top";

    const name = document.createElement("span");
    name.textContent = criterion.name;

    const value = document.createElement("strong");

    value.textContent = score === null
      ? "Not verified"
      : Math.floor(score) + "%";

    if (score !== null) {
      value.className = score >= PASS_SCORE
        ? "good"
        : "low";
    }

    top.append(name, value);
    item.appendChild(top);

    if (score !== null) {
      const track = document.createElement("div");
      track.className = "criterion-track";

      const fill = document.createElement("div");

      fill.className = score >= PASS_SCORE
        ? "criterion-fill"
        : "criterion-fill low";

      fill.style.width = score + "%";

      track.appendChild(fill);
      item.appendChild(track);
    }

    const feedback =
      result.criterionFeedback[criterion.key];

    if (feedback) {
      const text = document.createElement("p");
      text.textContent = feedback;
      item.appendChild(text);
    }

    elements.criteriaResults.appendChild(item);
  });
}

function renderFeedbackList(container, items, fallback) {
  if (!container) return;

  container.replaceChildren();

  const list = items.length ? items : [fallback];

  list.forEach(value => {
    const item = document.createElement("div");

    item.className = "feedback-item";
    item.textContent = String(value);

    container.appendChild(item);
  });
}

// ==========================================
// SAVE TO SUPABASE
// ==========================================

async function saveAssessment(result) {
  const record = {
    user_id: currentUser.id,

    level_before: currentLevel,
    target_level: targetLevel,

    overall_score: result.overall,
    speaking_score: result.overall,

    grammar_score: result.scores.grammar,
    vocabulary_score: result.scores.vocabulary,
    fluency_score: result.scores.fluency,
    coherence_score: result.scores.coherence,
    pronunciation_score: result.scores.pronunciation,

    task_achievement_score:
      result.scores.task_achievement,

    passed: false,
    verification_status: "pending",

    transcript: result.transcripts.join("\n\n"),

    answers: answers.map((answer, index) => ({
      task_number: answer.taskNumber,
      type: answer.type,
      question: answer.question,
      instruction: answer.instruction,
      duration_seconds: answer.durationSeconds,
      transcript: result.transcripts[index] || ""
    })),

    feedback: {
      criteria: result.scores,
      criterion_feedback: result.criterionFeedback,
      pronunciation_verified: result.pronunciationVerified,
      strengths: result.strengths,
      improvements: result.improvements,
      next_focus: result.nextFocus,
      summary: result.feedback
    },

    completed_at: new Date().toISOString()
  };

  try {
    const response = await withTimeout(
      client.from("level_assessments").insert(record),
      15000,
      "Saving timed out."
    );

    if (response.error) throw response.error;

    setText(
      elements.saveStatus,
      "Preliminary result saved. Your current level remains unchanged."
    );

  } catch (error) {
    console.error("Supabase save:", error);

    elements.saveStatus?.classList.add("error");

    setText(
      elements.saveStatus,
      "Result could not be saved: " + error.message
    );
  }
}

// ==========================================
// EVENTS
// ==========================================

function setupEvents() {
  listen(elements.startBtn, "click", startAssessment);

  listen(elements.recordBtn, "click", () => {
    if (recording) {
      stopRecording();
    } else {
      startRecording();
    }
  });

  listen(elements.retryBtn, "click", retryRecording);
  listen(elements.nextBtn, "click", nextTask);

  listen(elements.retryConnectionBtn, "click", () => {
    if (
      answers.length === currentTasks.length &&
      !lastAnalysis
    ) {
      submitAssessment();
    } else {
      initialize();
    }
  });
}

// ==========================================
// BOOT
// ==========================================

function bootAssessment() {
  try {
    setupElements();
    setupEvents();
    initialize();

  } catch (error) {
    console.error("Assessment boot:", error);

    showError(error.message);
  }
}

window.addEventListener("beforeunload", () => {
  clearInterval(timerInterval);
  releaseMicrophone();
  releaseAudio();
});

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    bootAssessment
  );
} else {
  bootAssessment();
}
