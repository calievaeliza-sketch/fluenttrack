"use strict";

/* =========================================
   FLUENTTRACK DAILY PRACTICE
   QUICK RESPONSE — V2
   ========================================= */

const WORKER_URL =
  "https://fluenttrack-ai.calievaeliza.workers.dev";

const TRANSCRIBE_URL =
  `${WORKER_URL}/transcribe`;

const PRONUNCIATION_URL =
  `${WORKER_URL}/pronunciation`;

const ANALYSIS_URL =
  `${WORKER_URL}/`;

const PREPARATION_TIME = 5;
const RECORDING_TIME = 30;
const TARGET_SAMPLE_RATE = 16000;
const TOTAL_EXERCISES = 5;

const LEVELS = [
  "A1", "A2", "B1", "B1+",
  "B2", "C1", "C2"
];

const $ = id => document.getElementById(id);

let client = null;
let currentUser = null;
let currentLevel = null;
let currentQuestion = "";
let completedExercises = 0;

let currentStream = null;
let mediaRecorder = null;
let audioChunks = [];
let recordedAudio = null;
let wavAudio = null;

let isPreparing = false;
let isRecording = false;
let isTranscribing = false;
let isAnalyzing = false;

let preparationTimer = null;
let recordingTimer = null;

let recordingStartedAt = 0;
let firstSpeechAt = null;
let responseDelay = null;

let detectionContext = null;
let detectionSource = null;
let detectionAnalyser = null;
let detectionFrame = null;

let operationId = 0;
let latestFeedback = null;
let latestPronunciation = null;

/* =========================================
   QUESTIONS BY LEVEL
   ========================================= */

const QUICK_QUESTIONS = {

  A1: [
    "What is your favourite food?",
    "What do you usually do after school?",
    "Who is your best friend?",
    "What is your favourite day of the week?",
    "What do you like doing at home?",
    "What is your favourite school subject?",
    "Do you prefer summer or winter?",
    "What makes you happy?"
  ],

  A2: [
    "Would you rather live in a city or a village?",
    "What would you do on a perfect weekend?",
    "Do you prefer studying alone or with friends?",
    "What new skill would you like to learn?",
    "Describe a place you enjoy visiting.",
    "Do you prefer reading books or watching films?",
    "What makes a good friend?",
    "Would you rather travel by train or plane?"
  ],

  B1: [
    "Would you prefer to travel alone or with friends?",
    "Do you think students should have less homework?",
    "Is it better to live alone or with family?",
    "Would you prefer to work from home or in an office?",
    "What is more important: talent or hard work?",
    "Do you think teenagers spend too much time online?",
    "Would you rather save money or spend it on experiences?",
    "Should students learn practical skills at school?"
  ],

  "B1+": [
    "Can failure teach us more than success?",
    "Should people always follow their passions?",
    "Is social media more helpful or harmful?",
    "Does technology make people less independent?",
    "Should everyone learn a foreign language?",
    "Is it important to leave your comfort zone?",
    "Should students choose subjects based on their interests?",
    "Can money make life easier without making people happier?"
  ],

  B2: [
    "Is discipline more important than motivation?",
    "Should success be measured by personal growth?",
    "Does competition bring out the best in people?",
    "Should people prioritise stability over freedom?",
    "Can artificial intelligence improve education?",
    "Is independence always a positive thing?",
    "Should people sacrifice free time to achieve their goals?",
    "Does modern life give people too many choices?"
  ],

  C1: [
    "Can ambition become harmful?",
    "Should society redefine the meaning of success?",
    "Does technological progress necessarily improve our lives?",
    "Can uncertainty be an advantage?",
    "Is personal freedom compatible with responsibility?",
    "Should education prioritise creativity over standardisation?",
    "Can comfort prevent personal development?",
    "Are people responsible for the consequences of innovation?"
  ],

  C2: [
    "Is progress possible without discomfort?",
    "Can objective success exist independently of social expectations?",
    "Does freedom require limitations?",
    "Should efficiency be valued above human experience?",
    "Can rational decisions be entirely free of emotion?",
    "Is adaptability more valuable than expertise?",
    "Does modern society discourage independent thought?",
    "Can individual responsibility compensate for systemic inequality?"
  ]
};

/* =========================================
   BASIC HELPERS
   ========================================= */

function setText(id, value) {
  const element = $(id);

  if (element) {
    element.textContent = String(value);
  }
}

function show(id) {
  const element = $(id);

  if (element) {
    element.hidden = false;
  }
}

function hide(id) {
  const element = $(id);

  if (element) {
    element.hidden = true;
  }
}

function disable(id, value = true) {
  const element = $(id);

  if (element) {
    element.disabled = value;
  }
}

function setStatus(message) {
  setText("practiceStatus", message);
}

function setMessage(message, type = "normal") {
  const element = $("quickMessage");

  if (!element) return;

  element.textContent = message;
  element.dataset.type = type;
}

function wait(ms) {
  return new Promise(resolve =>
    setTimeout(resolve, ms)
  );
}

function formatTimer(seconds) {
  const safeSeconds = Math.max(
    0,
    Math.ceil(seconds)
  );

  const minutes = Math.floor(
    safeSeconds / 60
  );

  const remaining = safeSeconds % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(remaining).padStart(2, "0")
  );
}

function formatTenScore(value) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return (
    Math.max(
      0,
      Math.min(10, Number(value))
    ).toFixed(1) + "/10"
  );
}

function formatPercent(value) {
  if (
    value === null ||
    value === undefined ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  const number = Number(value);

  const percentage =
    number <= 1
      ? number * 100
      : number;

  return Math.round(
    Math.max(0, Math.min(100, percentage))
  ) + "%";
}

function normalizeLevel(value) {
  const level = String(value || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");

  return LEVELS.includes(level)
    ? level
    : null;
}

function getTodayKey() {
  const now = new Date();

  return [
    now.getFullYear(),
    String(now.getMonth() + 1)
      .padStart(2, "0"),
    String(now.getDate())
      .padStart(2, "0")
  ].join("-");
}

function hashString(value) {
  let hash = 2166136261;

  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);

    hash = Math.imul(
      hash,
      16777619
    );
  }

  return hash >>> 0;
}

function escapeHTML(value) {
  const element =
    document.createElement("div");

  element.textContent = String(value);

  return element.innerHTML;
}

/* =========================================
   SUPABASE CONNECTION
   ========================================= */

async function connectSupabase() {
  for (let i = 0; i < 50; i++) {
    if (
      window.supabaseClient &&
      window.supabaseClient.auth
    ) {
      client = window.supabaseClient;
      return client;
    }

    await wait(100);
  }

  throw new Error(
    "Supabase connection is unavailable."
  );
}

async function loadLearningLevel() {
  const { data, error } =
    await client
      .from("user_goals")
      .select(
        "current_level,target_level,learning_path_active"
      )
      .eq("user_id", currentUser.id)
      .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error(
      "Complete your diagnostic and learning path first."
    );
  }

  const level =
    normalizeLevel(data.current_level);

  if (!level) {
    throw new Error(
      "Your current English level is unavailable."
    );
  }

  return level;
}

/* =========================================
   DAILY QUESTION
   ========================================= */

function chooseDailyQuestion() {
  const questions =
    QUICK_QUESTIONS[currentLevel];

  const seed = [
    currentUser.id,
    currentLevel,
    getTodayKey()
  ].join("|");

  const index =
    hashString(seed) % questions.length;

  currentQuestion = questions[index];

  setText(
    "questionText",
    currentQuestion
  );
}

function updateProgress() {
  const count = Math.min(
    TOTAL_EXERCISES,
    completedExercises
  );

  const percentage = Math.round(
    count / TOTAL_EXERCISES * 100
  );

  setText(
    "completedCount",
    `${count}/${TOTAL_EXERCISES}`
  );

  setText(
    "progressPercent",
    `${percentage}%`
  );

  const fill = $("progressFill");

  if (fill) {
    fill.style.width = `${percentage}%`;
  }
}

/* =========================================
   AUDIO UTILITIES
   ========================================= */

function chooseRecordingMimeType() {
  const supported = [
    "audio/webm;codecs=opus",
    "audio/ogg;codecs=opus",
    "audio/webm",
    "audio/mp4"
  ];

  return supported.find(type =>
    MediaRecorder.isTypeSupported(type)
  ) || "";
}

function stopTracks() {
  if (!currentStream) return;

  currentStream
    .getTracks()
    .forEach(track => track.stop());

  currentStream = null;
}

function clearTimers() {
  clearInterval(preparationTimer);
  clearInterval(recordingTimer);

  preparationTimer = null;
  recordingTimer = null;
}

/* =========================================
   WAV CONVERSION
   16 kHz / MONO / PCM 16-BIT
   ========================================= */

async function convertToWav(audioBlob) {
  const AudioContextClass =
    window.AudioContext ||
    window.webkitAudioContext;

  if (!AudioContextClass) {
    throw new Error(
      "Audio conversion is not supported."
    );
  }

  const context = new AudioContextClass();

  try {
    const arrayBuffer =
      await audioBlob.arrayBuffer();

    const decoded =
      await context.decodeAudioData(
        arrayBuffer
      );

    const targetLength = Math.max(
      1,
      Math.ceil(
        decoded.duration *
        TARGET_SAMPLE_RATE
      )
    );

    const offline =
      new OfflineAudioContext(
        1,
        targetLength,
        TARGET_SAMPLE_RATE
      );

    const source =
      offline.createBufferSource();

    source.buffer = decoded;

    source.connect(
      offline.destination
    );

    source.start(0);

    const rendered =
      await offline.startRendering();

    const samples =
      rendered.getChannelData(0);

    const dataSize =
      samples.length * 2;

    const buffer =
      new ArrayBuffer(44 + dataSize);

    const view =
      new DataView(buffer);

    function writeString(offset, text) {
      for (let i = 0; i < text.length; i++) {
        view.setUint8(
          offset + i,
          text.charCodeAt(i)
        );
      }
    }

    writeString(0, "RIFF");

    view.setUint32(
      4,
      36 + dataSize,
      true
    );

    writeString(8, "WAVE");
    writeString(12, "fmt ");

    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);

    view.setUint32(
      24,
      TARGET_SAMPLE_RATE,
      true
    );

    view.setUint32(
      28,
      TARGET_SAMPLE_RATE * 2,
      true
    );

    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);

    writeString(36, "data");

    view.setUint32(
      40,
      dataSize,
      true
    );

    for (
      let i = 0, offset = 44;
      i < samples.length;
      i++, offset += 2
    ) {
      const sample = Math.max(
        -1,
        Math.min(1, samples[i])
      );

      view.setInt16(
        offset,
        sample < 0
          ? sample * 32768
          : sample * 32767,
        true
      );
    }

    const wav = new Blob(
      [buffer],
      { type: "audio/wav" }
    );

    console.log(
      "FluentTrack optimized audio:",
      {
        originalSampleRate:
          decoded.sampleRate,

        sampleRate:
          TARGET_SAMPLE_RATE,

        channels: 1,

        duration:
          rendered.duration,

        originalSize:
          audioBlob.size,

        wavSize:
          wav.size
      }
    );

    return wav;

  } finally {
    await context
      .close()
      .catch(() => {});
  }
}

/* =========================================
   APPROXIMATE RESPONSE DELAY
   ========================================= */

async function startVoiceDetection(stream) {
  stopVoiceDetection();

  const AudioContextClass =
    window.AudioContext ||
    window.webkitAudioContext;

  if (!AudioContextClass) return;

  try {
    detectionContext =
      new AudioContextClass();

    detectionSource =
      detectionContext
        .createMediaStreamSource(stream);

    detectionAnalyser =
      detectionContext.createAnalyser();

    detectionAnalyser.fftSize = 2048;

    detectionSource.connect(
      detectionAnalyser
    );

    if (
      detectionContext.state ===
      "suspended"
    ) {
      await detectionContext.resume();
    }

    const values =
      new Float32Array(
        detectionAnalyser.fftSize
      );

    let consecutiveFrames = 0;

    function detect() {
      if (
        !isRecording ||
        !detectionAnalyser
      ) {
        return;
      }

      detectionAnalyser
        .getFloatTimeDomainData(values);

      let sum = 0;

      for (const value of values) {
        sum += value * value;
      }

      const rms = Math.sqrt(
        sum / values.length
      );

      if (rms > 0.025) {
        consecutiveFrames++;
      } else {
        consecutiveFrames = 0;
      }

      if (
        consecutiveFrames >= 3 &&
        firstSpeechAt === null
      ) {
        firstSpeechAt =
          performance.now();

        responseDelay = Math.max(
          0,
          (
            firstSpeechAt -
            recordingStartedAt
          ) / 1000
        );
      }

      detectionFrame =
        requestAnimationFrame(detect);
    }

    detectionFrame =
      requestAnimationFrame(detect);

  } catch (error) {
    console.warn(
      "Voice detection unavailable:",
      error
    );

    stopVoiceDetection();
  }
}

function stopVoiceDetection() {
  if (detectionFrame !== null) {
    cancelAnimationFrame(
      detectionFrame
    );
  }

  detectionFrame = null;

  try {
    detectionSource?.disconnect();
    detectionAnalyser?.disconnect();
  } catch {}

  if (detectionContext) {
    detectionContext
      .close()
      .catch(() => {});
  }

  detectionContext = null;
  detectionSource = null;
  detectionAnalyser = null;
}

/* =========================================
   WORKER REQUESTS
   ========================================= */

async function readWorkerResponse(response) {
  const raw = await response.text();

  let data;

  try {
    data = JSON.parse(raw);
  } catch {
    const error = new Error(
      "Server returned an invalid response."
    );

    error.status = response.status;
    error.responseText =
      raw.slice(0, 1500);

    throw error;
  }

  if (!response.ok || data.success === false) {
    const error = new Error(
      data.error ||
      `Request failed (${response.status}).`
    );

    error.status = response.status;
    error.details = data;

    throw error;
  }

  return data;
}

function isRetryable(error) {
  return (
    error instanceof TypeError ||
    [429, 502, 503, 504]
      .includes(error.status)
  );
}

async function postAudio(
  endpoint,
  audio,
  referenceText = "",
  attempts = 3
) {
  let lastError = null;

  for (
    let attempt = 1;
    attempt <= attempts;
    attempt++
  ) {
    try {
      const form = new FormData();

      form.append(
        "audio",
        audio,
        "recording.wav"
      );

      if (referenceText) {
        form.append(
          "text",
          referenceText
        );
      }

      const response = await fetch(
        endpoint,
        {
          method: "POST",
          body: form
        }
      );

      return await readWorkerResponse(
        response
      );

    } catch (error) {
      lastError = error;

      console.warn(
        "FluentTrack audio request:",
        {
          endpoint,
          attempt,
          status: error.status,
          message: error.message,
          details: error.details || null
        }
      );

      if (
        attempt >= attempts ||
        !isRetryable(error)
      ) {
        throw error;
      }

      setMessage(
        `Audio service is retrying (${attempt + 1}/${attempts})...`
      );

      await wait(
        attempt * 3000
      );
    }
  }

  throw lastError;
}

async function transcribeRecording(audio) {
  const data = await postAudio(
    TRANSCRIBE_URL,
    audio,
    "",
    2
  );

  const transcript =
    data.transcript ??
    data.text ??
    data.result?.text;

  if (
    typeof transcript !== "string" ||
    !transcript.trim()
  ) {
    throw new Error(
      "No speech was recognised."
    );
  }

  return transcript.trim();
}

async function requestSpeakingAnalysis(
  transcript
) {
  const response = await fetch(
    ANALYSIS_URL,
    {
      method: "POST",

      headers: {
        "Content-Type":
          "application/json"
      },

      body: JSON.stringify({
        transcript,
        topic: currentQuestion,
        duration_seconds: RECORDING_TIME
      })
    }
  );

  const data =
    await readWorkerResponse(response);

  return (
    data.feedback ??
    data.analysis ??
    data.result
  );
}

async function requestPronunciation(
  audio,
  transcript
) {
  const data = await postAudio(
    PRONUNCIATION_URL,
    audio,
    transcript,
    3
  );

  const pronunciation =
    data.pronunciation ??
    data.result?.pronunciation;

  if (
    !pronunciation ||
    typeof pronunciation !== "object"
  ) {
    throw new Error(
      "Pronunciation scores were not returned."
    );
  }

  return pronunciation;
}

/* =========================================
   QUICK RESPONSE INTERFACE
   ========================================= */

function openQuickExercise() {
  if (!currentLevel) return;

  if (completedExercises >= 1) {
    setStatus(
      "Quick Response is already completed for this session."
    );

    return;
  }

  show("quickWorkspace");

  setText(
    "questionText",
    currentQuestion
  );

  setText(
    "exerciseTimer",
    formatTimer(RECORDING_TIME)
  );

  setText(
    "timerLabel",
    "SPEAKING TIME"
  );

  $("quickWorkspace")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function closeQuickExercise() {
  if (
    isPreparing ||
    isRecording ||
    isTranscribing ||
    isAnalyzing
  ) {
    setMessage(
      "Please finish the current operation first."
    );

    return;
  }

  hide("quickWorkspace");
}

/* =========================================
   PREPARATION
   ========================================= */

async function startQuickExercise() {
  if (
    isPreparing ||
    isRecording ||
    isTranscribing ||
    isAnalyzing
  ) {
    return;
  }

  const thisOperation = ++operationId;

  recordedAudio = null;
  wavAudio = null;

  audioChunks = [];

  latestFeedback = null;
  latestPronunciation = null;

  firstSpeechAt = null;
  responseDelay = null;

  hide("transcriptSection");
  hide("quickFeedback");
  hide("recordingIndicator");
  hide("stopQuickBtn");

  disable("startQuickBtn", true);

  setMessage(
    "Allow microphone access to begin."
  );

  try {
    currentStream =
      await navigator.mediaDevices
        .getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        });

    if (thisOperation !== operationId) {
      stopTracks();
      return;
    }

    isPreparing = true;

    let remaining =
      PREPARATION_TIME;

    setText(
      "timerLabel",
      "PREPARATION"
    );

    setText(
      "exerciseTimer",
      formatTimer(remaining)
    );

    setMessage(
      "Read the question and prepare your answer."
    );

    preparationTimer =
      setInterval(() => {
        remaining--;

        setText(
          "exerciseTimer",
          formatTimer(remaining)
        );

        if (remaining <= 0) {
          clearInterval(
            preparationTimer
          );

          preparationTimer = null;

          beginQuickRecording(
            thisOperation
          );
        }
      }, 1000);

  } catch (error) {
    console.error(
      "Microphone error:",
      error
    );

    stopTracks();

    isPreparing = false;

    disable(
      "startQuickBtn",
      false
    );

    setMessage(
      "Microphone access failed. Check your browser permissions.",
      "error"
    );
  }
}

/* =========================================
   RECORDING
   ========================================= */

async function beginQuickRecording(
  thisOperation
) {
  if (
    thisOperation !== operationId ||
    !currentStream
  ) {
    return;
  }

  try {
    const mimeType =
      chooseRecordingMimeType();

    mediaRecorder = mimeType
      ? new MediaRecorder(
          currentStream,
          { mimeType }
        )
      : new MediaRecorder(
          currentStream
        );

    audioChunks = [];

    mediaRecorder.ondataavailable =
      event => {
        if (event.data.size > 0) {
          audioChunks.push(
            event.data
          );
        }
      };

    isPreparing = false;
    isRecording = true;

    firstSpeechAt = null;
    responseDelay = null;

    recordingStartedAt =
      performance.now();

    mediaRecorder.start(250);

    startVoiceDetection(
      currentStream
    );

    show("recordingIndicator");
    show("stopQuickBtn");

    setText(
      "timerLabel",
      "SPEAKING TIME"
    );

    setText(
      "exerciseTimer",
      formatTimer(RECORDING_TIME)
    );

    setMessage(
      "Speak naturally. Give your opinion and explain why."
    );

    recordingTimer =
      setInterval(() => {
        const elapsed =
          (
            performance.now() -
            recordingStartedAt
          ) / 1000;

        const remaining =
          Math.max(
            0,
            RECORDING_TIME - elapsed
          );

        setText(
          "exerciseTimer",
          formatTimer(remaining)
        );

        if (remaining <= 0) {
          stopQuickRecording();
        }
      }, 100);

  } catch (error) {
    console.error(
      "Recording start error:",
      error
    );

    isPreparing = false;
    isRecording = false;

    stopVoiceDetection();
    stopTracks();

    disable(
      "startQuickBtn",
      false
    );

    setMessage(
      "Recording could not start. Please try again.",
      "error"
    );
  }
}

/* =========================================
   FINISH MEDIA RECORDER
   ========================================= */

function finishMediaRecorder() {
  return new Promise(
    (resolve, reject) => {
      const recorder = mediaRecorder;

      if (!recorder) {
        reject(
          new Error(
            "Recorder is unavailable."
          )
        );

        return;
      }

      if (recorder.state === "inactive") {
        resolve(
          new Blob(
            audioChunks,
            {
              type:
                recorder.mimeType ||
                "audio/webm"
            }
          )
        );

        return;
      }

      recorder.onstop = () => {
        resolve(
          new Blob(
            audioChunks,
            {
              type:
                recorder.mimeType ||
                "audio/webm"
            }
          )
        );
      };

      recorder.onerror = event => {
        reject(
          event.error ||
          new Error(
            "Recording failed."
          )
        );
      };

      try {
        recorder.stop();
      } catch (error) {
        reject(error);
      }
    }
  );
}

/* =========================================
   STOP + WHISPER
   ========================================= */

async function stopQuickRecording() {
  if (!isRecording) return;

  isRecording = false;
  isTranscribing = true;

  clearTimers();

  disable("stopQuickBtn", true);

  hide("recordingIndicator");
  hide("stopQuickBtn");

  stopVoiceDetection();

  setText(
    "timerLabel",
    "PROCESSING"
  );

  setMessage(
    "Recording finished. Preparing your transcript..."
  );

  try {
    recordedAudio =
      await finishMediaRecorder();

    stopTracks();

    mediaRecorder = null;

    if (
      !recordedAudio ||
      recordedAudio.size === 0
    ) {
      throw new Error(
        "No audio was recorded."
      );
    }

    wavAudio =
      await convertToWav(
        recordedAudio
      );

    setMessage(
      "Transcribing your speech with Whisper..."
    );

    const transcript =
      await transcribeRecording(
        wavAudio
      );

    $("quickTranscript").value =
      transcript;

    show("transcriptSection");

    disable(
      "analyzeQuickBtn",
      false
    );

    setText(
      "timerLabel",
      "TRANSCRIPT READY"
    );

    setMessage(
      "Check your transcript and edit any incorrectly recognised words."
    );

  } catch (error) {
    console.error(
      "Transcription error:",
      error
    );

    show("transcriptSection");

    disable(
      "analyzeQuickBtn",
      false
    );

    setMessage(
      `Transcription failed: ${error.message}. You can type your answer manually or retry.`,
      "error"
    );

  } finally {
    isTranscribing = false;

    stopTracks();

    mediaRecorder = null;

    disable(
      "startQuickBtn",
      false
    );
  }
}

/* =========================================
   FEEDBACK NORMALISATION
   ========================================= */

function firstDefined(...values) {
  for (const value of values) {
    if (
      value !== null &&
      value !== undefined &&
      value !== ""
    ) {
      return value;
    }
  }

  return null;
}

function unwrapScore(value) {
  if (
    value &&
    typeof value === "object"
  ) {
    return firstDefined(
      value.score,
      value.value,
      value.rating
    );
  }

  return value;
}

function getCriterion(
  feedback,
  names
) {
  const sources = [
    feedback.criteria,
    feedback.scores,
    feedback.metrics,
    feedback
  ].filter(Boolean);

  for (const source of sources) {
    for (const name of names) {
      const value =
        unwrapScore(source[name]);

      if (
        value !== null &&
        value !== undefined &&
        value !== ""
      ) {
        return value;
      }
    }
  }

  return null;
}

function getPronunciationPercent(
  pronunciation
) {
  const scores =
    pronunciation?.scores || {};

  return firstDefined(
    scores.total,
    scores.accuracy,
    pronunciation?.total,
    pronunciation?.accuracy,
    pronunciation?.score
  );
}

function renderList(id, value) {
  const container = $(id);

  if (!container) return;

  container.replaceChildren();

  const items = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? [value]
      : [];

  if (!items.length) {
    container.textContent =
      "No specific points were returned.";

    return;
  }

  const list =
    document.createElement("ul");

  items.forEach(item => {
    const li =
      document.createElement("li");

    if (typeof item === "string") {
      li.textContent = item;
    } else if (item && typeof item === "object") {
      li.textContent = String(
        firstDefined(
          item.message,
          item.feedback,
          item.description,
          item.explanation,
          item.suggestion,
          item.text,
          ""
        )
      );
    }

    if (li.textContent) {
      list.appendChild(li);
    }
  });

  if (list.children.length) {
    container.appendChild(list);
  } else {
    container.textContent =
      "No specific points were returned.";
  }
}

function getBetterAnswer(feedback) {
  const direct = firstDefined(
    feedback.improved_answer,
    feedback.better_answer,
    feedback.model_answer,
    feedback.improved_version,
    feedback.example_answer,
    feedback.corrected_answer,
    feedback.example
  );

  if (typeof direct === "string") {
    return direct;
  }

  const collections = [
    feedback.example_answers,
    feedback.examples,
    feedback.model_answers,
    feedback.suggestions
  ];

  for (const collection of collections) {
    if (
      Array.isArray(collection) &&
      collection.length
    ) {
      const first = collection[0];

      if (typeof first === "string") {
        return first;
      }

      if (first && typeof first === "object") {
        const text = firstDefined(
          first.improved,
          first.corrected,
          first.answer,
          first.text,
          first.suggestion
        );

        if (typeof text === "string") {
          return text;
        }
      }
    }
  }

  return "No alternative answer was returned.";
}

function renderTextFeedback(feedback) {
  setText(
    "quickScore",
    formatTenScore(
      firstDefined(
        feedback.overall_score,
        feedback.overall,
        feedback.score,
        feedback.total_score
      )
    )
  );

  setText(
    "quickFluency",
    formatTenScore(
      getCriterion(
        feedback,
        ["fluency"]
      )
    )
  );

  setText(
    "quickGrammar",
    formatTenScore(
      getCriterion(
        feedback,
        [
          "grammar",
          "grammatical_accuracy"
        ]
      )
    )
  );

  setText(
    "quickVocabulary",
    formatTenScore(
      getCriterion(
        feedback,
        [
          "vocabulary",
          "lexical_resource"
        ]
      )
    )
  );

  setText(
    "quickRelevance",
    formatTenScore(
      getCriterion(
        feedback,
        [
          "relevance",
          "task_achievement",
          "task_response",
          "topic_relevance"
        ]
      )
    )
  );

  renderList(
    "quickStrengths",
    firstDefined(
      feedback.strengths,
      feedback.what_went_well,
      feedback.positive_feedback,
      []
    )
  );

  renderList(
    "quickImprovements",
    firstDefined(
      feedback.improvements,
      feedback.areas_to_improve,
      feedback.weaknesses,
      feedback.feedback,
      []
    )
  );

  setText(
    "quickBetterAnswer",
    getBetterAnswer(feedback)
  );
}

function renderPronunciation(
  pronunciation
) {
  const overall =
    getPronunciationPercent(
      pronunciation
    );

  setText(
    "quickPronunciation",
    formatPercent(overall)
  );

  const existing =
    $("quickPronunciationDetails");

  if (existing) {
    existing.remove();
  }

  const container =
    document.createElement("div");

  container.id =
    "quickPronunciationDetails";

  container.style.cssText =
    "margin-top:12px;padding:14px;" +
    "border:1px solid #dce7e1;" +
    "border-radius:14px;";

  const heading =
    document.createElement("strong");

  heading.textContent =
    "Pronunciation breakdown";

  container.appendChild(heading);

  const scores =
    pronunciation.scores || {};

  const metrics = [
    ["Accuracy", scores.accuracy],
    ["Fluency", scores.fluency],
    [
      "Prosody",
      firstDefined(
        scores.prosodic,
        scores.prosody
      )
    ],
    [
      "Completeness",
      firstDefined(
        scores.completeness,
        pronunciation.completeness
      )
    ]
  ];

  const grid =
    document.createElement("div");

  grid.style.cssText =
    "display:grid;" +
    "grid-template-columns:repeat(2,1fr);" +
    "gap:10px;margin-top:12px;";

  metrics.forEach(([label, value]) => {
    const item =
      document.createElement("div");

    item.style.cssText =
      "padding:10px;" +
      "background:rgba(128,128,128,.07);" +
      "border-radius:10px;";

    const name =
      document.createElement("div");

    name.style.fontSize = "12px";
    name.textContent = label;

    const score =
      document.createElement("strong");

    score.style.fontSize = "19px";
    score.textContent =
      formatPercent(value);

    item.append(name, score);
    grid.appendChild(item);
  });

  container.appendChild(grid);

  const words =
    pronunciation.words ||
    pronunciation.word_scores ||
    [];

  if (
    Array.isArray(words) &&
    words.length
  ) {
    const wordBox =
      document.createElement("div");

    wordBox.style.cssText =
      "display:flex;flex-wrap:wrap;" +
      "gap:6px;margin-top:14px;";

    words.forEach(word => {
      const text = firstDefined(
        word.text,
        word.word,
        ""
      );

      if (!text) return;

      const score = firstDefined(
        word.score,
        word.prob,
        word.accuracy
      );

      const number = Number(score);

      const percentage =
        Number.isFinite(number)
          ? number <= 1
            ? number * 100
            : number
          : null;

      const button =
        document.createElement("button");

      button.type = "button";

      button.style.cssText =
        "border:1px solid #dce7e1;" +
        "border-radius:8px;" +
        "padding:6px 9px;" +
        "cursor:pointer;font:inherit;" +
        "background:transparent;";

      if (percentage !== null) {
        button.style.color =
          percentage >= 80
            ? "#16834c"
            : percentage >= 60
              ? "#b77908"
              : "#c24141";
      }

      button.textContent =
        percentage === null
          ? String(text)
          : `${text} ${Math.round(percentage)}`;

      button.addEventListener(
        "click",
        () => {
          const phones =
            Array.isArray(word.phones)
              ? word.phones
              : [];

          const ipa = phones
            .map(phone =>
              phone.ipa || phone.text || ""
            )
            .join(" ");

          const detail =
            $("quickWordDetail");

          if (detail) {
            detail.textContent =
              `${text} — ${formatPercent(score)}` +
              (ipa ? ` · /${ipa}/` : "");
          }
        }
      );

      wordBox.appendChild(button);
    });

    container.appendChild(wordBox);

    const detail =
      document.createElement("p");

    detail.id = "quickWordDetail";

    detail.style.cssText =
      "font-size:13px;opacity:.8;" +
      "margin:10px 0 0;";

    detail.textContent =
      "Select a word to explore its sounds.";

    container.appendChild(detail);

    const weakWords = words
      .map(word => ({
        text: word.text || word.word,
        score: Number(
          firstDefined(
            word.score,
            word.prob,
            word.accuracy
          )
        )
      }))
      .filter(word =>
        word.text &&
        Number.isFinite(word.score)
      )
      .map(word => ({
        ...word,
        percent:
          word.score <= 1
            ? word.score * 100
            : word.score
      }))
      .filter(word =>
        word.percent < 80
      )
      .sort((a, b) =>
        a.percent - b.percent
      )
      .slice(0, 3);

    const recommendation =
      document.createElement("p");

    recommendation.style.cssText =
      "font-size:13px;margin:12px 0 0;";

    recommendation.textContent =
      weakWords.length
        ? "Practise these words again: " +
          weakWords
            .map(word => word.text)
            .join(", ")
        : "No words were flagged below 80%.";

    container.appendChild(
      recommendation
    );
  }

  const metric =
    $("quickPronunciation");

  if (metric?.parentElement) {
    metric.parentElement
      .insertAdjacentElement(
        "afterend",
        container
      );
  }
}

function renderResponseDelay() {
  setText(
    "quickResponseDelay",
    responseDelay === null
      ? "—"
      : `${responseDelay.toFixed(1)} s`
  );
}

/* =========================================
   AUTOMATIC ANALYSIS
   ========================================= */

async function analyzeQuickAnswer() {
  if (
    isAnalyzing ||
    isTranscribing ||
    isRecording
  ) {
    return;
  }

  const transcript =
    $("quickTranscript")
      ?.value.trim();

  if (!transcript) {
    setMessage(
      "Enter or record your answer first.",
      "error"
    );

    return;
  }

  isAnalyzing = true;

  disable("analyzeQuickBtn", true);
  disable("retryQuickBtn", true);
  disable("finishQuickBtn", true);
  disable("startQuickBtn", true);

  hide("quickFeedback");

  setMessage(
    "Analyzing your answer and pronunciation automatically..."
  );

  try {
    const textPromise =
      requestSpeakingAnalysis(
        transcript
      );

    const pronunciationPromise =
      wavAudio
        ? requestPronunciation(
            wavAudio,
            transcript
          )
        : Promise.reject(
            new Error(
              "No recorded audio is available."
            )
          );

    const [
      textResult,
      pronunciationResult
    ] = await Promise.allSettled([
      textPromise,
      pronunciationPromise
    ]);

    if (
      textResult.status === "rejected"
    ) {
      throw textResult.reason;
    }

    const feedback =
      textResult.value;

    if (
      !feedback ||
      typeof feedback !== "object"
    ) {
      throw new Error(
        "Speaking feedback was not returned."
      );
    }

    latestFeedback = feedback;

    renderTextFeedback(feedback);
    renderResponseDelay();

    if (
      pronunciationResult.status ===
      "fulfilled"
    ) {
      latestPronunciation =
        pronunciationResult.value;

      renderPronunciation(
        latestPronunciation
      );

      setMessage(
        "Your speaking and pronunciation feedback are ready.",
        "success"
      );

    } else {
      latestPronunciation = null;

      setText(
        "quickPronunciation",
        "—"
      );

      const oldDetails =
        $("quickPronunciationDetails");

      if (oldDetails) {
        oldDetails.remove();
      }

      console.error(
        "Pronunciation error:",
        pronunciationResult.reason
      );

      setMessage(
        "Text feedback is ready. Pronunciation could not be assessed for this attempt.",
        "warning"
      );
    }

    show("quickFeedback");

    $("quickFeedback")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

  } catch (error) {
    console.error(
      "Quick analysis error:",
      error
    );

    setMessage(
      `Analysis failed: ${error.message}. Please try again.`,
      "error"
    );

  } finally {
    isAnalyzing = false;

    disable("analyzeQuickBtn", false);
    disable("retryQuickBtn", false);
    disable("finishQuickBtn", false);
    disable("startQuickBtn", false);
  }
}

/* =========================================
   RETRY EXERCISE
   ========================================= */

function retryQuickExercise() {
  if (
    isPreparing ||
    isRecording ||
    isTranscribing ||
    isAnalyzing
  ) {
    return;
  }

  operationId++;

  clearTimers();
  stopVoiceDetection();
  stopTracks();

  mediaRecorder = null;
  audioChunks = [];

  recordedAudio = null;
  wavAudio = null;

  latestFeedback = null;
  latestPronunciation = null;

  firstSpeechAt = null;
  responseDelay = null;

  const transcript =
    $("quickTranscript");

  if (transcript) {
    transcript.value = "";
  }

  hide("quickFeedback");
  hide("transcriptSection");
  hide("recordingIndicator");
  hide("stopQuickBtn");

  const details =
    $("quickPronunciationDetails");

  if (details) {
    details.remove();
  }

  setText(
    "exerciseTimer",
    formatTimer(RECORDING_TIME)
  );

  setText(
    "timerLabel",
    "SPEAKING TIME"
  );

  disable("startQuickBtn", false);

  setMessage(
    "Try the same question again. Focus on a clear answer and one supporting example."
  );

  $("quickWorkspace")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

/* =========================================
   COMPLETE QUICK RESPONSE
   ========================================= */

function completeQuickExercise() {
  if (!latestFeedback) {
    setMessage(
      "Analyze your answer before completing the exercise."
    );

    return;
  }

  completedExercises = 1;

  updateProgress();

  disable("exercise-quick", true);
  disable("finishQuickBtn", true);
  disable("retryQuickBtn", true);
  disable("startQuickBtn", true);
  disable("analyzeQuickBtn", true);

  setStatus(
    "Quick Response completed — 1/5 exercises."
  );

  setMessage(
    "Great work! Quick Response is completed.",
    "success"
  );

  /*
    Progress is currently stored only
    during this browser session.
    Persistent database storage will
    be added with the remaining tasks.
  */
}

/* =========================================
   INITIALISE DAILY PRACTICE
   ========================================= */

async function initialiseDailyPractice() {
  disable("exercise-quick", true);
  disable("startQuickBtn", true);
  disable("analyzeQuickBtn", true);

  setText(
    "practiceDate",
    new Date().toLocaleDateString(
      "en-US",
      {
        weekday: "long",
        month: "long",
        day: "numeric"
      }
    )
  );

  updateProgress();

  try {
    await connectSupabase();

    const { data, error } =
      await client.auth.getUser();

    if (error) {
      throw error;
    }

    if (!data?.user) {
      throw new Error(
        "Sign in to access your personalised practice."
      );
    }

    currentUser = data.user;

    currentLevel =
      await loadLearningLevel();

    chooseDailyQuestion();

    setText(
      "currentLevel",
      currentLevel
    );

    disable("exercise-quick", false);
    disable("startQuickBtn", false);

    setStatus(
      "Your personalised practice is ready."
    );

  } catch (error) {
    console.error(
      "Daily practice initialization error:",
      error
    );

    setStatus(
      error.message ||
      "Unable to load your practice."
    );
  }
}

/* =========================================
   EVENT LISTENERS
   ========================================= */

$("exercise-quick")
  ?.addEventListener(
    "click",
    openQuickExercise
  );

$("closeExercise")
  ?.addEventListener(
    "click",
    closeQuickExercise
  );

$("startQuickBtn")
  ?.addEventListener(
    "click",
    startQuickExercise
  );

$("stopQuickBtn")
  ?.addEventListener(
    "click",
    stopQuickRecording
  );

$("analyzeQuickBtn")
  ?.addEventListener(
    "click",
    analyzeQuickAnswer
  );

$("retryQuickBtn")
  ?.addEventListener(
    "click",
    retryQuickExercise
  );

$("finishQuickBtn")
  ?.addEventListener(
    "click",
    completeQuickExercise
  );

window.addEventListener(
  "beforeunload",
  () => {
    clearTimers();
    stopVoiceDetection();
    stopTracks();
  }
);

if (
  document.readyState === "loading"
) {
  document.addEventListener(
    "DOMContentLoaded",
    initialiseDailyPractice
  );
} else {
  initialiseDailyPractice();
}
