"use strict";

/* ========================================
   FLUENTTRACK SPEAKING ASSESSMENT
   Version 7
======================================== */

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

/* ========================================
   SPEAKING TASKS
======================================== */

const TASKS = {
  A2: [
    {
      type: "Personal response",
      question: "Describe your favourite place.",
      instruction: "Explain what it looks like and why you like it.",
      time: 60
    },
    {
      type: "Daily life",
      question: "Describe your usual school day.",
      instruction: "Talk about your lessons and activities.",
      time: 60
    },
    {
      type: "Comparison",
      question: "Compare studying at home and at school.",
      instruction: "Give advantages and disadvantages.",
      time: 75
    },
    {
      type: "Experience",
      question: "Talk about a memorable weekend.",
      instruction: "Describe what happened and how you felt.",
      time: 75
    },
    {
      type: "Opinion",
      question: "Why is learning English important?",
      instruction: "Give reasons and examples.",
      time: 75
    }
  ],

  B1: [
    {
      type: "Personal response",
      question: "Describe a challenge you overcame.",
      instruction: "Explain the problem and how you solved it.",
      time: 75
    },
    {
      type: "Experience",
      question: "Talk about a memorable learning experience.",
      instruction: "Explain what you learned from it.",
      time: 75
    },
    {
      type: "Comparison",
      question: "Compare online and classroom learning.",
      instruction: "Discuss advantages and disadvantages.",
      time: 90
    },
    {
      type: "Problem solving",
      question: "How can students manage their time better?",
      instruction: "Suggest practical solutions.",
      time: 90
    },
    {
      type: "Opinion",
      question: "Is success mainly the result of hard work?",
      instruction: "Explain your opinion with examples.",
      time: 90
    }
  ],

  "B1+": [
    {
      type: "Personal response",
      question: "Describe a decision that changed your routine.",
      instruction: "Explain why you made it and what happened afterwards.",
      time: 90
    },
    {
      type: "Experience",
      question: "Explain a mistake that taught you something important.",
      instruction: "Describe the situation and what you learned.",
      time: 90
    },
    {
      type: "Comparison",
      question: "Compare independent learning with group learning.",
      instruction: "Discuss which approach works better and why.",
      time: 105
    },
    {
      type: "Problem solving",
      question: "How can schools make lessons more engaging?",
      instruction: "Suggest solutions and explain their benefits.",
      time: 105
    },
    {
      type: "Discussion",
      question: "Is talent more important than discipline?",
      instruction: "Consider both sides and give your own opinion.",
      time: 120
    }
  ],

  B2: [
    {
      type: "Personal response",
      question: "Describe an experience that changed your perspective.",
      instruction: "Explain how your thinking changed.",
      time: 90
    },
    {
      type: "Experience",
      question: "Explain how you dealt with a difficult situation.",
      instruction: "Reflect on your decisions and their consequences.",
      time: 105
    },
    {
      type: "Comparison",
      question: "Compare traditional and personalised education.",
      instruction: "Evaluate both approaches.",
      time: 120
    },
    {
      type: "Problem solving",
      question: "How should schools prepare students for future careers?",
      instruction: "Propose and justify realistic solutions.",
      time: 120
    },
    {
      type: "Discussion",
      question: "Does technology improve human communication?",
      instruction: "Present arguments for and against.",
      time: 120
    }
  ],

  C1: [
    {
      type: "Reflection",
      question: "Describe a belief you have reconsidered.",
      instruction: "Explain the reasons behind the change.",
      time: 105
    },
    {
      type: "Analysis",
      question: "How can failure contribute to personal growth?",
      instruction: "Develop a nuanced argument.",
      time: 120
    },
    {
      type: "Comparison",
      question: "Compare individual and collective responsibility.",
      instruction: "Discuss their relationship.",
      time: 135
    },
    {
      type: "Problem solving",
      question: "How should society address inequality in education?",
      instruction: "Evaluate possible approaches.",
      time: 150
    },
    {
      type: "Discussion",
      question: "Should technological progress be limited by ethical considerations?",
      instruction: "Present a balanced argument and conclusion.",
      time: 150
    }
  ],

  C2: [
    {
      type: "Reflection",
      question: "Discuss the relationship between knowledge and wisdom.",
      instruction: "Develop and support your interpretation.",
      time: 120
    },
    {
      type: "Analysis",
      question: "Why can certainty be misleading?",
      instruction: "Explore the complexity of the issue.",
      time: 150
    },
    {
      type: "Comparison",
      question: "Compare competing definitions of progress.",
      instruction: "Evaluate their implications.",
      time: 150
    },
    {
      type: "Problem solving",
      question: "How should institutions respond to complex global challenges?",
      instruction: "Discuss competing priorities and limitations.",
      time: 180
    },
    {
      type: "Discussion",
      question: "Is individual freedom compatible with collective responsibility?",
      instruction: "Develop a sophisticated argument.",
      time: 180
    }
  ]
};

/* ========================================
   STATE
======================================== */

let client = null;
let currentUser = null;
let currentLevel = "";
let targetLevel = "";
let tasks = [];
let currentTask = 0;
let recordings = [];

let mediaRecorder = null;
let mediaStream = null;
let audioChunks = [];
let recordingStartedAt = 0;
let recordingUrl = null;
let timerInterval = null;
let remainingTime = 0;

let isInitialized = false;
let isSubmitting = false;
let retryAction = "initialize";

const elements = {};

const ELEMENT_IDS = [
  "loadingScreen",
  "loadingMessage",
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
  "recordingStatus",
  "recordingHint",
  "recordBtn",
  "audioPreview",
  "retryBtn",
  "nextTaskBtn",
  "processingMessage",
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

/* ========================================
   DOM HELPERS
======================================== */

function getElement(id) {
  return document.getElementById(id);
}

function collectElements() {
  ELEMENT_IDS.forEach(id => {
    elements[id] = getElement(id);
  });
}

function setText(element, value) {
  if (element) {
    element.textContent = String(value ?? "");
  }
}

function show(element) {
  if (!element) return;

  element.classList.remove("hidden");
  element.style.removeProperty("display");
}

function hide(element) {
  if (!element) return;

  element.classList.add("hidden");
  element.style.display = "none";
}

function showScreen(screenName) {
  const screens = [
    "loadingScreen",
    "introScreen",
    "taskScreen",
    "processingScreen",
    "resultScreen",
    "errorScreen"
  ];

  screens.forEach(name => {
    hide(elements[name]);
  });

  show(elements[screenName]);

  window.scrollTo(0, 0);
}

function displayError(message, action = "initialize") {
  retryAction = action;

  console.error("Assessment error:", message);

  showScreen("errorScreen");

  setText(
    elements.errorMessage,
    message || "An unexpected error occurred."
  );
}

function updateLoading(message) {
  setText(elements.loadingMessage, message);
}

/* ========================================
   TIMEOUT PROTECTION
======================================== */

function wait(milliseconds) {
  return new Promise(resolve => {
    setTimeout(resolve, milliseconds);
  });
}

function withTimeout(promise, milliseconds, message) {
  let timeoutId;

  const timeoutPromise = new Promise((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(message));
    }, milliseconds);
  });

  return Promise.race([
    promise,
    timeoutPromise
  ]).finally(() => {
    clearTimeout(timeoutId);
  });
}

/* ========================================
   SUPABASE CONNECTION
======================================== */

async function findSupabaseClient() {
  for (let attempt = 0; attempt < 30; attempt++) {

    const possibleClients = [
      window.supabaseClient,
      window.client,
      window.supabaseInstance
    ];

    const foundClient = possibleClients.find(
      item =>
        item &&
        typeof item.auth?.getUser === "function" &&
        typeof item.from === "function"
    );

    if (foundClient) {
      return foundClient;
    }

    updateLoading(
      "Connecting to database... " +
      `${attempt + 1}/30`
    );

    await wait(150);
  }

  throw new Error(
    "Supabase client was not found. Check supabase.js."
  );
}

/* ========================================
   INITIALIZATION
======================================== */

async function initializeAssessment() {
  try {
    isInitialized = false;

    showScreen("loadingScreen");

    updateLoading("Starting FluentTrack...");

    client = await findSupabaseClient();

    updateLoading("Checking your account...");

    const authResponse = await withTimeout(
      client.auth.getUser(),
      12000,
      "Account verification timed out."
    );

    if (authResponse.error) {
      throw authResponse.error;
    }

    currentUser = authResponse.data?.user;

    if (!currentUser) {
      throw new Error(
        "You are not signed in. Please sign in first."
      );
    }

    updateLoading("Loading your learning path...");

    const goalResponse = await withTimeout(
      client
        .from("user_goals")
        .select("current_level,target_level")
        .eq("user_id", currentUser.id)
        .maybeSingle(),
      12000,
      "Loading your learning path timed out."
    );

    if (goalResponse.error) {
      throw goalResponse.error;
    }

    const goal = goalResponse.data;

    if (!goal) {
      throw new Error(
        "Learning path not found. Please set up your learning path first."
      );
    }

    currentLevel = String(
      goal.current_level || ""
    ).trim().toUpperCase();

    const levelIndex = LEVELS.indexOf(currentLevel);

    if (levelIndex === -1) {
      throw new Error(
        `Invalid current level: ${currentLevel || "empty"}.`
      );
    }

    if (levelIndex === LEVELS.length - 1) {
      throw new Error(
        "You have reached the highest available level."
      );
    }

    targetLevel = LEVELS[levelIndex + 1];

    tasks = TASKS[targetLevel];

    if (!tasks || tasks.length !== 5) {
      throw new Error(
        `Assessment tasks for ${targetLevel} are unavailable.`
      );
    }

    recordings = Array(tasks.length).fill(null);

    currentTask = 0;

    setText(elements.currentLevel, currentLevel);
    setText(elements.targetLevel, targetLevel);

    isInitialized = true;

    showScreen("introScreen");

  } catch (error) {
    displayError(
      error.message || "Could not initialize assessment."
    );
  }
}

/* ========================================
   TIMER
======================================== */

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secondsPart = seconds % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(secondsPart).padStart(2, "0")
  );
}

function stopTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function startTimer() {
  stopTimer();

  const endTime = Date.now() + remainingTime * 1000;

  timerInterval = setInterval(() => {

    remainingTime = Math.max(
      0,
      Math.ceil((endTime - Date.now()) / 1000)
    );

    setText(
      elements.timer,
      formatTime(remainingTime)
    );

    if (remainingTime === 0) {
      stopTimer();

      if (
        mediaRecorder &&
        mediaRecorder.state === "recording"
      ) {
        mediaRecorder.stop();
      }
    }

  }, 250);
}

/* ========================================
   AUDIO HELPERS
======================================== */

function stopMicrophone() {
  if (mediaStream) {
    mediaStream.getTracks().forEach(track => {
      track.stop();
    });

    mediaStream = null;
  }
}

function clearAudioPreview() {
  if (elements.audioPreview) {
    elements.audioPreview.pause();
    elements.audioPreview.removeAttribute("src");
    elements.audioPreview.load();
    hide(elements.audioPreview);
  }

  if (recordingUrl) {
    URL.revokeObjectURL(recordingUrl);
    recordingUrl = null;
  }
}

function getSupportedAudioType() {
  if (
    typeof MediaRecorder === "undefined" ||
    typeof MediaRecorder.isTypeSupported !== "function"
  ) {
    return "";
  }

  const supportedTypes = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4"
  ];

  return supportedTypes.find(type => {
    return MediaRecorder.isTypeSupported(type);
  }) || "";
}

/* ========================================
   PROGRESS
======================================== */

function renderProgress() {
  const container = elements.progressDots;

  if (!container) return;

  container.replaceChildren();

  tasks.forEach((_, index) => {

    const dot = document.createElement("span");

    dot.className = "progress-dot";

    if (index < currentTask) {
      dot.classList.add("completed");
    }

    if (index === currentTask) {
      dot.classList.add("active");
    }

    container.appendChild(dot);
  });
}

/* ========================================
   TASK DISPLAY
======================================== */

function renderTask() {
  const task = tasks[currentTask];

  if (!task) {
    displayError("Speaking task not found.");
    return;
  }

  stopTimer();
  clearAudioPreview();

  mediaRecorder = null;
  audioChunks = [];
  remainingTime = task.time;

  setText(
    elements.taskCounter,
    `Task ${currentTask + 1} of ${tasks.length}`
  );

  setText(elements.taskType, task.type);
  setText(elements.taskQuestion, task.question);
  setText(elements.taskInstruction, task.instruction);
  setText(elements.timer, formatTime(remainingTime));

  setText(
    elements.recordingStatus,
    "Ready to record"
  );

  setText(
    elements.recordingHint,
    "Press the microphone and start speaking."
  );

  elements.recordBtn.disabled = false;
  elements.recordBtn.classList.remove("recording");

  elements.nextTaskBtn.disabled = true;

  hide(elements.retryBtn);

  setText(
    elements.nextTaskBtn,
    currentTask === tasks.length - 1
      ? "Submit assessment"
      : "Next task"
  );

  renderProgress();

  showScreen("taskScreen");
}

/* ========================================
   START RECORDING
======================================== */

async function startRecording() {
  if (!navigator.mediaDevices?.getUserMedia) {
    setText(
      elements.recordingHint,
      "Microphone access is unavailable."
    );
    return;
  }

  if (typeof MediaRecorder === "undefined") {
    setText(
      elements.recordingHint,
      "Your browser does not support audio recording."
    );
    return;
  }

  try {
    elements.recordBtn.disabled = true;

    setText(
      elements.recordingStatus,
      "Connecting microphone..."
    );

    mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });

    const audioType = getSupportedAudioType();

    mediaRecorder = audioType
      ? new MediaRecorder(mediaStream, {
          mimeType: audioType
        })
      : new MediaRecorder(mediaStream);

    audioChunks = [];

    mediaRecorder.ondataavailable = event => {
      if (event.data && event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onerror = event => {
      stopTimer();
      stopMicrophone();

      elements.recordBtn.disabled = false;

      setText(
        elements.recordingStatus,
        "Recording failed"
      );

      setText(
        elements.recordingHint,
        event.error?.message ||
        "Please try recording again."
      );
    };

    mediaRecorder.onstop = finishRecording;

    mediaRecorder.start();

    recordingStartedAt = Date.now();

    elements.recordBtn.disabled = false;

    elements.recordBtn.classList.add("recording");

    elements.recordBtn.setAttribute(
      "aria-label",
      "Stop recording"
    );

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
    stopMicrophone();

    elements.recordBtn.disabled = false;

    setText(
      elements.recordingStatus,
      "Microphone unavailable"
    );

    setText(
      elements.recordingHint,
      "Allow microphone access and try again."
    );

    console.error(error);
  }
}

/* ========================================
   FINISH RECORDING
======================================== */

function finishRecording() {
  stopTimer();
  stopMicrophone();

  elements.recordBtn.classList.remove("recording");

  elements.recordBtn.setAttribute(
    "aria-label",
    "Start recording"
  );

  const duration = Math.round(
    (Date.now() - recordingStartedAt) / 1000
  );

  const audioBlob = new Blob(audioChunks, {
    type: mediaRecorder?.mimeType || "audio/webm"
  });

  if (!audioBlob.size || duration < 3) {

    recordings[currentTask] = null;

    elements.recordBtn.disabled = false;
    elements.nextTaskBtn.disabled = true;

    setText(
      elements.recordingStatus,
      "Recording too short"
    );

    setText(
      elements.recordingHint,
      "Record at least three seconds."
    );

    return;
  }

  recordings[currentTask] = {
    blob: audioBlob,
    duration: duration,
    mimeType: audioBlob.type
  };

  clearAudioPreview();

  recordingUrl = URL.createObjectURL(audioBlob);

  elements.audioPreview.src = recordingUrl;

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

/* ========================================
   RECORDING CONTROLS
======================================== */

async function toggleRecording() {
  if (
    mediaRecorder &&
    mediaRecorder.state === "recording"
  ) {
    mediaRecorder.stop();
    return;
  }

  await startRecording();
}

function retryRecording() {
  recordings[currentTask] = null;

  renderTask();
}

function nextTask() {
  if (!recordings[currentTask]) {
    setText(
      elements.recordingHint,
      "Please record your answer first."
    );
    return;
  }

  if (currentTask < tasks.length - 1) {
    currentTask++;
    renderTask();
  } else {
    submitAssessment();
  }
}

/* ========================================
   AI SUBMISSION
======================================== */

function getFileExtension(mimeType) {
  if (mimeType.includes("ogg")) return "ogg";
  if (mimeType.includes("mp4")) return "m4a";
  return "webm";
}

async function submitAssessment() {
  if (isSubmitting) return;

  if (recordings.some(item => !item)) {
    displayError(
      "Complete all five speaking tasks.",
      "submit"
    );
    return;
  }

  isSubmitting = true;
  retryAction = "submit";

  showScreen("processingScreen");

  setText(
    elements.processingMessage,
    "Uploading your speaking answers..."
  );

  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, 120000);

  try {
    const formData = new FormData();

    formData.append("currentLevel", currentLevel);
    formData.append("targetLevel", targetLevel);

    formData.append(
      "tasks",
      JSON.stringify(
        tasks.map((task, index) => ({
          index: index + 1,
          type: task.type,
          question: task.question,
          duration: recordings[index].duration
        }))
      )
    );

    recordings.forEach((recording, index) => {

      const extension = getFileExtension(
        recording.mimeType
      );

      formData.append(
        `audio_${index + 1}`,
        recording.blob,
        `task-${index + 1}.${extension}`
      );
    });

    setText(
      elements.processingMessage,
      "Waiting for AI analysis..."
    );

    const response = await fetch(AI_URL, {
      method: "POST",
      body: formData,
      signal: controller.signal
    });

    const responseText = await response.text();

    let data;

    try {
      data = JSON.parse(responseText);
    } catch {
      throw new Error(
        `Invalid server response (${response.status}): ${responseText.slice(0, 150)}`
      );
    }

    if (!response.ok) {
      throw new Error(
        data.error ||
        data.message ||
        `Server error ${response.status}`
      );
    }

    if (!data.criteria) {
      throw new Error(
        "AI server did not return speaking criteria."
      );
    }

    const result = normalizeResult(data);

    renderResult(result);

    showScreen("resultScreen");

    await saveResult(result);

  } catch (error) {

    if (error.name === "AbortError") {
      displayError(
        "AI analysis took too long. Try again.",
        "submit"
      );
    } else {
      displayError(
        error.message || "Could not analyse speaking.",
        "submit"
      );
    }

  } finally {
    clearTimeout(timeoutId);
    isSubmitting = false;
  }
}

/* ========================================
   RESULT NORMALIZATION
======================================== */

function normalizeResult(data) {
  const criteria = {};

  CRITERIA.forEach(criterion => {

    const item = data.criteria[criterion.key];

    const rawScore =
      typeof item === "number"
        ? item
        : item?.score;

    const feedback =
      typeof item === "object" && item
        ? String(item.feedback || "")
        : "";

    const validScore =
      rawScore !== null &&
      rawScore !== undefined &&
      rawScore !== "" &&
      Number.isFinite(Number(rawScore));

    criteria[criterion.key] = {
      score: validScore
        ? Math.max(
            0,
            Math.min(100, Number(rawScore))
          )
        : null,
      feedback
    };
  });

  const scores = CRITERIA.map(
    criterion => criteria[criterion.key].score
  );

  const complete = scores.every(
    score => score !== null
  );

  const overall = complete
    ? scores.reduce((sum, score) => sum + score, 0)
      / scores.length
    : null;

  const pronunciationVerified =
    data.pronunciationEvaluated === true;

  const passed =
    data.passed === true &&
    pronunciationVerified &&
    complete &&
    overall >= PASS_SCORE &&
    scores.every(score => score >= PASS_SCORE);

  return {
    criteria,
    overall,
    complete,
    pronunciationVerified,
    passed,

    strengths: Array.isArray(data.strengths)
      ? data.strengths
      : [],

    improvements: Array.isArray(data.improvements)
      ? data.improvements
      : [],

    nextFocus: Array.isArray(data.nextFocus)
      ? data.nextFocus.join(", ")
      : String(
          data.nextFocus ||
          "Continue practising speaking."
        )
  };
}

/* ========================================
   RESULT DISPLAY
======================================== */

function renderFeedbackList(element, items) {
  if (!element) return;

  element.replaceChildren();

  if (!items.length) {
    setText(
      element,
      "No detailed feedback available."
    );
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

  setText(
    elements.resultCurrentLevel,
    currentLevel
  );

  setText(
    elements.resultTargetLevel,
    targetLevel
  );

  if (result.passed) {

    setText(elements.resultBadge, "PASSED");

    setText(
      elements.resultTitle,
      "Excellent work!"
    );

    setText(
      elements.resultDescription,
      `You reached the speaking requirements for ${targetLevel}.`
    );

  } else if (!result.complete) {

    setText(
      elements.resultBadge,
      "PRELIMINARY RESULT"
    );

    setText(
      elements.resultTitle,
      "Your speaking analysis"
    );

    setText(
      elements.resultDescription,
      "Some criteria could not be verified. Your level remains unchanged."
    );

  } else {

    setText(
      elements.resultBadge,
      "NOT PASSED"
    );

    setText(
      elements.resultTitle,
      "Keep practising"
    );

    setText(
      elements.resultDescription,
      "Every criterion must reach at least 85%."
    );
  }

  setText(
    elements.overallScore,
    result.overall === null
      ? "Pending"
      : `${Math.round(result.overall)}%`
  );

  elements.overallScoreBar.style.width =
    `${result.overall ?? 0}%`;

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

  renderFeedbackList(
    elements.strengthsList,
    result.strengths
  );

  renderFeedbackList(
    elements.improvementsList,
    result.improvements
  );

  setText(
    elements.nextFocus,
    result.nextFocus
  );
}

/* ========================================
   SAVE TO SUPABASE
======================================== */

async function saveResult(result) {

  setText(
    elements.saveStatus,
    "Saving assessment..."
  );

  try {

    const payload = {
      user_id: currentUser.id,
      level_before: currentLevel,
      target_level: targetLevel,
      overall_score: result.overall,

      fluency_score:
        result.criteria.fluency.score,

      grammar_score:
        result.criteria.grammar.score,

      vocabulary_score:
        result.criteria.vocabulary.score,

      coherence_score:
        result.criteria.coherence.score,

      pronunciation_score:
        result.criteria.pronunciation.score,

      task_achievement_score:
        result.criteria.task_achievement.score,

      passed: result.passed,

      verification_status:
        result.pronunciationVerified
          ? "verified"
          : "pending",

      feedback: {
        criteria: result.criteria,
        strengths: result.strengths,
        improvements: result.improvements,
        nextFocus: result.nextFocus
      }
    };

    const saveResponse = await withTimeout(
      client
        .from("level_assessments")
        .insert(payload),
      12000,
      "Saving assessment timed out."
    );

    if (saveResponse.error) {
      throw saveResponse.error;
    }

    setText(
      elements.saveStatus,
      "Assessment saved successfully."
    );

  } catch (error) {

    console.error("Saving error:", error);

    setText(
      elements.saveStatus,
      `Results were not saved: ${error.message}`
    );
  }
}

/* ========================================
   EVENT LISTENERS
======================================== */

function attachEvents() {

  elements.startAssessmentBtn.addEventListener(
    "click",
    () => {
      if (isInitialized) {
        renderTask();
      }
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
        retryAction === "submit" &&
        recordings.length === 5 &&
        recordings.every(Boolean)
      ) {
        submitAssessment();
      } else {
        initializeAssessment();
      }
    }
  );
}

/* ========================================
   START APPLICATION
======================================== */

function startApplication() {

  try {

    collectElements();

    const missingElements = ELEMENT_IDS.filter(
      id => !elements[id]
    );

    if (missingElements.length > 0) {
      throw new Error(
        "Missing HTML elements: " +
        missingElements.join(", ")
      );
    }

    attachEvents();

    window.assessmentBooted = true;

    console.log(
      "FluentTrack Assessment v7 started successfully."
    );

    initializeAssessment();

  } catch (error) {

    window.assessmentBooted = false;

    if (
      typeof window.showAssessmentBootError === "function"
    ) {
      window.showAssessmentBootError(
        error.message
      );
    }

    console.error(error);
  }
}

if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    startApplication,
    { once: true }
  );

} else {

  startApplication();
}
