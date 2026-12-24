
"use strict";

const AI_URL =
  "https://fluenttrack-ai.calievaeliza.workers.dev/diagnostic";

const LEVELS = [
  "A1",
  "A2",
  "B1",
  "B1+",
  "B2",
  "C1",
  "C2"
];

const TASKS = [
  {
    title: "Introduce yourself",
    prompt:
      "Tell us about yourself, your interests and your daily life.",
    time: 45
  },
  {
    title: "Describe an experience",
    prompt:
      "Describe a situation in which you learned something important. What happened and what did you learn?",
    time: 60
  },
  {
    title: "Express your opinion",
    prompt:
      "Do you think technology improves communication between people? Explain your opinion and give an example.",
    time: 90
  },
  {
    title: "Develop an argument",
    prompt:
      "Should schools focus more on practical skills than traditional academic subjects? Discuss both sides and explain your position.",
    time: 120
  },
  {
    title: "Discuss an abstract idea",
    prompt:
      "Can failure be more valuable than success? Consider different perspectives and justify your answer.",
    time: 150
  }
];

const CRITERIA = [
  { key: "fluency", label: "Fluency", weight: 25 },
  { key: "grammar", label: "Grammar in speech", weight: 15 },
  { key: "vocabulary", label: "Vocabulary in speech", weight: 15 },
  { key: "coherence", label: "Coherence", weight: 15 },
  { key: "pronunciation", label: "Pronunciation", weight: 15 },
  { key: "task_achievement", label: "Task achievement", weight: 15 }
];

let client = null;
let currentUser = null;
let taskIndex = 0;
let recordings = [];
let recorder = null;
let stream = null;
let chunks = [];
let timer = null;
let elapsed = 0;
let recording = false;
let submitting = false;
let diagnosticSaved = false;

const $ = id => document.getElementById(id);

const wait = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

function show(id) {
  $(id)?.classList.remove("hidden");
}

function hide(id) {
  $(id)?.classList.add("hidden");
}

function setText(id, value) {
  if ($(id)) {
    $(id).textContent = value;
  }
}

function formatTime(seconds) {
  return (
    String(Math.floor(seconds / 60)).padStart(2, "0") +
    ":" +
    String(seconds % 60).padStart(2, "0")
  );
}

// ============================================
// SUPABASE
// ============================================

async function connectSupabase() {
  for (let i = 0; i < 50; i++) {
    if (window.supabaseClient?.auth) {
      return window.supabaseClient;
    }

    await wait(100);
  }

  throw new Error(
    "Supabase connection unavailable. Reload the page."
  );
}

async function initialize() {
  try {
    client = await connectSupabase();

    const { data, error } =
      await client.auth.getUser();

    if (error) throw error;

    if (!data?.user) {
      window.location.href = "auth.html";
      return;
    }

    currentUser = data.user;

    const { data: existing, error: existingError } =
      await client
        .from("diagnostic_results")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(1);

    if (existingError) {
      console.warn(
        "Previous diagnostic lookup:",
        existingError
      );
    }

    if (existing?.length) {
      console.log(
        "Existing diagnostic:",
        existing[0]
      );
    }

  } catch (error) {
    console.error(error);

    const notice = document.createElement("p");
    notice.style.color = "#dc2626";
    notice.textContent = error.message;

    $("intro")?.appendChild(notice);

    if ($("beginBtn")) {
      $("beginBtn").disabled = true;
    }
  }
}

// ============================================
// INTRO
// ============================================

function prepareIntro() {
  const intro = $("intro");

  if (!intro) return;

  $("diagnosticSpeakingInfo")?.remove();

  const info = document.createElement("div");
  info.id = "diagnosticSpeakingInfo";

  info.style.cssText = `
    margin:20px 0;
    padding:20px;
    border:1px solid #e5e7eb;
    border-radius:14px;
    line-height:1.7;
  `;

  info.innerHTML = `
    <strong>5 speaking tasks</strong>
    <p>Approximately 8–10 minutes</p>
    <p>Speak naturally. You do not need perfect English.</p>
    <p>Your microphone is required.</p>
    <p>Your speaking level will be estimated from A1 to C2,
    including B1+.</p>
  `;

  $("beginBtn")?.before(info);
}

// ============================================
// TASK INTERFACE
// ============================================

function renderTask() {
  const section = $("speakingSection");

  if (!section) {
    throw new Error(
      "speakingSection is missing from diagnostic.html"
    );
  }

  const task = TASKS[taskIndex];

  $("diagnosticTaskContent")?.remove();

  const content = document.createElement("div");
  content.id = "diagnosticTaskContent";

  content.style.cssText = `
    margin-bottom:24px;
    padding:22px;
    border:1px solid #e5e7eb;
    border-radius:16px;
    background:transparent;
  `;

  content.innerHTML = `
    <div style="font-size:13px;opacity:.65">
      SPEAKING TASK ${taskIndex + 1} / ${TASKS.length}
    </div>

    <h2 style="margin:12px 0">
      ${task.title}
    </h2>

    <p style="line-height:1.7">
      ${task.prompt}
    </p>

    <div style="font-size:13px;opacity:.7">
      Maximum speaking time:
      ${formatTime(task.time)}
    </div>

    <div id="diagnosticAudioArea"
         style="margin-top:18px"></div>
  `;

  section.prepend(content);

  setText("recordingTime", "00:00");
  setText("recordingStatus", "Ready to record");
  setText("speakingError", "");

  show("startSpeakingBtn");
  hide("stopSpeakingBtn");
  hide("finishDiagnosticBtn");

  if ($("startSpeakingBtn")) {
    $("startSpeakingBtn").textContent =
      "Start recording";
  }

  if ($("stopSpeakingBtn")) {
    $("stopSpeakingBtn").textContent =
      "Stop recording";
  }

  hide("speakingTranscript");

  const progress = Math.round(
    (taskIndex / TASKS.length) * 100
  );

  if ($("progressFill")) {
    $("progressFill").style.width =
      `${progress}%`;
  }

  setText("progressPercent", `${progress}%`);
}

async function beginDiagnostic() {
  if (!currentUser) {
    alert("Please sign in first.");
    return;
  }

  taskIndex = 0;
  recordings = [];
  diagnosticSaved = false;

  hide("intro");
  hide("testSection");
  hide("loadingSection");
  hide("resultsSection");

  show("speakingSection");

  renderTask();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// ============================================
// AUDIO RECORDING
// ============================================

function getMimeType() {
  const formats = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus"
  ];

  return formats.find(type =>
    MediaRecorder.isTypeSupported(type)
  );
}

async function startRecording() {
  if (recording) return;

  try {
    setText("speakingError", "");

    if (
      !navigator.mediaDevices?.getUserMedia ||
      !window.MediaRecorder
    ) {
      throw new Error(
        "Audio recording is unavailable in this browser."
      );
    }

    stream =
      await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true
        }
      });

    const mimeType = getMimeType();

    recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);

    chunks = [];
    elapsed = 0;
    recording = true;

    recorder.ondataavailable = event => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onstop = handleRecordingStopped;

    recorder.start();

    hide("startSpeakingBtn");
    show("stopSpeakingBtn");

    setText(
      "recordingStatus",
      "Recording... Speak naturally."
    );

    setText("recordingTime", "00:00");

    clearInterval(timer);

    timer = setInterval(() => {
      elapsed++;

      setText(
        "recordingTime",
        formatTime(elapsed)
      );

      if (elapsed >= TASKS[taskIndex].time) {
        stopRecording();
      }
    }, 1000);

  } catch (error) {
    recording = false;
    stopMicrophone();

    setText(
      "speakingError",
      error.message ||
      "Microphone access failed."
    );

    show("startSpeakingBtn");
    hide("stopSpeakingBtn");
  }
}

function stopMicrophone() {
  stream?.getTracks().forEach(track => {
    track.stop();
  });

  stream = null;
}

function stopRecording() {
  if (!recording) return;

  recording = false;

  clearInterval(timer);
  timer = null;

  if (
    recorder &&
    recorder.state !== "inactive"
  ) {
    recorder.stop();
  }

  hide("stopSpeakingBtn");

  setText(
    "recordingStatus",
    "Processing recording..."
  );
}

function handleRecordingStopped() {
  stopMicrophone();

  const mimeType =
    recorder?.mimeType || "audio/webm";

  const blob = new Blob(chunks, {
    type: mimeType
  });

  chunks = [];

  if (elapsed < 5 || blob.size < 1000) {
    setText(
      "speakingError",
      "Please record at least 5 seconds."
    );

    show("startSpeakingBtn");
    hide("stopSpeakingBtn");

    setText(
      "recordingStatus",
      "Recording too short"
    );

    return;
  }

  recordings[taskIndex] = {
    blob,
    duration: elapsed,
    title: TASKS[taskIndex].title,
    prompt: TASKS[taskIndex].prompt
  };

  showAudioPreview(blob);

  show("startSpeakingBtn");

  setText(
    "startSpeakingBtn",
    "Record again"
  );

  setText(
    "recordingStatus",
    "Recording completed"
  );

  show("finishDiagnosticBtn");

  setText(
    "finishDiagnosticBtn",
    taskIndex === TASKS.length - 1
      ? "Analyse my speaking →"
      : "Next speaking task →"
  );
}

function showAudioPreview(blob) {
  const area = $("diagnosticAudioArea");

  if (!area) return;

  area.innerHTML = "";

  const audio = document.createElement("audio");

  audio.controls = true;
  audio.src = URL.createObjectURL(blob);
  audio.style.width = "100%";

  area.appendChild(audio);
}

// ============================================
// TASK NAVIGATION
// ============================================

function nextTask() {
  if (!recordings[taskIndex]) {
    setText(
      "speakingError",
      "Complete this speaking task first."
    );

    return;
  }

  if (taskIndex < TASKS.length - 1) {
    taskIndex++;
    renderTask();

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

    return;
  }

  submitDiagnostic();
}

// ============================================
// AI RESPONSE VALIDATION
// ============================================

function normalizeScore(value) {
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
    return null;
  }

  // Supabase score columns use int4.
  return Math.round(number);
}

function validateResult(result) {
  if (!result || result.error) {
    throw new Error(
      result?.error ||
      "Invalid AI response."
    );
  }

  if (result.audioEvaluated !== true) {
    throw new Error(
      "The AI service did not confirm that audio was evaluated."
    );
  }

  if (!LEVELS.includes(result.estimatedLevel)) {
    throw new Error(
      "The AI returned an invalid speaking level."
    );
  }

  const criteria = {};

  for (const criterion of CRITERIA) {
    const raw =
      result.criteria?.[criterion.key];

    const score = normalizeScore(
      typeof raw === "object"
        ? raw?.score
        : raw
    );

    criteria[criterion.key] = {
      score,
      feedback:
        typeof raw?.feedback === "string"
          ? raw.feedback
          : ""
    };
  }

  // Never accept an invented pronunciation score.
  if (result.pronunciationEvaluated !== true) {
    criteria.pronunciation.score = null;
  }

  // These two fields are NOT NULL in Supabase.
  if (criteria.grammar.score === null) {
    throw new Error(
      "The AI did not return a valid grammar score. Please try the diagnostic again."
    );
  }

  if (criteria.vocabulary.score === null) {
    throw new Error(
      "The AI did not return a valid vocabulary score. Please try the diagnostic again."
    );
  }

  const available = CRITERIA.filter(
    criterion =>
      criteria[criterion.key].score !== null
  );

  if (available.length < 5) {
    throw new Error(
      "The AI returned insufficient speaking scores."
    );
  }

  const totalWeight = available.reduce(
    (sum, criterion) =>
      sum + criterion.weight,
    0
  );

  const overall = available.reduce(
    (sum, criterion) =>
      sum +
      criteria[criterion.key].score *
      criterion.weight,
    0
  ) / totalWeight;

  const verified =
    result.pronunciationEvaluated === true &&
    CRITERIA.every(
      criterion =>
        criteria[criterion.key].score !== null
    );

  return {
    level: result.estimatedLevel,
    overall: Math.round(overall),
    criteria,
    verified,

    transcripts:
      Array.isArray(result.transcripts)
        ? result.transcripts
        : [],

    strengths:
      Array.isArray(result.strengths)
        ? result.strengths
        : [],

    improvements:
      Array.isArray(result.improvements)
        ? result.improvements
        : [],

    recommendations:
      Array.isArray(result.recommendations)
        ? result.recommendations
        : [],

    feedback:
      typeof result.feedback === "string"
        ? result.feedback
        : ""
  };
}

// ============================================
// SEND REAL AUDIO
// ============================================

async function analyseAudio() {
  const formData = new FormData();

  formData.append(
    "tasks",
    JSON.stringify(
      recordings.map((item, index) => ({
        index: index + 1,
        title: item.title,
        prompt: item.prompt,
        duration: item.duration
      }))
    )
  );

  recordings.forEach((item, index) => {
    const extension =
      item.blob.type.includes("mp4")
        ? "mp4"
        : item.blob.type.includes("ogg")
          ? "ogg"
          : "webm";

    formData.append(
      `audio_${index + 1}`,
      item.blob,
      `diagnostic-${index + 1}.${extension}`
    );
  });

  const controller = new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    180000
  );

  try {
    const response = await fetch(AI_URL, {
      method: "POST",
      body: formData,
      signal: controller.signal
    });

    const text = await response.text();

    let result;

    try {
      result = JSON.parse(text);
    } catch {
      throw new Error(
        "The diagnostic AI endpoint returned an invalid response."
      );
    }

    if (!response.ok) {
      throw new Error(
        result.error ||
        `AI service error: ${response.status}`
      );
    }

    return validateResult(result);

  } finally {
    clearTimeout(timeout);
  }
}

// ============================================
// SAVE DIAGNOSTIC
// ============================================

async function saveResult(result) {
  if (!currentUser?.id) {
    throw new Error(
      "User session is missing. Please sign in again."
    );
  }

  const scores = result.criteria;

  // Final validation before sending data to Supabase.
  const requiredScores = [
    ["overall_score", result.overall],
    ["grammar_score", scores.grammar.score],
    ["vocabulary_score", scores.vocabulary.score],
    ["speaking_score", result.overall]
  ];

  for (const [field, value] of requiredScores) {
    if (
      value === null ||
      value === undefined ||
      !Number.isInteger(value)
    ) {
      throw new Error(
        `Cannot save diagnostic: ${field} must be a valid integer.`
      );
    }
  }

  const payload = {
    user_id: currentUser.id,

    overall_score: result.overall,

    grammar_score: scores.grammar.score,
    vocabulary_score: scores.vocabulary.score,

    reading_score: null,
    speaking_score: result.overall,

    estimated_level: result.level,

    transcript:
      result.transcripts.join("\n\n"),

    answers: {
      type: "speaking_only",
      verified: result.verified,

      verification_status: result.verified
        ? "verified"
        : "provisional",

      pronunciation_evaluated:
        scores.pronunciation.score !== null,

      criteria: result.criteria,
      task_count: TASKS.length
    },

    recommendations:
      result.recommendations
  };

  console.log(
    "Diagnostic payload:",
    payload
  );

  const { data, error } = await client
    .from("diagnostic_results")
    .insert(payload)
    .select()
    .single();

  if (error) {
    console.error(
      "SUPABASE INSERT ERROR:",
      error
    );

    throw new Error(
      "Diagnostic save failed: " +
      error.message
    );
  }

  if (!data) {
    throw new Error(
      "Supabase did not confirm diagnostic saving."
    );
  }

  diagnosticSaved = true;

  console.log(
    "Diagnostic saved successfully:",
    data
  );

  return data;
}

// ============================================
// RESULTS INTERFACE
// ============================================

function createResultRow(label, score, feedback) {
  const row = document.createElement("div");

  row.style.cssText = `
    padding:16px 0;
    border-bottom:1px solid #e5e7eb;
  `;

  const header = document.createElement("div");

  header.style.cssText = `
    display:flex;
    justify-content:space-between;
    gap:12px;
    font-weight:600;
  `;

  const name = document.createElement("span");
  name.textContent = label;

  const value = document.createElement("span");

  value.textContent =
    score === null
      ? "Not assessed"
      : `${Math.round(score)}%`;

  header.append(name, value);
  row.appendChild(header);

  if (score !== null) {
    const track = document.createElement("div");

    track.style.cssText = `
      height:7px;
      margin-top:10px;
      border-radius:10px;
      background:#e5e7eb;
      overflow:hidden;
    `;

    const fill = document.createElement("div");

    fill.style.cssText = `
      height:100%;
      border-radius:10px;
      background:#64748b;
      width:${score}%;
    `;

    track.appendChild(fill);
    row.appendChild(track);
  }

  if (feedback) {
    const text = document.createElement("p");

    text.style.cssText = `
      font-size:13px;
      opacity:.75;
      line-height:1.6;
    `;

    text.textContent = feedback;
    row.appendChild(text);
  }

  return row;
}

function createList(title, items) {
  if (!items.length) return null;

  const container = document.createElement("div");

  const heading = document.createElement("h3");
  heading.textContent = title;

  container.appendChild(heading);

  items.forEach(item => {
    const paragraph = document.createElement("p");
    paragraph.textContent = `• ${item}`;
    paragraph.style.lineHeight = "1.6";

    container.appendChild(paragraph);
  });

  return container;
}

function displayResults(result) {
  hide("speakingSection");
  hide("loadingSection");

  const section = $("resultsSection");

  if (!section) {
    throw new Error(
      "resultsSection is missing from diagnostic.html"
    );
  }

  section.innerHTML = "";

  const card = document.createElement("div");

  card.style.cssText = `
    padding:28px;
    border:1px solid #e5e7eb;
    border-radius:18px;
  `;

  const eyebrow = document.createElement("div");

  eyebrow.textContent =
    "YOUR SPEAKING DIAGNOSTIC";

  eyebrow.style.cssText = `
    font-size:12px;
    letter-spacing:1px;
    opacity:.65;
  `;

  const level = document.createElement("h1");

  level.textContent = result.level;

  level.style.cssText = `
    font-size:64px;
    margin:12px 0;
  `;

  const overall = document.createElement("p");

  overall.textContent =
    `Speaking score: ${result.overall}%`;

  overall.style.fontSize = "20px";

  const status = document.createElement("p");

  status.textContent = diagnosticSaved
    ? (
        result.verified
          ? "Diagnostic completed and saved as a verified result."
          : "Preliminary diagnostic saved. Your speaking level is not yet verified because pronunciation was not assessed."
      )
    : "Preliminary result — not saved.";

  status.style.opacity = ".7";

  card.append(
    eyebrow,
    level,
    overall,
    status
  );

  if (result.feedback) {
    const feedback = document.createElement("p");

    feedback.textContent = result.feedback;
    feedback.style.lineHeight = "1.7";

    card.appendChild(feedback);
  }

  const criteriaTitle = document.createElement("h2");

  criteriaTitle.textContent = "Speaking breakdown";
  criteriaTitle.style.marginTop = "28px";

  card.appendChild(criteriaTitle);

  CRITERIA.forEach(criterion => {
    const item =
      result.criteria[criterion.key];

    card.appendChild(
      createResultRow(
        criterion.label,
        item.score,
        item.feedback
      )
    );
  });

  const strengths = createList(
    "Your strengths",
    result.strengths
  );

  const improvements = createList(
    "Areas to improve",
    result.improvements
  );

  const recommendations = createList(
    "Recommended practice",
    result.recommendations
  );

  if (strengths) {
    card.appendChild(strengths);
  }

  if (improvements) {
    card.appendChild(improvements);
  }

  if (recommendations) {
    card.appendChild(recommendations);
  }

  if (diagnosticSaved) {
    const button = document.createElement("a");

    button.href = "learning-path.html";

    button.textContent = result.verified
      ? "Create my learning path →"
      : "Create my learning path (preliminary) →";

    button.style.cssText = `
      display:block;
      margin-top:28px;
      padding:15px;
      border-radius:12px;
      background:#111827;
      color:white;
      text-align:center;
      text-decoration:none;
      font-weight:600;
    `;

    card.appendChild(button);

  } else {
    const notice = document.createElement("p");

    notice.textContent =
      "Your diagnostic could not be saved. Please try again before opening your Learning Path.";

    notice.style.cssText = `
      margin-top:24px;
      font-size:13px;
      opacity:.7;
    `;

    card.appendChild(notice);
  }

  section.appendChild(card);

  show("resultsSection");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// ============================================
// SUBMISSION
// ============================================

async function submitDiagnostic() {
  if (submitting) return;

  if (
    recordings.length !== TASKS.length ||
    recordings.some(item => !item?.blob)
  ) {
    setText(
      "speakingError",
      "Complete all five speaking tasks."
    );

    return;
  }

  submitting = true;

  if ($("finishDiagnosticBtn")) {
    $("finishDiagnosticBtn").disabled = true;
  }

  hide("speakingSection");
  show("loadingSection");

  try {
    diagnosticSaved = false;

    const result = await analyseAudio();

    // Save both verified and provisional results.
    await saveResult(result);

    displayResults(result);

  } catch (error) {
    console.error(
      "DIAGNOSTIC ERROR:",
      error
    );

    hide("loadingSection");
    show("speakingSection");

    setText(
      "speakingError",
      error.name === "AbortError"
        ? "Analysis timed out. Your recordings are still available. Try again."
        : error.message ||
          "Analysis failed. Please try again."
    );

  } finally {
    submitting = false;

    if ($("finishDiagnosticBtn")) {
      $("finishDiagnosticBtn").disabled = false;
    }
  }
}

// ============================================
// INITIALIZATION
// ============================================

function startApp() {
  const required = [
    "intro",
    "beginBtn",
    "speakingSection",
    "startSpeakingBtn",
    "stopSpeakingBtn",
    "finishDiagnosticBtn",
    "loadingSection",
    "resultsSection"
  ];

  const missing = required.filter(
    id => !$(id)
  );

  if (missing.length) {
    console.error(
      "Missing diagnostic HTML elements:",
      missing
    );

    const notice = document.createElement("p");

    notice.style.color = "#dc2626";

    notice.textContent =
      "Diagnostic HTML is missing: " +
      missing.join(", ");

    document.body.prepend(notice);

    return;
  }

  prepareIntro();

  $("beginBtn").addEventListener(
    "click",
    beginDiagnostic
  );

  $("startSpeakingBtn").addEventListener(
    "click",
    startRecording
  );

  $("stopSpeakingBtn").addEventListener(
    "click",
    stopRecording
  );

  $("finishDiagnosticBtn").addEventListener(
    "click",
    nextTask
  );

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
