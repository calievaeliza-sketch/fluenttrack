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
  {
    key: "task_achievement",
    name: "Task achievement"
  }
];

// ==================================================
// SPEAKING TASKS
// ==================================================

const TASKS = {

  A2: [
    {
      type: "Personal response",
      question: "Tell me about your typical school day.",
      instruction:
        "Describe what you usually do during the day.",
      time: 60
    },
    {
      type: "Description",
      question:
        "Describe a place where you like spending time.",
      instruction:
        "Explain what the place looks like and why you like it.",
      time: 75
    },
    {
      type: "Past experience",
      question:
        "Tell me about a memorable weekend.",
      instruction:
        "Say what happened and how you felt.",
      time: 90
    },
    {
      type: "Preference",
      question:
        "Do you prefer spending time with friends or alone?",
      instruction:
        "Choose one and explain your reasons.",
      time: 90
    },
    {
      type: "Future plans",
      question:
        "What would you like to learn next year?",
      instruction:
        "Explain what you want to learn and why.",
      time: 90
    }
  ],

  B1: [
    {
      type: "Personal response",
      question:
        "Tell me about a skill you would like to improve.",
      instruction:
        "Explain why it is important to you.",
      time: 60
    },
    {
      type: "Past experience",
      question:
        "Describe a time when you helped someone.",
      instruction:
        "Explain what happened and what you learned.",
      time: 90
    },
    {
      type: "Opinion",
      question:
        "Is learning English important for teenagers?",
      instruction:
        "Give reasons and at least one example.",
      time: 90
    },
    {
      type: "Comparison",
      question:
        "Compare studying at home and studying at school.",
      instruction:
        "Discuss advantages and disadvantages.",
      time: 120
    },
    {
      type: "Discussion",
      question:
        "How can students become more confident?",
      instruction:
        "Suggest practical ways and explain your ideas.",
      time: 120
    }
  ],

  "B1+": [
    {
      type: "Personal response",
      question:
        "Tell me about a habit you would like to change.",
      instruction:
        "Explain why and how you would change it.",
      time: 60
    },
    {
      type: "Situation",
      question:
        "Describe a time when you had to solve an unexpected problem.",
      instruction:
        "Explain the situation, your actions and the result.",
      time: 90
    },
    {
      type: "Opinion",
      question:
        "Do you think teenagers spend too much time online?",
      instruction:
        "Develop your opinion with reasons and examples.",
      time: 120
    },
    {
      type: "Comparison",
      question:
        "Compare studying alone with studying in a group.",
      instruction:
        "Discuss both options and explain which you prefer.",
      time: 120
    },
    {
      type: "Discussion",
      question:
        "How can schools help students become more independent?",
      instruction:
        "Give practical suggestions and support your ideas.",
      time: 120
    }
  ],

  B2: [
    {
      type: "Personal response",
      question:
        "Describe a goal that required patience and determination.",
      instruction:
        "Explain the difficulties and what the experience taught you.",
      time: 90
    },
    {
      type: "Situation",
      question:
        "Describe a situation when you changed your opinion about something.",
      instruction:
        "Explain what influenced your decision.",
      time: 120
    },
    {
      type: "Opinion",
      question:
        "Should schools focus more on practical skills than academic knowledge?",
      instruction:
        "Present your position with relevant examples.",
      time: 150
    },
    {
      type: "Comparison",
      question:
        "Compare the benefits and drawbacks of technology in education.",
      instruction:
        "Discuss both sides before reaching a conclusion.",
      time: 150
    },
    {
      type: "Discussion",
      question:
        "How can young people prepare for a rapidly changing job market?",
      instruction:
        "Consider different skills and long-term challenges.",
      time: 150
    }
  ],

  C1: [
    {
      type: "Reflection",
      question:
        "Describe an experience that significantly changed your perspective.",
      instruction:
        "Reflect on its wider influence and long-term consequences.",
      time: 120
    },
    {
      type: "Argument",
      question:
        "Should universities prioritise potential over previous academic performance?",
      instruction:
        "Present a balanced argument and defend your position.",
      time: 150
    },
    {
      type: "Abstract discussion",
      question:
        "To what extent does competition encourage personal development?",
      instruction:
        "Consider contrasting perspectives and possible limitations.",
      time: 180
    },
    {
      type: "Problem solving",
      question:
        "How should education systems respond to increasing automation?",
      instruction:
        "Evaluate possible solutions and their consequences.",
      time: 180
    },
    {
      type: "Critical thinking",
      question:
        "Is access to information enough to create an informed society?",
      instruction:
        "Develop a nuanced argument with examples.",
      time: 180
    }
  ],

  C2: [
    {
      type: "Critical reflection",
      question:
        "Discuss how personal ambition can conflict with collective responsibility.",
      instruction:
        "Explore tensions, exceptions and wider implications.",
      time: 150
    },
    {
      type: "Argument",
      question:
        "Can education ever be genuinely neutral?",
      instruction:
        "Evaluate underlying assumptions and contrasting viewpoints.",
      time: 180
    },
    {
      type: "Abstract discussion",
      question:
        "To what extent is individual freedom compatible with social equality?",
      instruction:
        "Construct a sophisticated and balanced argument.",
      time: 210
    },
    {
      type: "Evaluation",
      question:
        "Should technological progress be limited by ethical considerations?",
      instruction:
        "Evaluate competing priorities and potential consequences.",
      time: 210
    },
    {
      type: "Synthesis",
      question:
        "What responsibilities do individuals have in shaping the future of society?",
      instruction:
        "Connect different perspectives and reach a reasoned conclusion.",
      time: 210
    }
  ]

};

// ==================================================
// DOM ELEMENTS
// ==================================================

const elements = {
  loading: document.getElementById("loadingScreen"),
  intro: document.getElementById("introScreen"),
  task: document.getElementById("taskScreen"),
  processing: document.getElementById("processingScreen"),
  result: document.getElementById("resultScreen"),
  error: document.getElementById("errorScreen"),

  currentLevel: document.getElementById("currentLevel"),
  targetLevel: document.getElementById("targetLevel"),

  startBtn: document.getElementById("startAssessmentBtn"),

  taskCounter: document.getElementById("taskCounter"),
  taskType: document.getElementById("taskType"),
  taskQuestion: document.getElementById("taskQuestion"),
  taskInstruction: document.getElementById("taskInstruction"),
  progressDots: document.getElementById("progressDots"),

  timer: document.getElementById("timer"),
  timerBox: document.querySelector(".timer-box"),

  recordBtn: document.getElementById("recordBtn"),
  retryBtn: document.getElementById("retryBtn"),
  nextBtn: document.getElementById("nextTaskBtn"),

  recordingIndicator:
    document.getElementById("recordingIndicator"),

  recordingStatus:
    document.getElementById("recordingStatus"),

  recordingHint:
    document.getElementById("recordingHint"),

  audioPreview:
    document.getElementById("audioPreview"),

  resultBadge:
    document.getElementById("resultBadge"),

  resultTitle:
    document.getElementById("resultTitle"),

  resultDescription:
    document.getElementById("resultDescription"),

  resultCurrentLevel:
    document.getElementById("resultCurrentLevel"),

  resultTargetLevel:
    document.getElementById("resultTargetLevel"),

  overallScore:
    document.getElementById("overallScore"),

  overallScoreBar:
    document.getElementById("overallScoreBar"),

  criteriaResults:
    document.getElementById("criteriaResults"),

  strengthsList:
    document.getElementById("strengthsList"),

  improvementsList:
    document.getElementById("improvementsList"),

  nextFocus:
    document.getElementById("nextFocus"),

  saveStatus:
    document.getElementById("saveStatus"),

  errorMessage:
    document.getElementById("errorMessage"),

  retryConnectionBtn:
    document.getElementById("retryConnectionBtn")
};

// ==================================================
// STATE
// ==================================================

let client = null;
let currentUser = null;
let currentLevel = null;
let targetLevel = null;

let currentTasks = [];
let taskIndex = 0;

let answers = [];

let mediaRecorder = null;
let mediaStream = null;
let audioChunks = [];

let currentAudio = null;
let currentAudioUrl = null;

let timerInterval = null;
let remainingTime = 0;
let recordingStartedAt = 0;

let isRecording = false;
let isPreparing = false;
let isSubmitting = false;

let lastAnalysis = null;
let pendingSave = null;

// ==================================================
// HELPERS
// ==================================================

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function withTimeout(promise, ms, message) {
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      setTimeout(() => {
        reject(new Error(message));
      }, ms);
    })
  ]);
}

function showScreen(name) {
  const screens = [
    elements.loading,
    elements.intro,
    elements.task,
    elements.processing,
    elements.result,
    elements.error
  ];

  screens.forEach(screen => {
    if (screen) {
      screen.classList.add("hidden");
    }
  });

  if (elements[name]) {
    elements[name].classList.remove("hidden");
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(secs).padStart(2, "0")
  );
}

function clampScore(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(
      "The AI returned an invalid speaking score."
    );
  }

  if (number < 0 || number > 100) {
    throw new Error(
      "Speaking scores must be between 0 and 100."
    );
  }

  return number;
}

function showError(message) {
  clearInterval(timerInterval);

  elements.errorMessage.textContent = message;

  showScreen("error");
}

function releaseAudioUrl() {
  if (currentAudioUrl) {
    URL.revokeObjectURL(currentAudioUrl);
    currentAudioUrl = null;
  }

  elements.audioPreview.removeAttribute("src");
  elements.audioPreview.load();
}

function releaseMicrophone() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(track => {
      track.stop();
    });
  }

  mediaStream = null;
}

// ==================================================
// SUPABASE
// ==================================================

async function getSupabaseClient() {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (window.supabaseClient) {
      return window.supabaseClient;
    }

    await delay(100);
  }

  throw new Error(
    "Supabase connection is unavailable. Check supabase.js."
  );
}

async function initialize() {
  try {
    showScreen("loading");

    client = await getSupabaseClient();

    const authResult = await withTimeout(
      client.auth.getUser(),
      12000,
      "Authentication took too long."
    );

    if (authResult.error) {
      throw authResult.error;
    }

    currentUser = authResult.data.user;

    if (!currentUser) {
      window.location.href = "auth.html";
      return;
    }

    const goalResult = await withTimeout(
      client
        .from("user_goals")
        .select("*")
        .eq("user_id", currentUser.id)
        .maybeSingle(),
      15000,
      "Could not load your learning path."
    );

    if (goalResult.error) {
      throw goalResult.error;
    }

    const goal = goalResult.data;

    if (!goal || !goal.current_level) {
      throw new Error(
        "Set up your learning path before starting the assessment."
      );
    }

    currentLevel = String(goal.current_level).trim();

    const levelIndex = LEVELS.indexOf(currentLevel);

    if (levelIndex === -1) {
      throw new Error(
        "Your current level is not supported: " +
        currentLevel
      );
    }

    if (levelIndex === LEVELS.length - 1) {
      throw new Error(
        "You have already reached the highest available level."
      );
    }

    targetLevel = LEVELS[levelIndex + 1];

    if (!TASKS[targetLevel]) {
      throw new Error(
        "No speaking tasks were found for " + targetLevel
      );
    }

    currentTasks = TASKS[targetLevel];

    elements.currentLevel.textContent = currentLevel;
    elements.targetLevel.textContent = targetLevel;

    showScreen("intro");

  } catch (error) {
    console.error("Assessment initialization:", error);

    showError(
      error.message ||
      "Could not initialize your assessment."
    );
  }
}

// ==================================================
// START ASSESSMENT
// ==================================================

function startAssessment() {
  taskIndex = 0;
  answers = [];

  renderTask();

  showScreen("task");
}

function renderProgress() {
  elements.progressDots.innerHTML = "";

  currentTasks.forEach((task, index) => {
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

  releaseAudioUrl();
  releaseMicrophone();

  currentAudio = null;
  audioChunks = [];
  mediaRecorder = null;

  isRecording = false;
  isPreparing = false;

  remainingTime = task.time;

  elements.taskCounter.textContent =
    "Task " + (taskIndex + 1) + " of " +
    currentTasks.length;

  elements.taskType.textContent =
    task.type.toUpperCase();

  elements.taskQuestion.textContent =
    task.question;

  elements.taskInstruction.textContent =
    task.instruction;

  elements.recordingStatus.textContent =
    "Ready to record";

  elements.recordingHint.textContent =
    "Press the microphone and start speaking.";

  elements.recordingIndicator.classList.remove(
    "active"
  );

  elements.recordBtn.classList.remove("recording");
  elements.recordBtn.disabled = false;

  elements.retryBtn.classList.add("hidden");
  elements.nextBtn.disabled = true;

  elements.nextBtn.textContent =
    taskIndex === currentTasks.length - 1
      ? "Submit assessment"
      : "Next task";

  elements.timerBox.classList.remove("warning");

  updateTimer();

  renderProgress();
}

// ==================================================
// MICROPHONE
// ==================================================

function getSupportedAudioType() {
  if (typeof MediaRecorder === "undefined") {
    return "";
  }

  const formats = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus"
  ];

  return (
    formats.find(format =>
      MediaRecorder.isTypeSupported(format)
    ) || ""
  );
}

async function startRecording() {
  if (isRecording || isPreparing) {
    return;
  }

  if (
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    elements.recordingHint.textContent =
      "Microphone access is unavailable. Open the site through HTTPS.";
    return;
  }

  if (typeof MediaRecorder === "undefined") {
    elements.recordingHint.textContent =
      "Audio recording is not supported in this browser.";
    return;
  }

  isPreparing = true;
  elements.recordBtn.disabled = true;

  try {
    releaseAudioUrl();
    releaseMicrophone();

    currentAudio = null;
    audioChunks = [];

    elements.retryBtn.classList.add("hidden");
    elements.nextBtn.disabled = true;

    elements.recordingStatus.textContent =
      "Requesting microphone access...";

    mediaStream =
      await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

    const mimeType = getSupportedAudioType();

    mediaRecorder = mimeType
      ? new MediaRecorder(mediaStream, { mimeType })
      : new MediaRecorder(mediaStream);

    mediaRecorder.ondataavailable = event => {
      if (event.data && event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = finishRecording;

    mediaRecorder.onerror = event => {
      console.error("Recording error:", event);

      clearInterval(timerInterval);
      releaseMicrophone();

      isRecording = false;

      elements.recordBtn.classList.remove("recording");
      elements.recordingIndicator.classList.remove("active");

      elements.recordingStatus.textContent =
        "Recording failed";

      elements.recordingHint.textContent =
        "Please try recording again.";

      elements.retryBtn.classList.remove("hidden");
    };

    mediaRecorder.start(250);

    recordingStartedAt = Date.now();

    isRecording = true;

    elements.recordBtn.disabled = false;

    elements.recordBtn.classList.add("recording");

    elements.recordingIndicator.classList.add("active");

    elements.recordingStatus.textContent =
      "Recording...";

    elements.recordingHint.textContent =
      "Speak naturally. Press the microphone to finish.";

    startTimer();

  } catch (error) {
    console.error("Microphone error:", error);

    releaseMicrophone();

    elements.recordingStatus.textContent =
      "Microphone access failed";

    elements.recordingHint.textContent =
      "Allow microphone access in your browser and try again.";

  } finally {
    isPreparing = false;

    if (!isRecording) {
      elements.recordBtn.disabled = false;
    }
  }
}

function stopRecording() {
  if (
    !isRecording ||
    !mediaRecorder ||
    mediaRecorder.state === "inactive"
  ) {
    return;
  }

  clearInterval(timerInterval);

  isRecording = false;

  elements.recordBtn.disabled = true;

  mediaRecorder.stop();
}

function finishRecording() {
  const mimeType =
    mediaRecorder?.mimeType ||
    audioChunks[0]?.type ||
    "audio/webm";

  const blob = new Blob(audioChunks, {
    type: mimeType
  });

  const durationSeconds = Math.min(
    currentTasks[taskIndex].time,
    Math.round(
      (Date.now() - recordingStartedAt) / 1000
    )
  );

  releaseMicrophone();

  elements.recordBtn.classList.remove("recording");

  elements.recordingIndicator.classList.remove(
    "active"
  );

  elements.recordBtn.disabled = true;

  if (blob.size < 1000 || durationSeconds < 3) {
    currentAudio = null;

    elements.recordingStatus.textContent =
      "Recording is too short";

    elements.recordingHint.textContent =
      "Please record a longer spoken answer.";

    elements.retryBtn.classList.remove("hidden");

    elements.nextBtn.disabled = true;

    return;
  }

  currentAudio = {
    blob,
    mimeType,
    durationSeconds
  };

  currentAudioUrl = URL.createObjectURL(blob);

  elements.audioPreview.src = currentAudioUrl;

  elements.audioPreview.classList.remove("hidden");

  elements.recordingStatus.textContent =
    "Answer recorded";

  elements.recordingHint.textContent =
    "Listen to your answer or continue.";

  elements.retryBtn.classList.remove("hidden");

  elements.nextBtn.disabled = false;
}

function retryRecording() {
  if (isRecording || isPreparing) {
    return;
  }

  currentAudio = null;
  audioChunks = [];

  releaseAudioUrl();

  remainingTime = currentTasks[taskIndex].time;

  elements.timerBox.classList.remove("warning");

  elements.recordingStatus.textContent =
    "Ready to record again";

  elements.recordingHint.textContent =
    "Press the microphone and start speaking.";

  elements.recordBtn.disabled = false;

  elements.retryBtn.classList.add("hidden");

  elements.nextBtn.disabled = true;

  updateTimer();
}

// ==================================================
// TIMER
// ==================================================

function updateTimer() {
  elements.timer.textContent =
    formatTime(remainingTime);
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
      elements.timerBox.classList.add("warning");
    }

    if (remainingTime === 0) {
      stopRecording();
    }
  }, 250);
}

// ==================================================
// NEXT TASK
// ==================================================

function nextTask() {
  if (!currentAudio || isRecording || isPreparing) {
    return;
  }

  const task = currentTasks[taskIndex];

  answers[taskIndex] = {
    taskNumber: taskIndex + 1,
    type: task.type,
    question: task.question,
    instruction: task.instruction,
    durationSeconds:
      currentAudio.durationSeconds,
    mimeType: currentAudio.mimeType,
    blob: currentAudio.blob
  };

  if (taskIndex < currentTasks.length - 1) {
    taskIndex++;

    renderTask();

    return;
  }

  submitAssessment();
}

// ==================================================
// AUDIO FILE EXTENSIONS
// ==================================================

function getExtension(mimeType) {
  if (mimeType.includes("mp4")) {
    return "m4a";
  }

  if (mimeType.includes("ogg")) {
    return "ogg";
  }

  if (mimeType.includes("wav")) {
    return "wav";
  }

  return "webm";
}

// ==================================================
// AI ANALYSIS
// ==================================================

async function requestAIAnalysis() {
  const formData = new FormData();

  const metadata = {
    currentLevel,
    targetLevel,
    language: "en",
    passingScore: PASS_SCORE,

    criteria: CRITERIA.map(item => item.key),

    tasks: answers.map(answer => ({
      taskNumber: answer.taskNumber,
      type: answer.type,
      question: answer.question,
      instruction: answer.instruction,
      durationSeconds: answer.durationSeconds
    }))
  };

  formData.append(
    "metadata",
    JSON.stringify(metadata)
  );

  answers.forEach(answer => {
    const extension = getExtension(
      answer.mimeType
    );

    formData.append(
      "audio_" + answer.taskNumber,
      answer.blob,
      "task_" + answer.taskNumber + "." + extension
    );
  });

  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, 120000);

  try {
    const response = await fetch(AI_URL, {
      method: "POST",
      body: formData,
      signal: controller.signal
    });

    const contentType =
      response.headers.get("content-type") || "";

    if (!contentType.includes("application/json")) {
      throw new Error(
        "The AI service returned an unexpected response."
      );
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error ||
        "The AI service could not analyse your answers."
      );
    }

    return data;

  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        "AI analysis timed out. Please submit again."
      );
    }

    throw error;

  } finally {
    clearTimeout(timeoutId);
  }
}

// ==================================================
// VALIDATE AI RESULT
// ==================================================

function validateAnalysis(data) {
  if (!data || typeof data !== "object") {
    throw new Error("Invalid AI analysis.");
  }

  if (
    data.status !== "complete" ||
    !data.audioEvaluated
  ) {
    throw new Error(
      "The AI service did not confirm that the audio was evaluated."
    );
  }

  if (
    data.targetLevel &&
    data.targetLevel !== targetLevel
  ) {
    throw new Error(
      "The AI returned a result for a different level."
    );
  }

  if (!data.criteria) {
    throw new Error(
      "The AI did not return the six speaking criteria."
    );
  }

  const scores = {};

  CRITERIA.forEach(criterion => {
    const value = data.criteria[criterion.key];

    if (value === undefined || value === null) {
      throw new Error(
        "Missing AI score: " + criterion.name
      );
    }

    scores[criterion.key] = clampScore(value);
  });

  const overall =
    CRITERIA.reduce((sum, criterion) => {
      return sum + scores[criterion.key];
    }, 0) / CRITERIA.length;

  // Compare unrounded scores.
  const passed = CRITERIA.every(criterion => {
    return scores[criterion.key] >= PASS_SCORE;
  });

  const transcripts = Array.isArray(
    data.transcripts
  )
    ? data.transcripts.slice(0, answers.length)
    : [];

  const strengths = Array.isArray(data.strengths)
    ? data.strengths.map(String).slice(0, 6)
    : [];

  const improvements =
    Array.isArray(data.improvements)
      ? data.improvements.map(String).slice(0, 6)
      : [];

  return {
    scores,
    overall,
    passed,
    transcripts,
    strengths,
    improvements,
    nextFocus: String(data.nextFocus || ""),
    feedback: String(data.feedback || "")
  };
}

// ==================================================
// SUBMIT ASSESSMENT
// ==================================================

async function submitAssessment() {
  if (isSubmitting) {
    return;
  }

  if (answers.length !== currentTasks.length) {
    showError(
      "Complete all five speaking tasks before submitting."
    );
    return;
  }

  isSubmitting = true;

  elements.nextBtn.disabled = true;

  showScreen("processing");

  try {
    const rawResult = await requestAIAnalysis();

    lastAnalysis = validateAnalysis(rawResult);

    renderResults(lastAnalysis);

    showScreen("result");

    await saveAssessment(lastAnalysis);

  } catch (error) {
    console.error("Assessment analysis:", error);

    showError(
      error.message ||
      "Could not analyse your speaking."
    );

  } finally {
    isSubmitting = false;

    if (!currentAudio) {
      elements.nextBtn.disabled = false;
    }
  }
}

// ==================================================
// DISPLAY RESULTS
// ==================================================

function renderResults(result) {
  const overallDisplay =
    Math.floor(result.overall);

  elements.resultCurrentLevel.textContent =
    currentLevel;

  elements.resultTargetLevel.textContent =
    targetLevel;

  elements.overallScore.textContent =
    overallDisplay + "%";

  elements.overallScoreBar.style.width =
    result.overall + "%";

  if (result.passed) {
    elements.resultBadge.textContent =
      "TARGET SCORE REACHED";

    elements.resultBadge.className =
      "result-badge passed";

    elements.resultTitle.textContent =
      "Excellent speaking performance.";

    elements.resultDescription.textContent =
      "Your estimated speaking scores reached the 85% threshold in all six criteria.";

  } else {
    elements.resultBadge.textContent =
      "MORE PRACTICE NEEDED";

    elements.resultBadge.className =
      "result-badge failed";

    elements.resultTitle.textContent =
      "Keep working towards your next level.";

    elements.resultDescription.textContent =
      "One or more speaking criteria are below the required 85%.";
  }

  renderCriteria(result.scores);

  renderFeedbackList(
    elements.strengthsList,
    result.strengths,
    "Continue developing your existing strengths."
  );

  renderFeedbackList(
    elements.improvementsList,
    result.improvements,
    "Continue practising all six speaking criteria."
  );

  elements.nextFocus.textContent =
    result.nextFocus ||
    "Focus on the criterion with your lowest score.";

  elements.saveStatus.className =
    "save-status";

  elements.saveStatus.textContent =
    "Saving your assessment...";
}

function renderCriteria(scores) {
  elements.criteriaResults.innerHTML = "";

  CRITERIA.forEach(criterion => {
    const score = scores[criterion.key];

    const passed = score >= PASS_SCORE;

    const item = document.createElement("div");

    item.className = "criterion";

    const top = document.createElement("div");

    top.className = "criterion-top";

    const name = document.createElement("span");

    name.textContent = criterion.name;

    const value = document.createElement("strong");

    value.className = passed ? "good" : "low";

    value.textContent =
      Math.floor(score) + "%";

    top.append(name, value);

    const track = document.createElement("div");

    track.className = "criterion-track";

    const fill = document.createElement("div");

    fill.className = passed
      ? "criterion-fill"
      : "criterion-fill low";

    fill.style.width = score + "%";

    track.appendChild(fill);

    item.append(top, track);

    elements.criteriaResults.appendChild(item);
  });
}

function renderFeedbackList(
  container,
  items,
  fallback
) {
  container.innerHTML = "";

  const list = items.length ? items : [fallback];

  list.forEach(item => {
    const element = document.createElement("div");

    element.className = "feedback-item";

    element.textContent = item;

    container.appendChild(element);
  });
}

// ==================================================
// SAVE TO SUPABASE
// ==================================================

function buildAssessmentRecord(result) {
  return {
    user_id: currentUser.id,

    level_before: currentLevel,

    target_level: targetLevel,

    overall_score: result.overall,

    grammar_score: result.scores.grammar,

    vocabulary_score:
      result.scores.vocabulary,

    speaking_score: result.overall,

    fluency_score: result.scores.fluency,

    coherence_score: result.scores.coherence,

    pronunciation_score:
      result.scores.pronunciation,

    task_achievement_score:
      result.scores.task_achievement,

    passed: result.passed,

    verification_status: "pending",

    transcript: result.transcripts.join("\n\n"),

    answers: answers.map((answer, index) => ({
      task_number: answer.taskNumber,
      type: answer.type,
      question: answer.question,
      instruction: answer.instruction,
      duration_seconds: answer.durationSeconds,
      transcript:
        result.transcripts[index] || ""
    })),

    feedback: {
      criteria: result.scores,
      strengths: result.strengths,
      improvements: result.improvements,
      next_focus: result.nextFocus,
      summary: result.feedback
    },

    completed_at: new Date().toISOString()
  };
}

async function saveAssessment(result) {
  try {
    pendingSave = buildAssessmentRecord(result);

    const { error } = await client
      .from("level_assessments")
      .insert(pendingSave);

    if (error) {
      throw error;
    }

    pendingSave = null;

    elements.saveStatus.className =
      "save-status";

    elements.saveStatus.textContent =
      result.passed
        ? "Result saved. Level transition requires server verification."
        : "Result saved. Continue practising your current level.";

  } catch (error) {
    console.error("Save assessment:", error);

    elements.saveStatus.className =
      "save-status error";

    elements.saveStatus.textContent =
      "Your result is visible, but could not be saved: " +
      error.message;
  }
}

// ==================================================
// EVENTS
// ==================================================

elements.startBtn.addEventListener(
  "click",
  startAssessment
);

elements.recordBtn.addEventListener(
  "click",
  () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  }
);

elements.retryBtn.addEventListener(
  "click",
  retryRecording
);

elements.nextBtn.addEventListener(
  "click",
  nextTask
);

elements.retryConnectionBtn.addEventListener(
  "click",
  () => {
    if (
      answers.length === currentTasks.length &&
      !lastAnalysis
    ) {
      submitAssessment();
    } else {
      initialize();
    }
  }
);

window.addEventListener("beforeunload", () => {
  clearInterval(timerInterval);
  releaseMicrophone();
  releaseAudioUrl();
});

// ==================================================
// INITIALIZE
// ==================================================

document.addEventListener(
  "DOMContentLoaded",
  initialize
);
