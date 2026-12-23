const client = window.supabaseClient;

const AI_URL = "https://fluenttrack-ai.calievaeliza.workers.dev/";

const timer = document.getElementById("timer");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const resetBtn = document.getElementById("resetBtn");
const transcript = document.getElementById("transcript");
const wordCount = document.getElementById("wordCount");
const result = document.getElementById("result");
const status = document.getElementById("status");

const TOTAL_TIME = 120;
const TOPIC = "Should students have homework every day?";

let remainingSeconds = TOTAL_TIME;
let elapsedSeconds = 0;
let timerInterval = null;

let mediaRecorder = null;
let audioStream = null;
let recognition = null;

let isRecording = false;
let sessionSaved = false;
let isAnalyzing = false;

// ANALYZE BUTTON

let analyzeBtn = document.getElementById("analyzeBtn");

if (!analyzeBtn) {
  analyzeBtn = document.createElement("button");

  analyzeBtn.id = "analyzeBtn";
  analyzeBtn.className = "analyze-btn";
  analyzeBtn.textContent = "Analyze my answer";
  analyzeBtn.disabled = true;

  transcript.parentElement.appendChild(analyzeBtn);
}

// TIMER

function updateTimer() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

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

// WORD COUNTER

function countWords() {
  const text = transcript.value.trim();

  const words = text
    ? text.split(/\s+/).length
    : 0;

  wordCount.textContent = words + " words";

  analyzeBtn.disabled =
    !text ||
    isRecording ||
    isAnalyzing ||
    sessionSaved;
}

transcript.addEventListener("input", countWords);

// SPEECH RECOGNITION

function startSpeechRecognition() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    result.textContent =
      "Speech recognition is unavailable. You can type your answer manually.";

    return;
  }

  recognition = new SpeechRecognition();

  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let finalText = "";
    let interimText = "";

    for (let i = 0; i < event.results.length; i++) {
      const item = event.results[i];

      if (item.isFinal) {
        finalText += item[0].transcript + " ";
      } else {
        interimText += item[0].transcript;
      }
    }

    transcript.value =
      finalText.trim() +
      (interimText ? " " + interimText : "");

    countWords();
  };

  recognition.onerror = (event) => {
    console.error(
      "Speech recognition error:",
      event.error
    );
  };

  try {
    recognition.start();
  } catch (error) {
    console.error(
      "Recognition start error:",
      error
    );
  }
}

// START RECORDING

async function startRecording() {
  if (isRecording || isAnalyzing) return;

  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Microphone access requires HTTPS or localhost."
      );
    }

    audioStream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    if (!window.MediaRecorder) {
      throw new Error(
        "Audio recording is not supported in this browser."
      );
    }

    mediaRecorder = new MediaRecorder(audioStream);

    mediaRecorder.start();

    transcript.value = "";
    countWords();

    remainingSeconds = TOTAL_TIME;
    elapsedSeconds = 0;

    sessionSaved = false;
    isRecording = true;

    const oldAnalysis =
      document.getElementById("analysisDetails");

    if (oldAnalysis) {
      oldAnalysis.remove();
    }

    startBtn.disabled = true;
    stopBtn.disabled = false;
    resetBtn.disabled = true;
    analyzeBtn.disabled = true;

    analyzeBtn.textContent = "Analyze my answer";

    if (status) {
      status.textContent = "Recording";
    }

    result.textContent =
      "Recording started. Speak clearly and express your ideas.";

    updateTimer();

    startSpeechRecognition();
    startTimer();

  } catch (error) {
    console.error("Recording error:", error);

    result.textContent =
      error.message ||
      "Microphone access unavailable. Check browser permissions.";

    if (audioStream) {
      audioStream.getTracks().forEach(track => {
        track.stop();
      });

      audioStream = null;
    }

    startBtn.disabled = false;
    stopBtn.disabled = true;
    resetBtn.disabled = false;

    countWords();
  }
}

// STOP RECORDING

function stopRecording() {
  if (!isRecording) return;

  isRecording = false;

  clearInterval(timerInterval);

  if (recognition) {
    try {
      recognition.stop();
    } catch (error) {
      console.error(
        "Recognition stop error:",
        error
      );
    }

    recognition = null;
  }

  if (
    mediaRecorder &&
    mediaRecorder.state !== "inactive"
  ) {
    try {
      mediaRecorder.stop();
    } catch (error) {
      console.error(
        "Recorder stop error:",
        error
      );
    }
  }

  if (audioStream) {
    audioStream.getTracks().forEach(track => {
      track.stop();
    });

    audioStream = null;
  }

  startBtn.disabled = false;
  stopBtn.disabled = true;
  resetBtn.disabled = false;

  if (status) {
    status.textContent = "Completed";
  }

  result.textContent =
    transcript.value.trim()
      ? "Recording finished. Your answer is ready for AI analysis."
      : "Recording finished. No speech was recognized. You can type your answer.";

  countWords();
}

// SAVE SESSION

async function saveSpeakingSession(session) {
  if (sessionSaved) return true;

  if (!client) {
    result.textContent =
      "Supabase connection is unavailable.";

    return false;
  }

  const {
    data: userData,
    error: userError
  } = await client.auth.getUser();

  if (userError || !userData?.user) {
    console.error(
      "Authentication error:",
      userError
    );

    result.textContent =
      "Please log in before saving your session.";

    return false;
  }

  const { error } = await client
    .from("speaking_sessions")
    .insert({
      user_id: userData.user.id,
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

  console.log("Speaking session saved!");

  return true;
}

// DISPLAY HELPERS

function addText(parent, tag, content, className = "") {
  const element = document.createElement(tag);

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
    items.length === 0
  ) {
    addText(parent, "p", "No suggestions available.");

    return;
  }

  const list = document.createElement("ul");

  items.forEach(item => {
    const li = document.createElement("li");

    li.textContent = String(item);

    list.appendChild(li);
  });

  parent.appendChild(list);
}

// AI ANALYSIS DISPLAY

function displayAIAnalysis(
  feedback,
  originalText,
  words,
  speed
) {
  const oldAnalysis =
    document.getElementById("analysisDetails");

  if (oldAnalysis) {
    oldAnalysis.remove();
  }

  const analysis = document.createElement("div");

  analysis.id = "analysisDetails";
  analysis.className = "analysis-details";

  // OVERALL RESULT

  const scoreCard = document.createElement("div");

  scoreCard.className = "overall-score-card";

  addText(
    scoreCard,
    "p",
    "YOUR OVERALL RESULT",
    "score-label"
  );

  const score = Number(feedback.overall_score);

  addText(
    scoreCard,
    "div",
    Number.isFinite(score)
      ? score + "/100"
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

  // STATISTICS

  const statsCard = document.createElement("div");

  statsCard.className = "analysis-stat-card";

  addText(
    statsCard,
    "h3",
    "Speaking statistics"
  );

  const statsGrid = document.createElement("div");

  statsGrid.className = "stats-grid";

  [
    ["Words", words],
    ["Speaking time", elapsedSeconds + " sec"],
    [
      "Speaking speed",
      speed === null
        ? "N/A"
        : speed + " WPM"
    ]
  ].forEach(([label, value]) => {
    const item = document.createElement("div");

    item.className = "stat-item";

    addText(item, "span", label);
    addText(item, "strong", value);

    statsGrid.appendChild(item);
  });

  statsCard.appendChild(statsGrid);

  analysis.appendChild(statsCard);

  // CATEGORY SCORES

  addText(
    analysis,
    "h3",
    "Your performance"
  );

  const categoryGrid = document.createElement("div");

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

    const card = document.createElement("div");

    card.className = "category-card";

    addText(card, "h4", title);

    const categoryScore = Number(section.score);

    addText(
      card,
      "div",
      Number.isFinite(categoryScore)
        ? categoryScore + "/10"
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

  // ORIGINAL ANSWER

  const originalCard = document.createElement("div");

  originalCard.className = "analysis-content-card";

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

  // CORRECTED ANSWER

  const correctedCard = document.createElement("div");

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
      "No punctuation corrections needed.",
    "analysis-text"
  );

  analysis.appendChild(correctedCard);

  // GRAMMAR CORRECTIONS

  if (
    feedback.grammar &&
    Array.isArray(feedback.grammar.corrections) &&
    feedback.grammar.corrections.length
  ) {
    const card = document.createElement("div");

    card.className = "analysis-content-card";

    addText(
      card,
      "h3",
      "Grammar corrections"
    );

    feedback.grammar.corrections.forEach(correction => {
      const item = document.createElement("div");

      item.className = "correction-item";

      addText(
        item,
        "p",
        "Original: " + correction.original
      );

      addText(
        item,
        "p",
        "Corrected: " + correction.corrected
      );

      addText(
        item,
        "p",
        "Explanation: " + correction.explanation
      );

      card.appendChild(item);
    });

    analysis.appendChild(card);
  }

  // VOCABULARY

  if (feedback.vocabulary) {
    const card = document.createElement("div");

    card.className = "analysis-content-card";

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

  // ARGUMENTS

  if (feedback.arguments) {
    const card = document.createElement("div");

    card.className = "analysis-content-card";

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

  // STRONGER ARGUMENTS

  const strongerCard = document.createElement("div");

  strongerCard.className = "analysis-content-card";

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

  // IMPROVED ANSWER

  const improvedCard = document.createElement("div");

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

  // NEXT STEPS

  const nextCard = document.createElement("div");

  nextCard.className = "analysis-content-card";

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

  // PRONUNCIATION LIMITATION

  addText(
    analysis,
    "p",
    "Note: This text-based analysis does not assess pronunciation or intonation.",
    "analysis-note"
  );

  result.parentElement.appendChild(analysis);
}

// AI ANALYSIS

async function analyzeAnswer() {
  if (
    sessionSaved ||
    isAnalyzing ||
    isRecording
  ) {
    return;
  }

  const originalText = transcript.value.trim();

  if (!originalText) {
    result.textContent =
      "Please record or type an answer first.";

    return;
  }

  isAnalyzing = true;

  analyzeBtn.disabled = true;
  resetBtn.disabled = true;

  analyzeBtn.textContent = "AI is analyzing...";

  try {
    const words = originalText.split(/\s+/).length;

    const speed = elapsedSeconds > 0
      ? Math.round(
          words / (elapsedSeconds / 60)
        )
      : null;

    result.textContent =
      "Sending your answer to FluentTrack AI...";

    const response = await fetch(AI_URL, {
      method: "POST",

      headers: {
        "Content-Type": "application/json"
      },

      body: JSON.stringify({
        transcript: originalText,
        topic: TOPIC,
        duration_seconds: elapsedSeconds
      })
    });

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
        data.error || "AI analysis failed."
      );
    }

    const feedback = data.feedback;

    displayAIAnalysis(
      feedback,
      originalText,
      words,
      speed
    );

    result.textContent =
      "AI analysis completed. Saving your session...";

    const saved = await saveSpeakingSession({
      topic: TOPIC,
      transcript: originalText,
      duration_seconds: elapsedSeconds,
      score: Number(feedback.overall_score) || 0,

      feedback: {
        ...feedback,
        word_count: words,
        speaking_speed: speed
      }
    });

    if (saved) {
      result.textContent =
        "AI analysis completed. Session saved successfully!";

      analyzeBtn.textContent = "Session saved";

    } else {
      analyzeBtn.textContent = "Try again";
    }

  } catch (error) {
    console.error(
      "AI analysis error:",
      error
    );

    result.textContent =
      "Error: " + error.message;

    analyzeBtn.textContent =
      "Analyze my answer";

  } finally {
    isAnalyzing = false;

    resetBtn.disabled = false;

    countWords();
  }
}

// RESET SESSION

function resetSession() {
  if (isAnalyzing) return;

  if (isRecording) {
    stopRecording();
  }

  clearInterval(timerInterval);

  remainingSeconds = TOTAL_TIME;
  elapsedSeconds = 0;

  sessionSaved = false;
  isAnalyzing = false;

  transcript.value = "";

  countWords();
  updateTimer();

  result.textContent =
    "Ready for your next speaking session.";

  const oldAnalysis =
    document.getElementById("analysisDetails");

  if (oldAnalysis) {
    oldAnalysis.remove();
  }

  startBtn.disabled = false;
  stopBtn.disabled = true;
  resetBtn.disabled = false;

  analyzeBtn.disabled = true;

  analyzeBtn.textContent =
    "Analyze my answer";

  if (status) {
    status.textContent = "Ready";
  }
}

// EVENT LISTENERS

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

// INITIAL STATE

stopBtn.disabled = true;
analyzeBtn.disabled = true;

updateTimer();
countWords();
