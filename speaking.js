const client = window.supabaseClient;

const AI_URL =
  "https://fluenttrack-ai.calievaeliza.workers.dev/";

const TRANSCRIBE_URL = "https://fluenttrack-ai.calievaeliza.workers.dev/transcribe";
const PRONUNCIATION_URL =
  "https://fluenttrack-ai.calievaeliza.workers.dev/pronunciation";

const TOTAL_TIME = 120;
const TOPIC_HISTORY_LIMIT = 30;

let speakingAudio = null;
let speakingAudioReady = Promise.resolve(null);
let pronunciationBusy = false;
let latestPronunciation = null;
let transcriptionBusy = false;
let transcriptionReady = Promise.resolve();

const timer = document.getElementById("timer");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const resetBtn = document.getElementById("resetBtn");
const transcript = document.getElementById("transcript");
const wordCount = document.getElementById("wordCount");
const result = document.getElementById("result");
const status = document.getElementById("status");

let analyzeBtn =
  document.getElementById("analyzeBtn");

if (!analyzeBtn) {
  analyzeBtn = document.createElement("button");
  analyzeBtn.id = "analyzeBtn";
  analyzeBtn.className = "analyze-btn";
  analyzeBtn.textContent = "Analyze my answer";
  analyzeBtn.disabled = true;

  transcript.parentElement.appendChild(analyzeBtn);
}

let remainingSeconds = TOTAL_TIME;
let elapsedSeconds = 0;
let timerInterval = null;

let mediaRecorder = null;
let audioStream = null;
let recognition = null;

let isRecording = false;
let sessionSaved = false;
let isAnalyzing = false;

let currentUser = null;
let dailyChallenge = null;

/* =====================================
   TOPIC LIBRARY
   ===================================== */

const TOPIC_TITLES = {
  A1: [
    "My daily routine",
    "My favourite food",
    "A place I like",
    "My favourite hobby",
    "My best friend",
    "My school"
  ],

  A2: [
    "A memorable weekend",
    "Learning something new",
    "Life in a big city",
    "The importance of sport",
    "A person I admire",
    "Technology in everyday life"
  ],

  B1: [
    "Should students have homework every day?",
    "Is social media doing more harm than good?",
    "Should school uniforms be compulsory?",
    "The value of learning foreign languages",
    "Are books still important?",
    "Should teenagers have part-time jobs?"
  ],

  B2: [
    "Does technology make people less independent?",
    "Should academic success be the main priority for teenagers?",
    "Is online education as effective as traditional education?",
    "Should governments invest more in public transport?",
    "Can competition improve education?",
    "Should people prioritise experience over money?"
  ],

  C1: [
    "Does convenience come at the expense of critical thinking?",
    "Is individual responsibility enough to address environmental problems?",
    "Should scientific progress always be encouraged?",
    "Has globalisation weakened cultural identity?",
    "Should merit be the primary basis for social success?",
    "Can artificial intelligence improve human creativity?"
  ],

  C2: [
    "Is intellectual humility essential to genuine expertise?",
    "To what extent should freedom of expression be limited?",
    "Does economic growth necessarily improve human well-being?",
    "Can education ever be politically neutral?",
    "Is technological progress outpacing ethical development?",
    "Can a society value equality without sacrificing individual freedom?"
  ]
};

const TOPICS = Object.fromEntries(
  Object.entries(TOPIC_TITLES).map(
    ([level, titles]) => [
      level,
      titles.map(title => ({
        title,

        description:
          "Explore this topic and express your own ideas.",

        task:
          "Speak about the topic. Give reasons, explain your ideas and support your answer with examples.",

        questions: [
          "What is your opinion on this topic?",
          "What reasons support your ideas?",
          "Can you give a relevant example?",
          "Is there another perspective to consider?"
        ]
      }))
    ]
  )
);

/* =====================================
   DAILY CHALLENGE
   ===================================== */

function getLocalDateString() {
  const now = new Date();

  const year = now.getFullYear();

  const month = String(
    now.getMonth() + 1
  ).padStart(2, "0");

  const day = String(
    now.getDate()
  ).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function normaliseLevel(level) {
  const value = String(level || "B1")
    .trim()
    .toUpperCase()
    .replace(/\s|\+/g, "");

  for (const item of [
    "A1",
    "A2",
    "B1",
    "B2",
    "C1",
    "C2"
  ]) {
    if (value.startsWith(item)) {
      return item;
    }
  }

  return "B1";
}

function getDifficultyLabel(value) {
  const labels = {
    1: "Getting started",
    2: "Developing",
    3: "Intermediate challenge",
    4: "Advanced challenge",
    5: "High challenge"
  };

  return labels[value] || labels[1];
}

function getDifficultyInstruction(value) {
  const instructions = {
    1: "Give a clear and simple answer.",

    2: "Explain your ideas with reasons and examples.",

    3: "Develop at least two arguments and use linking expressions.",

    4: "Include a counterargument and explain your position.",

    5: "Present a nuanced argument, evaluate opposing views and reach a well-supported conclusion."
  };

  return instructions[value] || instructions[1];
}

function hashString(value) {
  let hash = 0;

  for (let i = 0; i < value.length; i++) {
    hash =
      ((hash << 5) - hash) +
      value.charCodeAt(i);

    hash |= 0;
  }

  return Math.abs(hash);
}

async function calculateDifficulty(userId) {
  const { data, error } = await client
    .from("speaking_sessions")
    .select("feedback, score")
    .eq("user_id", userId)
    .order("created_at", {
      ascending: false
    })
    .limit(5);

  if (error || !data?.length) {
    return 1;
  }

  const scores = data
    .map(session => {
      const value =
        session.feedback?.overall_score ??
        session.score;

      const score = Number(value);

      return Number.isFinite(score)
        ? score
        : null;
    })
    .filter(score => score !== null);

  if (!scores.length) {
    return 1;
  }

  const average =
    scores.reduce(
      (sum, score) => sum + score,
      0
    ) / scores.length;

  if (average >= 9) return 5;
  if (average >= 8) return 4;
  if (average >= 7) return 3;
  if (average >= 5.5) return 2;

  return 1;
}

function renderChallenge(challenge) {
  document.getElementById(
    "challengeTitle"
  ).textContent = challenge.topic;

  document.getElementById(
    "challengeDescription"
  ).textContent =
    challenge.description || "";

  document.getElementById(
    "challengeTask"
  ).textContent =
    challenge.task || "";

  document.getElementById(
    "challengeLevel"
  ).textContent =
    `${challenge.level} · ${
      getDifficultyLabel(
        challenge.difficulty
      )
    }`;

  document.getElementById(
    "challengeDifficulty"
  ).textContent =
    `Difficulty: ${challenge.difficulty}/5`;

  document.getElementById(
    "challengeDate"
  ).textContent = "Today's topic";

  const list =
    document.getElementById(
      "questionsList"
    );

  list.replaceChildren();

  (challenge.questions || []).forEach(
    question => {
      const item =
        document.createElement("li");

      item.textContent = question;

      list.appendChild(item);
    }
  );
}

async function loadDailyChallenge() {
  if (!client) {
    throw new Error(
      "Supabase connection is unavailable."
    );
  }

  const {
    data: userData,
    error: userError
  } = await client.auth.getUser();

  if (userError || !userData?.user) {
    throw new Error(
      "Please log in to use Daily Challenge."
    );
  }

  currentUser = userData.user;

  const today = getLocalDateString();

  const {
    data: existing,
    error: existingError
  } = await client
    .from("daily_challenges")
    .select("*")
    .eq("user_id", currentUser.id)
    .eq("challenge_date", today)
    .maybeSingle();

  if (existingError) {
    throw existingError;
  }

  if (existing) {
    dailyChallenge = existing;

    renderChallenge(existing);

    return;
  }

  const {
    data: goal,
    error: goalError
  } = await client
    .from("user_goals")
    .select("current_level")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (goalError) {
    console.warn(
      "Could not load level:",
      goalError.message
    );
  }

  const level = normaliseLevel(
    goal?.current_level
  );

  const difficulty =
    await calculateDifficulty(
      currentUser.id
    );

  const pool =
    TOPICS[level] || TOPICS.B1;

  const {
    data: previousTopics,
    error: historyError
  } = await client
    .from("daily_challenges")
    .select("topic")
    .eq("user_id", currentUser.id)
    .order("challenge_date", {
      ascending: false
    })
    .limit(TOPIC_HISTORY_LIMIT);

  if (historyError) {
    console.warn(
      "Topic history error:",
      historyError.message
    );
  }

  const used = new Set(
    (previousTopics || []).map(
      item => item.topic
    )
  );

  let available =
    pool.filter(
      item => !used.has(item.title)
    );

  if (!available.length) {
    available = pool;
  }

  const seed = hashString(
    `${currentUser.id}-${today}-${level}-${difficulty}`
  );

  const selected =
    available[seed % available.length];

  const challengeData = {
    user_id: currentUser.id,

    challenge_date: today,

    topic: selected.title,

    description: selected.description,

    task:
      selected.task +
      "\n\nAdditional challenge: " +
      getDifficultyInstruction(difficulty),

    questions: selected.questions,

    level,

    difficulty
  };

  const { error: insertError } =
    await client
      .from("daily_challenges")
      .insert(challengeData);

  if (
    insertError &&
    insertError.code !== "23505"
  ) {
    throw insertError;
  }

  const {
    data: saved,
    error: savedError
  } = await client
    .from("daily_challenges")
    .select("*")
    .eq("user_id", currentUser.id)
    .eq("challenge_date", today)
    .single();

  if (savedError) {
    throw savedError;
  }

  dailyChallenge = saved;

  renderChallenge(saved);
}

/* =====================================
   TOPIC HISTORY
   ===================================== */

function formatHistoryDate(value) {
  if (!value) return "Date unavailable";

  const parts = String(value).split("-");

  if (parts.length !== 3) {
    return String(value);
  }

  const date = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2])
  );

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString(
    "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric"
    }
  );
}

function createTopicHistoryUI() {
  const existing =
    document.getElementById(
      "topicHistoryCard"
    );

  if (existing) return existing;

  const challenge =
    document.getElementById(
      "dailyChallenge"
    );

  if (!challenge) return null;

  const card =
    document.createElement("section");

  card.id = "topicHistoryCard";
  card.className = "topic-history-card";

  card.innerHTML = `
    <div class="section-heading">
      <div>
        <h2>Topic History</h2>
        <p class="history-subtitle">
          Your recently assigned speaking topics
        </p>
      </div>
      <span id="topicHistoryCount"
            class="history-count">
        0 topics
      </span>
    </div>

    <div id="topicHistoryList"
         class="topic-history-list">
      <p class="history-loading">
        Loading your topic history...
      </p>
    </div>
  `;

  challenge.insertAdjacentElement(
    "afterend",
    card
  );

  return card;
}

function renderTopicHistory(topics) {
  const list =
    document.getElementById(
      "topicHistoryList"
    );

  const count =
    document.getElementById(
      "topicHistoryCount"
    );

  if (!list || !count) return;

  list.replaceChildren();

  count.textContent =
    `${topics.length} ${
      topics.length === 1
        ? "topic"
        : "topics"
    }`;

  if (!topics.length) {
    const empty =
      document.createElement("p");

    empty.className = "history-empty";

    empty.textContent =
      "Your topic history will appear here.";

    list.appendChild(empty);

    return;
  }

  topics.forEach(topic => {
    const item =
      document.createElement("article");

    item.className = "topic-history-item";

    const info =
      document.createElement("div");

    info.className = "history-topic-info";

    const title =
      document.createElement("h3");

    title.textContent =
      topic.topic || "Untitled topic";

    const date =
      document.createElement("p");

    date.className = "history-topic-date";

    date.textContent =
      formatHistoryDate(
        topic.challenge_date
      );

    info.append(title, date);

    const meta =
      document.createElement("div");

    meta.className = "history-topic-meta";

    const level =
      document.createElement("span");

    level.textContent =
      topic.level || "B1";

    const difficulty =
      document.createElement("span");

    difficulty.textContent =
      `Difficulty ${topic.difficulty || 1}/5`;

    meta.append(level, difficulty);

    item.append(info, meta);

    list.appendChild(item);
  });
}

async function loadTopicHistory() {
  createTopicHistoryUI();

  const list =
    document.getElementById(
      "topicHistoryList"
    );

  if (!client || !currentUser) {
    if (list) {
      list.textContent =
        "Unable to load topic history.";
    }

    return;
  }

  try {
    const { data, error } = await client
      .from("daily_challenges")
      .select(
        "topic, challenge_date, level, difficulty"
      )
      .eq("user_id", currentUser.id)
      .order("challenge_date", {
        ascending: false
      })
      .limit(TOPIC_HISTORY_LIMIT);

    if (error) throw error;

    renderTopicHistory(data || []);

  } catch (error) {
    console.error(
      "Topic history error:",
      error
    );

    if (list) {
      list.textContent =
        "Could not load topic history.";
    }
  }
}

/* =====================================
   TIMER AND WORD COUNT
   ===================================== */

function updateTimer() {
  const minutes =
    Math.floor(remainingSeconds / 60);

  const seconds =
    remainingSeconds % 60;

  timer.textContent =
    String(minutes).padStart(2, "0") +
    ":" +
    String(seconds).padStart(2, "0");
}

function startTimer() {
  clearInterval(timerInterval);

  timerInterval = setInterval(() => {
    if (remainingSeconds <= 1) {
      remainingSeconds = 0;
      elapsedSeconds++;

      updateTimer();
      stopRecording();

      return;
    }

    remainingSeconds--;
    elapsedSeconds++;

    updateTimer();

  }, 1000);
}

function countWords() {
  const text = transcript.value.trim();

  const words = text
    ? text.split(/\s+/).length
    : 0;

  wordCount.textContent =
    `${words} words`;

  analyzeBtn.disabled =
    !text ||
    isRecording ||
    isAnalyzing ||
    pronunciationBusy ||
    transcriptionBusy ||
    sessionSaved;
}

transcript.addEventListener(
  "input",
  countWords
);

/* =====================================
   SPEECH RECOGNITION
   ===================================== */

function startSpeechRecognition() {
  // Whisper replaces browser SpeechRecognition.
}
/* =====================================
   AUDIO RECORDING
   ===================================== */

async function startRecording() {
  if (isRecording || isAnalyzing || transcriptionBusy) {
    return;
  }

  if (!dailyChallenge) {
    result.textContent =
      "Your daily topic is still loading.";

    return;
  }

  startBtn.disabled = true;
  analyzeBtn.disabled = true;

  try {
    if (
      !navigator.mediaDevices?.getUserMedia
    ) {
      throw new Error(
        "Microphone access requires HTTPS."
      );
    }

    if (!window.MediaRecorder) {
      throw new Error(
        "Audio recording is not supported."
      );
    }

    audioStream =
      await navigator.mediaDevices.getUserMedia({
        audio: true
      });

    mediaRecorder =
      new MediaRecorder(audioStream);

    const recorder = mediaRecorder;
    const stream = audioStream;
    const chunks = [];

    speakingAudio = null;
    latestPronunciation = null;

    document.getElementById(
      "speakingPronunciation"
    )?.remove();

    document.getElementById(
      "analysisDetails"
    )?.remove();

    let finishAudio;

    speakingAudioReady =
      new Promise(resolve => {
        finishAudio = resolve;
      });

    recorder.ondataavailable = event => {
      if (event.data.size) {
        chunks.push(event.data);
      }
    };

    recorder.onstop = () => {
      speakingAudio = chunks.length
        ? new Blob(chunks, {
            type:
              recorder.mimeType ||
              chunks[0].type
          })
        : null;

      stream.getTracks().forEach(
        track => track.stop()
      );

      finishAudio(speakingAudio);
    };

    recorder.onerror = event => {
      console.error(
        "Recording error:",
        event
      );

      stream.getTracks().forEach(
        track => track.stop()
      );

      finishAudio(null);
    };

    recorder.start();

    transcript.value = "";

    remainingSeconds = TOTAL_TIME;
    elapsedSeconds = 0;

    sessionSaved = false;
    isRecording = true;

    stopBtn.disabled = false;
    resetBtn.disabled = true;

    status.textContent = "Recording";

    result.textContent =
      "Recording started. Develop your ideas and support them with examples.";

    updateTimer();
    countWords();

    startSpeechRecognition();
    startTimer();

  } catch (error) {
    console.error(
      "Recording error:",
      error
    );

    result.textContent =
      error.message ||
      "Microphone access unavailable.";

    if (audioStream) {
      audioStream.getTracks().forEach(
        track => track.stop()
      );
    }

    audioStream = null;

    startBtn.disabled = false;
    stopBtn.disabled = true;
    resetBtn.disabled = false;

    countWords();
  }
}

async function stopRecording() {
  if (!isRecording) return;
  isRecording = false;
  clearInterval(timerInterval);
  startBtn.disabled = true;
  stopBtn.disabled = true;
  resetBtn.disabled = true;
  analyzeBtn.disabled = true;
  status.textContent = "Transcribing";
  result.textContent = "Recording finished. Converting your speech to text...";
  transcriptionBusy = true;
  countWords();
  const pending = (async () => {
    try {
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.stop();
      }
      const audio = await speakingAudioReady;
      if (!audio) throw new Error("No audio was recorded.");
      const wav = await speakingWav(audio);
      const form = new FormData();
      form.append("audio", wav, "recording.wav");
      const response = await fetch(TRANSCRIBE_URL, {method:"POST",body:form});
      let data;
      try { data = await response.json(); }
      catch { throw new Error("Transcription server returned an invalid response."); }
      if (!response.ok || !data.success || typeof data.transcript !== "string" || !data.transcript.trim()) {
        throw new Error(data.error || "No speech was recognized.");
      }
      transcript.value = data.transcript.trim();
      result.textContent = "Transcript ready. Check and edit it if needed, then analyze your answer.";
      status.textContent = "Ready to analyze";
    } catch (error) {
      console.error("Whisper transcription error:", error);
      result.textContent = "Transcription failed: " + error.message + " You can type your answer manually.";
      status.textContent = "Transcription unavailable";
    } finally {
      transcriptionBusy = false;
      if (audioStream) audioStream.getTracks().forEach(t=>t.stop());
      audioStream = null;
      mediaRecorder = null;
      startBtn.disabled = !dailyChallenge;
      resetBtn.disabled = false;
      countWords();
    }
  })();
  transcriptionReady = pending;
  await pending;
}
/* =====================================
   WAV CONVERSION
   ===================================== */

async function speakingWav(blob) {
  const AudioCtx =
    window.AudioContext ||
    window.webkitAudioContext;

  if (!AudioCtx) {
    throw new Error(
      "Audio conversion is not supported."
    );
  }

  const ctx = new AudioCtx();

  try {
    const audio =
      await ctx.decodeAudioData(
        await blob.arrayBuffer()
      );

    const n = audio.length;

    const channels =
      audio.numberOfChannels;

    const buffer =
      new ArrayBuffer(44 + n * 2);

    const view = new DataView(buffer);

    const write = (offset, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(
          offset + i,
          str.charCodeAt(i)
        );
      }
    };

    write(0, "RIFF");

    view.setUint32(
      4,
      36 + n * 2,
      true
    );

    write(8, "WAVE");
    write(12, "fmt ");

    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);

    view.setUint32(
      24,
      audio.sampleRate,
      true
    );

    view.setUint32(
      28,
      audio.sampleRate * 2,
      true
    );

    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);

    write(36, "data");

    view.setUint32(
      40,
      n * 2,
      true
    );

    const tracks = Array.from(
      { length: channels },
      (_, i) => audio.getChannelData(i)
    );

    for (let i = 0; i < n; i++) {
      let value = 0;

      for (const track of tracks) {
        value += track[i];
      }

      value = Math.max(
        -1,
        Math.min(1, value / channels)
      );

      view.setInt16(
        44 + i * 2,
        value < 0
          ? value * 32768
          : value * 32767,
        true
      );
    }

    return new Blob(
      [buffer],
      {
        type: "audio/wav"
      }
    );

  } finally {
    await ctx.close();
  }
}

/* =====================================
   PRONUNCIATION API
   ===================================== */

async function speakingPronunciationRequest(
  wav,
  reference
) {
  for (
    let attempt = 0;
    attempt < 2;
    attempt++
  ) {
    try {
      const form = new FormData();

      form.append(
        "audio",
        wav,
        "recording.wav"
      );

      form.append(
        "text",
        reference
      );

      const response = await fetch(
        PRONUNCIATION_URL,
        {
          method: "POST",
          body: form
        }
      );

      let data;

      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (
        [502, 503, 504].includes(
          response.status
        ) &&
        attempt === 0
      ) {
        await new Promise(resolve =>
          setTimeout(resolve, 3000)
        );

        continue;
      }

      if (
        !response.ok ||
        !data?.success ||
        !data.pronunciation
      ) {
        throw new Error(
          data?.error ||
            `Server error (${response.status})`
        );
      }

      return data;

    } catch (error) {
      if (
        error instanceof TypeError &&
        attempt === 0
      ) {
        await new Promise(resolve =>
          setTimeout(resolve, 3000)
        );

        continue;
      }

      throw error;
    }
  }

  throw new Error(
    "Pronunciation request failed."
  );
}

async function analyzeSpeakingPronunciation(
  reference
) {
  pronunciationBusy = true;

  try {
    const audio =
      await speakingAudioReady;

    if (!audio) {
      return {
        success: false,
        reason: "no_audio"
      };
    }

    const wav =
      await speakingWav(audio);

    const data =
      await speakingPronunciationRequest(
        wav,
        reference
      );

    return {
      success: true,
      pronunciation: data.pronunciation
    };

  } catch (error) {
    console.error(
      "Pronunciation error:",
      error
    );

    return {
      success: false,
      reason: "api_error",
      error: error.message
    };

  } finally {
    pronunciationBusy = false;
  }
}

function pronunciationPercent(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "—";
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? Math.round(number * 100) + "%"
    : "—";
}

/* =====================================
   PRONUNCIATION RESULTS
   ===================================== */

function renderSpeakingPronunciation(p) {
  document.getElementById(
    "speakingPronunciation"
  )?.remove();

  const card =
    document.createElement("section");

  card.id = "speakingPronunciation";
  card.className = "ft-pron";

  const add = (
    parent,
    tag,
    content,
    className
  ) => {
    const element =
      document.createElement(tag);

    element.textContent =
      String(content ?? "");

    if (className) {
      element.className = className;
    }

    parent.appendChild(element);

    return element;
  };

  const header =
    add(card, "div", "", "ft-pron-header");

  add(
    header,
    "small",
    "FLUENTTRACK / SPEAKING LAB",
    "ft-pron-eyebrow"
  );

  add(
    header,
    "h2",
    "Pronunciation"
  );

  add(
    header,
    "small",
    "Explore how clearly and naturally you spoke."
  );

  const scores = p.scores || {};

  const overall =
    add(card, "div", "", "ft-pron-overall");

  add(
    overall,
    "small",
    "Overall pronunciation"
  );

  add(
    overall,
    "div",
    pronunciationPercent(scores.total),
    "ft-pron-score"
  );

  add(
    overall,
    "small",
    "Estimated performance based on your recording."
  );

  const metrics =
    add(card, "div", "", "ft-pron-metrics");

  const metricData = [
    [
      "Accuracy",
      scores.accuracy,
      "Individual sounds"
    ],

    [
      "Fluency",
      scores.fluency,
      "Speech rhythm"
    ],

    [
      "Prosody",
      scores.prosodic,
      "Stress and intonation"
    ],

    [
      "Completeness",
      scores.completeness ??
        p.completeness,
      "Words detected"
    ]
  ];

  metricData.forEach(
    ([name, value, description]) => {
      const metric =
        add(metrics, "div", "");

      add(metric, "small", name);

      add(
        metric,
        "strong",
        pronunciationPercent(value)
      );

      add(
        metric,
        "small",
        description
      );
    }
  );

  add(
    card,
    "h3",
    "Word-by-word analysis"
  );

  add(
    card,
    "small",
    "Select a word to explore its sounds."
  );

  const wordsBox =
    add(card, "div", "", "ft-pron-words");

  const detail =
    add(
      card,
      "p",
      "Select a word to see sound details.",
      "ft-pron-detail"
    );

  const weak = [];

  const words =
    Array.isArray(p.words)
      ? p.words
      : [];

  words.forEach(word => {
    const percent =
      pronunciationPercent(
        word.score ?? word.prob
      );

    const numeric =
      percent === "—"
        ? null
        : Number(percent.slice(0, -1));

    if (
      numeric !== null &&
      numeric < 80
    ) {
      weak.push(word.text);
    }

    const button =
      add(
        wordsBox,
        "button",
        `${word.text} · ${percent}`,
        "ft-pron-word"
      );

    button.type = "button";

    if (numeric !== null) {
      button.dataset.band =
        numeric >= 80
          ? "strong"
          : numeric >= 60
            ? "review"
            : "practice";
    }

    button.addEventListener(
      "click",
      () => {
        wordsBox
          .querySelectorAll("button")
          .forEach(item => {
            item.classList.remove("selected");
          });

        button.classList.add("selected");

        const phones =
          Array.isArray(word.phones)
            ? word.phones
            : [];

        const soundDetails = phones
          .map(phone =>
            `${phone.ipa || "?"}: ${
              pronunciationPercent(
                phone.score ?? phone.prob
              )
            }`
          )
          .join(" · ");

        detail.textContent =
          word.text +
          (soundDetails
            ? " — " + soundDetails
            : " — No sound details") +
          (word.omitted
            ? " · Model flagged as possibly omitted"
            : "");
      }
    );
  });

  add(
    card,
    "h3",
    "Recommended practice"
  );

  add(
    card,
    "p",
    weak.length
      ? "Words to review: " +
          weak.join(", ")
      : "No words scored below 80%."
  );

  add(
    card,
    "small",
    "Model estimates, not an official language-level assessment. Results depend on the accuracy of the reference transcript."
  );

  const analysis =
    document.getElementById(
      "analysisDetails"
    );

  if (analysis) {
    analysis.appendChild(card);
  } else {
    result.insertAdjacentElement(
      "afterend",
      card
    );
  }
}

function pronunciationNotice(message) {
  document.getElementById(
    "speakingPronunciation"
  )?.remove();

  const note =
    document.createElement("p");

  note.id = "speakingPronunciation";
  note.className = "ft-pron-notice";
  note.textContent = message;

  const analysis =
    document.getElementById(
      "analysisDetails"
    );

  if (analysis) {
    analysis.appendChild(note);
  } else {
    result.insertAdjacentElement(
      "afterend",
      note
    );
  }
}

/* =====================================
   TEXT FEEDBACK UI
   ===================================== */

function addText(
  parent,
  tag,
  content,
  className = ""
) {
  const element =
    document.createElement(tag);

  element.textContent =
    content === null ||
    content === undefined ||
    content === ""
      ? "No feedback provided."
      : String(content);

  if (className) {
    element.className = className;
  }

  element.style.whiteSpace = "pre-wrap";

  parent.appendChild(element);

  return element;
}

function addList(parent, title, items) {
  addText(parent, "h3", title);

  if (
    !Array.isArray(items) ||
    !items.length
  ) {
    addText(
      parent,
      "p",
      "No suggestions available."
    );

    return;
  }

  const list =
    document.createElement("ul");

  items.forEach(item => {
    const li =
      document.createElement("li");

    li.textContent = String(item);

    list.appendChild(li);
  });

  parent.appendChild(list);
}

function displayAIAnalysis(
  feedback,
  originalText,
  words,
  speed
) {
  document.getElementById(
    "analysisDetails"
  )?.remove();

  const analysis =
    document.createElement("div");

  analysis.id = "analysisDetails";
  analysis.className = "analysis-details";

  const scoreCard =
    document.createElement("div");

  scoreCard.className =
    "overall-score-card";

  addText(
    scoreCard,
    "p",
    "YOUR OVERALL RESULT",
    "score-label"
  );

  const score =
    Number(feedback.overall_score);

  addText(
    scoreCard,
    "div",
    Number.isFinite(score)
      ? `${score}/10`
      : "N/A",
    "overall-score"
  );

  addText(
    scoreCard,
    "p",
    feedback.overall_feedback,
    "overall-feedback"
  );

  analysis.appendChild(scoreCard);

  const statsCard =
    document.createElement("div");

  statsCard.className =
    "analysis-stat-card";

  addText(
    statsCard,
    "h3",
    "Speaking statistics"
  );

  const statsGrid =
    document.createElement("div");

  statsGrid.className = "stats-grid";

  [
    ["Words", words],

    [
      "Speaking time",
      `${elapsedSeconds} sec`
    ],

    [
      "Speaking speed",
      speed === null
        ? "N/A"
        : `${speed} WPM`
    ]
  ].forEach(([label, value]) => {
    const item =
      document.createElement("div");

    item.className = "stat-item";

    addText(item, "span", label);
    addText(item, "strong", value);

    statsGrid.appendChild(item);
  });

  statsCard.appendChild(statsGrid);

  analysis.appendChild(statsCard);

  addText(
    analysis,
    "h3",
    "Your performance"
  );

  const categoryGrid =
    document.createElement("div");

  categoryGrid.className = "category-grid";

  const sections = [
    ["Grammar", feedback.grammar],
    ["Vocabulary", feedback.vocabulary],
    ["Arguments", feedback.arguments],
    ["Examples", feedback.examples],
    ["Coherence", feedback.coherence],
    ["Fluency", feedback.fluency]
  ];

  sections.forEach(([title, section]) => {
    if (!section) return;

    const card =
      document.createElement("div");

    card.className = "category-card";

    addText(card, "h4", title);

    const categoryScore =
      Number(section.score);

    addText(
      card,
      "div",
      Number.isFinite(categoryScore)
        ? `${categoryScore}/10`
        : "N/A",
      "category-score"
    );

    addText(
      card,
      "p",
      section.feedback,
      "category-feedback"
    );

    categoryGrid.appendChild(card);
  });

  analysis.appendChild(categoryGrid);

  const originalCard =
    document.createElement("div");

  originalCard.className =
    "analysis-content-card";

  addText(
    originalCard,
    "h3",
    "Your original answer"
  );

  addText(
    originalCard,
    "p",
    originalText,
    "analysis-text"
  );

  analysis.appendChild(originalCard);

  const correctedCard =
    document.createElement("div");

  correctedCard.className =
    "analysis-content-card corrected-card";

  addText(
    correctedCard,
    "h3",
    "Corrected transcript"
  );

  addText(
    correctedCard,
    "p",
    feedback.corrected_transcript ||
      "No corrected transcript provided.",
    "analysis-text"
  );

  analysis.appendChild(correctedCard);

  const corrections =
    feedback.grammar?.corrections;

  if (
    Array.isArray(corrections) &&
    corrections.length
  ) {
    const card =
      document.createElement("div");

    card.className =
      "analysis-content-card";

    addText(
      card,
      "h3",
      "Grammar corrections"
    );

    corrections.forEach(correction => {
      const item =
        document.createElement("div");

      item.className = "correction-item";

      addText(
        item,
        "p",
        `Original: ${correction.original}`
      );

      addText(
        item,
        "p",
        `Corrected: ${correction.corrected}`
      );

      addText(
        item,
        "p",
        `Explanation: ${correction.explanation}`
      );

      card.appendChild(item);
    });

    analysis.appendChild(card);
  }

  if (feedback.vocabulary) {
    const card =
      document.createElement("div");

    card.className =
      "analysis-content-card";

    addText(
      card,
      "h3",
      "Vocabulary improvements"
    );

    addText(
      card,
      "p",
      feedback.vocabulary.feedback
    );

    addList(
      card,
      "Useful alternatives",
      feedback.vocabulary.suggestions
    );

    analysis.appendChild(card);
  }

  if (feedback.arguments) {
    const card =
      document.createElement("div");

    card.className =
      "analysis-content-card";

    addText(
      card,
      "h3",
      "Improve your arguments"
    );

    addText(
      card,
      "p",
      feedback.arguments.feedback
    );

    addList(
      card,
      "Suggestions",
      feedback.arguments.improvements
    );

    analysis.appendChild(card);
  }

  const strongerCard =
    document.createElement("div");

  strongerCard.className =
    "analysis-content-card";

  addText(
    strongerCard,
    "h3",
    "Stronger arguments"
  );

  addList(
    strongerCard,
    "Ideas to develop",
    feedback.stronger_arguments
  );

  analysis.appendChild(strongerCard);

  const improvedCard =
    document.createElement("div");

  improvedCard.className =
    "analysis-content-card corrected-card";

  addText(
    improvedCard,
    "h3",
    "Improved answer"
  );

  addText(
    improvedCard,
    "p",
    feedback.improved_answer,
    "analysis-text"
  );

  analysis.appendChild(improvedCard);

  const nextCard =
    document.createElement("div");

  nextCard.className =
    "analysis-content-card";

  addText(
    nextCard,
    "h3",
    "Your next steps"
  );

  addList(
    nextCard,
    "Focus on",
    feedback.next_steps
  );

  analysis.appendChild(nextCard);

  addText(
    analysis,
    "p",
    "Text feedback and audio-based pronunciation are assessed separately.",
    "analysis-note"
  );

  result.parentElement.appendChild(analysis);
}

/* =====================================
   SUPABASE SAVE
   ===================================== */

async function saveSpeakingSession(session) {
  if (sessionSaved) return true;

  if (!client || !currentUser) {
    result.textContent =
      "Supabase connection or user session is unavailable.";

    return false;
  }

  const { error } = await client
    .from("speaking_sessions")
    .insert({
      user_id: currentUser.id,
      ...session
    });

  if (error) {
    console.error(
      "Saving failed:",
      error
    );

    result.textContent =
      "Analysis completed, but saving failed: " +
      error.message;

    return false;
  }

  sessionSaved = true;

  return true;
}

/* =====================================
   TEXT AI REQUEST
   ===================================== */

async function requestTextAnalysis(
  originalText
) {
  const topicForAI = [
    dailyChallenge.topic,
    dailyChallenge.description,
    dailyChallenge.task
  ]
    .filter(Boolean)
    .join("\n");

  const response = await fetch(
    AI_URL,
    {
      method: "POST",

      headers: {
        "Content-Type":
          "application/json"
      },

      body: JSON.stringify({
        transcript: originalText,
        topic: topicForAI,
        duration_seconds: elapsedSeconds
      })
    }
  );

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error(
      "The AI server returned an invalid response."
    );
  }

  if (
    !response.ok ||
    !data.success ||
    !data.feedback
  ) {
    throw new Error(
      data.error ||
        "AI analysis failed."
    );
  }

  return data.feedback;
}

/* =====================================
   AUTOMATIC DOUBLE ANALYSIS
   ===================================== */

async function analyzeAnswer() {
  if (transcriptionBusy) await transcriptionReady;
  if (
    sessionSaved ||
    isAnalyzing ||
    isRecording
  ) {
    return;
  }

  const originalText =
    transcript.value.trim();

  if (!originalText) {
    result.textContent =
      "Please record or type an answer first.";

    return;
  }

  if (!dailyChallenge) {
    result.textContent =
      "Your daily topic is not available yet.";

    return;
  }

  isAnalyzing = true;

  analyzeBtn.disabled = true;
  resetBtn.disabled = true;
  startBtn.disabled = true;
  transcript.disabled = true;

  analyzeBtn.textContent =
    "Analyzing your answer...";

  latestPronunciation = null;

  document.getElementById(
    "speakingPronunciation"
  )?.remove();

  document.getElementById(
    "analysisDetails"
  )?.remove();

  const words =
    originalText.split(/\s+/).length;

  const speed =
    elapsedSeconds > 0
      ? Math.round(
          words /
            (elapsedSeconds / 60)
        )
      : null;

  result.textContent =
    "Analyzing your answer and pronunciation...";

  try {
    const [
      textResult,
      pronunciationResult
    ] = await Promise.allSettled([
      requestTextAnalysis(originalText),

      analyzeSpeakingPronunciation(
        originalText
      )
    ]);

    let pronunciation = null;
    let pronunciationReason = "api_error";

    if (
      pronunciationResult.status ===
      "fulfilled"
    ) {
      const value =
        pronunciationResult.value;

      if (value.success) {
        pronunciation =
          value.pronunciation;

        latestPronunciation = {
          reference: originalText,
          data: pronunciation
        };
      } else {
        pronunciationReason =
          value.reason;
      }
    }

    if (
      textResult.status === "rejected"
    ) {
      if (pronunciation) {
        renderSpeakingPronunciation(
          pronunciation
        );
      } else {
        pronunciationNotice(
          pronunciationReason === "no_audio"
            ? "No audio recording was available for pronunciation assessment."
            : "Pronunciation could not be assessed."
        );
      }

      throw textResult.reason;
    }

    const feedback = textResult.value;

    displayAIAnalysis(
      feedback,
      originalText,
      words,
      speed
    );

    if (pronunciation) {
      renderSpeakingPronunciation(
        pronunciation
      );
    } else {
      pronunciationNotice(
        pronunciationReason === "no_audio"
          ? "Pronunciation requires a recorded answer. Your text feedback is still available."
          : "Pronunciation could not be assessed. Your text feedback is still available."
      );
    }

    result.textContent =
      "Analysis completed. Saving your session...";

    const saved =
      await saveSpeakingSession({
        topic: dailyChallenge.topic,

        transcript: originalText,

        duration_seconds: elapsedSeconds,

        score:
          Number(
            feedback.overall_score
          ) || 0,

        feedback: {
          ...feedback,

          pronunciation_assessment:
            pronunciation,

          pronunciation_evaluated:
            Boolean(pronunciation),

          word_count: words,

          speaking_speed: speed,

          challenge_date:
            dailyChallenge.challenge_date,

          challenge_level:
            dailyChallenge.level,

          challenge_difficulty:
            dailyChallenge.difficulty
        }
      });

    if (saved) {
      result.textContent =
        "Your attempt has been saved! You can try the same topic again.";

      analyzeBtn.textContent =
        "Session saved";
    } else {
      analyzeBtn.textContent =
        "Analyze my answer";
    }

  } catch (error) {
    console.error(
      "Analysis error:",
      error
    );

    result.textContent =
      "Text analysis error: " +
      error.message;

    analyzeBtn.textContent =
      "Analyze my answer";

  } finally {
    isAnalyzing = false;

    resetBtn.disabled = false;
    startBtn.disabled = !dailyChallenge;
    transcript.disabled = false;

    countWords();
  }
}

/* =====================================
   RESET
   ===================================== */

function resetSession() {
  if (
    isAnalyzing ||
    pronunciationBusy || transcriptionBusy
  ) {
    return;
  }

  if (isRecording) {
    stopRecording();
    return;
  }

  speakingAudio = null;

  speakingAudioReady =
    Promise.resolve(null);

  latestPronunciation = null;

  document.getElementById(
    "speakingPronunciation"
  )?.remove();

  document.getElementById(
    "analysisDetails"
  )?.remove();

  clearInterval(timerInterval);

  remainingSeconds = TOTAL_TIME;
  elapsedSeconds = 0;

  sessionSaved = false;
  isAnalyzing = false;

  transcript.value = "";

  updateTimer();
  countWords();

  result.textContent =
    "Ready for another attempt at today's topic.";

  startBtn.disabled = !dailyChallenge;
  stopBtn.disabled = true;
  resetBtn.disabled = false;

  analyzeBtn.disabled = true;

  analyzeBtn.textContent =
    "Analyze my answer";

  status.textContent = "Ready";
}

/* =====================================
   PRONUNCIATION DESIGN
   ===================================== */

const pronunciationStyle =
  document.createElement("style");

pronunciationStyle.textContent = `

#checkSpeakingPronunciation {
  display: none !important;
}

.ft-pron {
  margin: 28px 0;
  padding: 26px;
  border: 1px solid #e5e7eb;
  border-radius: 22px;
  background: #ffffff;
  color: #17211c;
  font-family: Inter, system-ui, sans-serif;
  display: grid;
  gap: 14px;
  box-shadow: 0 8px 28px rgba(0,0,0,.045);
}

.ft-pron-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}

.ft-pron h2,
.ft-pron h3,
.ft-pron p {
  margin: 0;
}

.ft-pron h2 {
  margin: 7px 0;
  font-size: 25px;
  font-weight: 650;
  letter-spacing: -.7px;
}

.ft-pron h3 {
  margin-top: 12px;
  font-size: 15px;
  font-weight: 650;
}

.ft-pron small {
  color: #77827b;
  font-size: 12px;
  line-height: 1.5;
}

.ft-pron-eyebrow {
  font-size: 10px !important;
  font-weight: 700;
  letter-spacing: 1.4px;
}

.ft-pron-overall {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 7px;
  padding: 22px;
  border-radius: 17px;
  background: #f3f7f4;
}

.ft-pron-score {
  color: #356447;
  font-size: 52px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -2.5px;
}

.ft-pron-metrics {
  display: grid;
  grid-template-columns:
    repeat(2, minmax(0,1fr));
  gap: 10px;
}

.ft-pron-metrics > div {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 15px;
  border: 1px solid #edf0ee;
  border-radius: 14px;
  background: #fafbfa;
}

.ft-pron-metrics strong {
  color: #25362b;
  font-size: 23px;
  font-weight: 650;
}

.ft-pron-words {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin: 5px 0;
}

.ft-pron-word {
  appearance: none;
  display: inline-flex;
  align-items: center;
  padding: 8px 11px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: #f1f3f2;
  color: #39453d;
  font-family: inherit;
  font-size: 12px;
  font-weight: 550;
  cursor: pointer;
  transition:
    transform .16s ease,
    box-shadow .16s ease;
}

.ft-pron-word:hover {
  transform: translateY(-2px);
  box-shadow:
    0 3px 8px rgba(0,0,0,.08);
}

.ft-pron-word:active {
  transform: scale(.97);
}

.ft-pron-word[data-band="strong"] {
  background: #eaf4ed;
  border-color: #dcece0;
  color: #42694e;
}

.ft-pron-word[data-band="review"] {
  background: #faf3e3;
  border-color: #f3e8cc;
  color: #987331;
}

.ft-pron-word[data-band="practice"] {
  background: #faebeb;
  border-color: #f1dada;
  color: #a25353;
}

.ft-pron-word.selected {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}

.ft-pron-word:focus-visible {
  outline: 2px solid #52735d;
  outline-offset: 3px;
}

.ft-pron-detail {
  padding: 15px;
  border: 1px solid #edf0ee;
  border-radius: 12px;
  background: #fafbfa;
  color: #526057;
  font-size: 13px;
  line-height: 1.8;
  overflow-wrap: anywhere;
}

.ft-pron-notice {
  margin: 20px 0;
  padding: 16px;
  border: 1px solid #f1e5cf;
  border-radius: 12px;
  background: #faf6ed;
  color: #887044;
  font-size: 13px;
  line-height: 1.6;
}

@media (min-width: 650px) {
  .ft-pron-metrics {
    grid-template-columns:
      repeat(4, minmax(0,1fr));
  }
}

@media (max-width: 600px) {
  .ft-pron {
    padding: 17px;
    border-radius: 17px;
  }

  .ft-pron h2 {
    font-size: 22px;
  }

  .ft-pron-overall {
    padding: 18px;
  }

  .ft-pron-score {
    font-size: 46px;
  }

  .ft-pron-metrics > div {
    padding: 12px;
  }

  .ft-pron-metrics strong {
    font-size: 21px;
  }
}

`;

document.head.appendChild(
  pronunciationStyle
);

/* =====================================
   EVENT LISTENERS
   ===================================== */

startBtn.addEventListener(
  "click",
  startRecording
);

stopBtn.addEventListener(
  "click",
  stopRecording
);

resetBtn.addEventListener(
  "click",
  resetSession
);

analyzeBtn.addEventListener(
  "click",
  analyzeAnswer
);

/* =====================================
   INITIALISE SPEAKING STUDIO
   ===================================== */

async function initialiseSpeakingStudio() {
  startBtn.disabled = true;
  stopBtn.disabled = true;
  analyzeBtn.disabled = true;

  updateTimer();
  countWords();

  createTopicHistoryUI();

  try {
    await loadDailyChallenge();

    startBtn.disabled = false;

    result.textContent =
      "Your daily challenge is ready. Start whenever you are ready.";

    await loadTopicHistory();

  } catch (error) {
    console.error(
      "Daily Challenge error:",
      error
    );

    const title =
      document.getElementById(
        "challengeTitle"
      );

    const description =
      document.getElementById(
        "challengeDescription"
      );

    const task =
      document.getElementById(
        "challengeTask"
      );

    if (title) {
      title.textContent =
        "Unable to load today's topic";
    }

    if (description) {
      description.textContent =
        error.message;
    }

    if (task) {
      task.textContent =
        "Please refresh the page or check your Supabase connection.";
    }

    result.textContent = error.message;

    await loadTopicHistory();
  }
}

initialiseSpeakingStudio();
