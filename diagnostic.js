"use strict";

const AI_URL =
  "https://fluenttrack-ai.calievaeliza.workers.dev/diagnostic";

const LEVELS = [
  "A1", "A2", "B1", "B1+", "B2", "C1", "C2"
];

// ============================================
// QUESTION BANK — 100 QUESTIONS
// ============================================

const QUESTION_BANK = [
  {
    title: "Personal introduction",
    time: 45,
    questions: [
      "Tell us about yourself, your interests and your daily life.",
      "Describe a typical weekday in your life.",
      "What do you enjoy doing in your free time?",
      "Tell us about a hobby that is important to you.",
      "Describe the place where you live.",
      "What kind of activities make you feel productive?",
      "Tell us about your favourite school subject and why you enjoy it.",
      "Describe a skill you would like to develop.",
      "What does your ideal weekend look like?",
      "Tell us about something you are currently learning.",
      "Describe the type of people you enjoy spending time with.",
      "What usually motivates you to work hard?",
      "Tell us about your favourite way to spend an evening.",
      "Describe something that makes your daily life easier.",
      "What are your plans for the near future?",
      "Tell us about a place you enjoy visiting.",
      "Describe an activity you would like to try.",
      "What is important to you in your everyday routine?",
      "Tell us about something you are proud of.",
      "Describe how you usually prepare for an important day."
    ]
  },

  {
    title: "Personal experience",
    time: 60,
    questions: [
      "Describe a situation in which you learned something important. What happened and what did you learn?",
      "Tell us about a time when you faced a challenge.",
      "Describe an experience that changed your perspective.",
      "Tell us about a time when you helped another person.",
      "Describe a situation in which you had to make a difficult decision.",
      "Tell us about a time when you tried something new.",
      "Describe an experience that made you feel proud.",
      "Tell us about a mistake that taught you a lesson.",
      "Describe a memorable conversation you had.",
      "Tell us about a time when you worked with other people.",
      "Describe an experience that improved your confidence.",
      "Tell us about a time when you had to solve a problem.",
      "Describe an unexpected situation and how you reacted.",
      "Tell us about a time when you achieved a goal.",
      "Describe an experience that made you more independent.",
      "Tell us about a time when you received useful advice.",
      "Describe a situation in which you had to adapt to change.",
      "Tell us about a memorable learning experience.",
      "Describe a time when something was more difficult than you expected.",
      "Tell us about an experience that influenced your future plans."
    ]
  },

  {
    title: "Express an opinion",
    time: 90,
    questions: [
      "Do you think technology improves communication between people? Explain your opinion and give an example.",
      "Do you think learning from mistakes is more effective than learning from success?",
      "Should students spend less time on social media?",
      "Do you think travelling is an important part of education?",
      "Is it better to have a detailed plan or be spontaneous?",
      "Do you think teamwork produces better results than working alone?",
      "Should young people learn practical financial skills at school?",
      "Do you think online learning can be as effective as classroom learning?",
      "Is it important to have hobbies outside school or work?",
      "Do you think competition helps people improve?",
      "Should people spend more time outdoors?",
      "Do you think creativity is more important than knowledge?",
      "Is it better to focus on one skill or develop several different skills?",
      "Do you think smartphones make everyday life easier?",
      "Should students have more freedom to choose what they study?",
      "Do you think reading books is still important today?",
      "Is it better to learn through experience than through instruction?",
      "Do you think people should always follow their passions?",
      "Should schools encourage more independent learning?",
      "Do you think patience is an important skill in modern life?"
    ]
  },

  {
    title: "Develop an argument",
    time: 120,
    questions: [
      "Should schools focus more on practical skills than traditional academic subjects? Discuss both sides and explain your position.",
      "Should students be allowed to use artificial intelligence for school assignments?",
      "Is individual success more important than contributing to a community?",
      "Should education systems reduce the number of examinations?",
      "Is it better to specialise early or explore different subjects?",
      "Should schools teach communication skills as a separate subject?",
      "Does technology create more opportunities than problems?",
      "Should students have a longer school day but less homework?",
      "Is it better to study independently or with a teacher?",
      "Should academic grades be replaced with detailed feedback?",
      "Does competition encourage achievement or create unnecessary pressure?",
      "Should young people focus on practical experience rather than qualifications?",
      "Is personal freedom more important than social responsibility?",
      "Should schools give equal importance to academic and creative subjects?",
      "Is it better to make decisions based on logic or emotions?",
      "Should people prioritise job satisfaction over financial success?",
      "Does social media bring people together or make relationships weaker?",
      "Should students be required to participate in community projects?",
      "Is it more beneficial to live in a large city or a small community?",
      "Should schools prepare students primarily for careers or for life in general?"
    ]
  },

  {
    title: "Discuss an abstract idea",
    time: 150,
    questions: [
      "Can failure be more valuable than success? Consider different perspectives and justify your answer.",
      "What does it mean to live a meaningful life?",
      "Is freedom possible without responsibility?",
      "Can uncertainty be beneficial for personal development?",
      "What is the difference between knowledge and wisdom?",
      "Is progress always a positive thing?",
      "Can a person's identity change completely over time?",
      "What makes an achievement truly valuable?",
      "Is happiness a goal or a result of other choices?",
      "Can limitations encourage creativity?",
      "What does it mean to be independent?",
      "Is confidence something people develop or something they are born with?",
      "Can a society value equality without limiting individual freedom?",
      "What is more important: intention or outcome?",
      "Can discomfort be necessary for growth?",
      "What makes a decision morally right?",
      "Is time more valuable than money?",
      "Can people truly understand experiences they have never had?",
      "What does it mean to be successful in modern society?",
      "Can changing your opinion be a sign of strength rather than weakness?"
    ]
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

// ============================================
// APPLICATION STATE
// ============================================

let client = null;
let currentUser = null;
let TASKS = [];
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
// RANDOM QUESTION ENGINE
// ============================================

const STORAGE_PREFIX = "fluenttrack_diagnostic_v2";

function storageKey(name) {
  return `${STORAGE_PREFIX}_${currentUser?.id}_${name}`;
}

function readStorage(name, fallback) {
  try {
    const value = localStorage.getItem(
      storageKey(name)
    );

    return value ? JSON.parse(value) : fallback;

  } catch {
    return fallback;
  }
}

function writeStorage(name, value) {
  try {
    localStorage.setItem(
      storageKey(name),
      JSON.stringify(value)
    );
  } catch {
    console.warn(
      "Local storage unavailable."
    );
  }
}

function removeStorage(name) {
  try {
    localStorage.removeItem(
      storageKey(name)
    );
  } catch {
    // Storage is optional.
  }
}

function randomInteger(max) {
  if (
    window.crypto?.getRandomValues
  ) {
    const values = new Uint32Array(1);

    window.crypto.getRandomValues(values);

    return values[0] % max;
  }

  return Math.floor(
    Math.random() * max
  );
}

function shuffle(items) {
  const result = [...items];

  for (
    let i = result.length - 1;
    i > 0;
    i--
  ) {
    const j = randomInteger(i + 1);

    [result[i], result[j]] =
      [result[j], result[i]];
  }

  return result;
}

function validateQuestionBank() {
  if (QUESTION_BANK.length !== 5) {
    throw new Error(
      "Question bank must contain five categories."
    );
  }

  QUESTION_BANK.forEach(category => {
    if (
      !Array.isArray(category.questions) ||
      category.questions.length < 20
    ) {
      throw new Error(
        `Insufficient questions: ${category.title}`
      );
    }

    if (
      new Set(category.questions).size !==
      category.questions.length
    ) {
      throw new Error(
        `Duplicate questions: ${category.title}`
      );
    }
  });
}

function createQuestionSet() {
  const history = readStorage(
    "history",
    {}
  );

  const selected = QUESTION_BANK.map(
    (category, categoryIndex) => {

      const allIndices =
        category.questions.map(
          (_, index) => index
        );

      let used = Array.isArray(
        history[categoryIndex]
      )
        ? history[categoryIndex]
        : [];

      let available = allIndices.filter(
        index => !used.includes(index)
      );

      // Restart only after the category
      // has exhausted its unused questions.
      if (!available.length) {
        const lastIndex =
          used[used.length - 1];

        used = [];

        available = allIndices.filter(
          index => index !== lastIndex
        );
      }

      const selectedIndex =
        shuffle(available)[0];

      used.push(selectedIndex);

      history[categoryIndex] = used;

      return {
        categoryIndex,
        questionIndex: selectedIndex,
        title: category.title,
        prompt:
          category.questions[selectedIndex],
        time: category.time
      };
    }
  );

  writeStorage("history", history);

  writeStorage("active_questions", {
    version: 2,
    tasks: selected
  });

  return selected;
}

function validQuestionSet(tasks) {
  return (
    Array.isArray(tasks) &&
    tasks.length === QUESTION_BANK.length &&
    tasks.every((task, index) => {
      const category = QUESTION_BANK[index];

      return (
        task.categoryIndex === index &&
        Number.isInteger(task.questionIndex) &&
        task.questionIndex >= 0 &&
        task.questionIndex <
          category.questions.length &&
        task.prompt ===
          category.questions[task.questionIndex]
      );
    })
  );
}

function getQuestionSet() {
  const active = readStorage(
    "active_questions",
    null
  );

  if (
    active?.version === 2 &&
    validQuestionSet(active.tasks)
  ) {
    return active.tasks;
  }

  return createQuestionSet();
}

function clearActiveQuestionSet() {
  removeStorage("active_questions");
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
    validateQuestionBank();

    client = await connectSupabase();

    const { data, error } =
      await client.auth.getUser();

    if (error) throw error;

    if (!data?.user) {
      window.location.href = "auth.html";
      return;
    }

    currentUser = data.user;

    $("beginBtn").disabled = false;

  } catch (error) {
    console.error(error);

    const notice =
      document.createElement("p");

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
  $("diagnosticSpeakingInfo")?.remove();

  const info =
    document.createElement("div");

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
    <p>Your estimated level: A1–C2, including B1+.</p>
    <p>
      Each diagnostic uses a different selection
      of questions from five speaking categories.
    </p>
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
      "speakingSection is missing."
    );
  }

  const task = TASKS[taskIndex];

  $("diagnosticTaskContent")?.remove();

  const content =
    document.createElement("div");

  content.id = "diagnosticTaskContent";

  content.style.cssText = `
    margin-bottom:24px;
    padding:22px;
    border:1px solid #e5e7eb;
    border-radius:16px;
  `;

  const counter =
    document.createElement("div");

  counter.style.cssText = `
    font-size:13px;
    opacity:.65;
  `;

  counter.textContent =
    `SPEAKING TASK ${taskIndex + 1} / ${TASKS.length}`;

  const heading =
    document.createElement("h2");

  heading.textContent = task.title;

  const prompt =
    document.createElement("p");

  prompt.style.lineHeight = "1.7";
  prompt.textContent = task.prompt;

  const time =
    document.createElement("div");

  time.style.cssText = `
    font-size:13px;
    opacity:.7;
  `;

  time.textContent =
    `Maximum speaking time: ${formatTime(task.time)}`;

  const audioArea =
    document.createElement("div");

  audioArea.id = "diagnosticAudioArea";
  audioArea.style.marginTop = "18px";

  content.append(
    counter,
    heading,
    prompt,
    time,
    audioArea
  );

  section.prepend(content);

  setText("recordingTime", "00:00");
  setText(
    "recordingStatus",
    "Ready to record"
  );

  setText("speakingError", "");

  show("startSpeakingBtn");
  hide("stopSpeakingBtn");
  hide("finishDiagnosticBtn");
  hide("speakingTranscript");

  $("startSpeakingBtn").disabled = false;

  setText(
    "startSpeakingBtn",
    "Start recording"
  );

  setText(
    "stopSpeakingBtn",
    "Stop recording"
  );

  const progress = Math.round(
    taskIndex / TASKS.length * 100
  );

  if ($("progressFill")) {
    $("progressFill").style.width =
      `${progress}%`;
  }

  setText(
    "progressPercent",
    `${progress}%`
  );
}

async function beginDiagnostic() {
  if (!currentUser) {
    alert("Please sign in first.");
    return;
  }

  try {
    TASKS = getQuestionSet();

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

  } catch (error) {
    console.error(error);
    alert(error.message);
  }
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
  if (recording || submitting) return;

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

    $("startSpeakingBtn").disabled = true;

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

    recorder.onstop =
      handleRecordingStopped;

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

      if (
        elapsed >= TASKS[taskIndex].time
      ) {
        stopRecording();
      }
    }, 1000);

  } catch (error) {
    recording = false;
    stopMicrophone();

    $("startSpeakingBtn").disabled = false;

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

  $("startSpeakingBtn").disabled = false;

  if (
    elapsed < 5 ||
    blob.size < 1000
  ) {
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

  const task = TASKS[taskIndex];

  recordings[taskIndex] = {
    blob,
    duration: elapsed,
    title: task.title,
    prompt: task.prompt,
    categoryIndex: task.categoryIndex,
    questionIndex: task.questionIndex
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

  const previous =
    area.querySelector("audio");

  if (previous?.src) {
    URL.revokeObjectURL(previous.src);
  }

  area.innerHTML = "";

  const audio =
    document.createElement("audio");

  audio.controls = true;
  audio.src = URL.createObjectURL(blob);
  audio.style.width = "100%";

  area.appendChild(audio);
}

// ============================================
// NAVIGATION
// ============================================

function nextTask() {
  if (recording || submitting) return;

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
// AI VALIDATION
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

  if (
    !LEVELS.includes(
      result.estimatedLevel
    )
  ) {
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

  if (
    result.pronunciationEvaluated !== true
  ) {
    criteria.pronunciation.score = null;
  }

  if (criteria.grammar.score === null) {
    throw new Error(
      "The AI did not return a valid grammar score."
    );
  }

  if (criteria.vocabulary.score === null) {
    throw new Error(
      "The AI did not return a valid vocabulary score."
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
// SEND AUDIO AND ACTUAL QUESTIONS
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

  const controller =
    new AbortController();

  const timeout = setTimeout(
    () => controller.abort(),
    180000
  );

  try {
    const response = await fetch(
      AI_URL,
      {
        method: "POST",
        body: formData,
        signal: controller.signal
      }
    );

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
// SAVE TO SUPABASE
// ============================================

async function saveResult(result) {
  if (!currentUser?.id) {
    throw new Error(
      "User session is missing."
    );
  }

  const scores = result.criteria;

  const requiredScores = [
    result.overall,
    scores.grammar.score,
    scores.vocabulary.score
  ];

  if (
    requiredScores.some(
      value => !Number.isInteger(value)
    )
  ) {
    throw new Error(
      "Cannot save invalid scores."
    );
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

      task_count: TASKS.length,

      question_bank_version: 2,

      // Save the actual questions for
      // future progress comparisons.
      tasks: TASKS.map(task => ({
        title: task.title,
        prompt: task.prompt,
        time: task.time,
        category_index: task.categoryIndex,
        question_index: task.questionIndex
      }))
    },

    recommendations:
      result.recommendations
  };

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

  // A new question set will be generated
  // only after a successful diagnostic save.
  clearActiveQuestionSet();

  console.log(
    "Diagnostic saved successfully:",
    data
  );

  return data;
}

// ============================================
// RESULTS INTERFACE
// ============================================

function createResultRow(
  label,
  score,
  feedback
) {
  const row =
    document.createElement("div");

  row.style.cssText = `
    padding:16px 0;
    border-bottom:1px solid #e5e7eb;
  `;

  const header =
    document.createElement("div");

  header.style.cssText = `
    display:flex;
    justify-content:space-between;
    gap:12px;
    font-weight:600;
  `;

  const name =
    document.createElement("span");

  name.textContent = label;

  const value =
    document.createElement("span");

  value.textContent =
    score === null
      ? "Not assessed"
      : `${Math.round(score)}%`;

  header.append(name, value);
  row.appendChild(header);

  if (score !== null) {
    const track =
      document.createElement("div");

    track.style.cssText = `
      height:7px;
      margin-top:10px;
      border-radius:10px;
      background:#e5e7eb;
      overflow:hidden;
    `;

    const fill =
      document.createElement("div");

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
    const text =
      document.createElement("p");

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

  const container =
    document.createElement("div");

  const heading =
    document.createElement("h3");

  heading.textContent = title;

  container.appendChild(heading);

  items.forEach(item => {
    const paragraph =
      document.createElement("p");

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
      "resultsSection is missing."
    );
  }

  section.innerHTML = "";

  const card =
    document.createElement("div");

  card.style.cssText = `
    padding:28px;
    border:1px solid #e5e7eb;
    border-radius:18px;
  `;

  const eyebrow =
    document.createElement("div");

  eyebrow.textContent =
    "YOUR SPEAKING DIAGNOSTIC";

  eyebrow.style.cssText = `
    font-size:12px;
    letter-spacing:1px;
    opacity:.65;
  `;

  const level =
    document.createElement("h1");

  level.textContent = result.level;

  level.style.cssText = `
    font-size:64px;
    margin:12px 0;
  `;

  const overall =
    document.createElement("p");

  overall.textContent =
    `Speaking score: ${result.overall}%`;

  overall.style.fontSize = "20px";

  const status =
    document.createElement("p");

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
    const feedback =
      document.createElement("p");

    feedback.textContent =
      result.feedback;

    feedback.style.lineHeight = "1.7";

    card.appendChild(feedback);
  }

  const criteriaTitle =
    document.createElement("h2");

  criteriaTitle.textContent =
    "Speaking breakdown";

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
    const button =
      document.createElement("a");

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

  $("finishDiagnosticBtn").disabled = true;

  hide("speakingSection");
  show("loadingSection");

  try {
    diagnosticSaved = false;

    const result = await analyseAudio();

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

    $("finishDiagnosticBtn").disabled = false;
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
    const notice =
      document.createElement("p");

    notice.style.color = "#dc2626";

    notice.textContent =
      "Diagnostic HTML is missing: " +
      missing.join(", ");

    document.body.prepend(notice);

    return;
  }

  $("beginBtn").disabled = true;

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
