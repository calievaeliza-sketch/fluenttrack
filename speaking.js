
const client = window.supabaseClient;

const AI_URL = "https://fluenttrack-ai.calievaeliza.workers.dev/";

const timer = document.getElementById("timer");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const resetBtn = document.getElementById("resetBtn");
const transcript = document.getElementById("transcript");
const wordCount = document.getElementById("wordCount");
const result = document.getElementById("result");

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

let analyzeBtn = document.getElementById("analyzeBtn");

if (!analyzeBtn) {
  analyzeBtn = document.createElement("button");
  analyzeBtn.id = "analyzeBtn";
  analyzeBtn.textContent = "Analyze my answer";
  analyzeBtn.disabled = true;
  stopBtn.parentElement.appendChild(analyzeBtn);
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

// WORD COUNTER

function countWords() {
  const text = transcript.value.trim();
  const words = text ? text.split(/\s+/).length : 0;

  wordCount.textContent = words;
}

// START TIMER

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

// SPEECH RECOGNITION

function startSpeechRecognition() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    result.textContent =
      "Speech recognition is not supported. You can type your answer manually.";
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
    console.error("Speech recognition error:", event.error);
  };

  try {
    recognition.start();
  } catch (error) {
    console.error("Could not start recognition:", error);
  }
}

// START RECORDING

async function startRecording() {
  if (isRecording) return;

  try {
    audioStream =
      await navigator.mediaDevices.getUserMedia({
        audio: true
      });

    mediaRecorder = new MediaRecorder(audioStream);
    mediaRecorder.start();

    transcript.value = "";
    countWords();

    remainingSeconds = TOTAL_TIME;
    elapsedSeconds = 0;

    sessionSaved = false;
    isAnalyzing = false;
    isRecording = true;

    const oldAnalysis =
      document.getElementById("analysisDetails");

    if (oldAnalysis) oldAnalysis.remove();

    startBtn.disabled = true;
    stopBtn.disabled = false;
    resetBtn.disabled = true;
    analyzeBtn.disabled = true;

    result.textContent = "Recording started...";

    startSpeechRecognition();
    startTimer();

  } catch (error) {
    console.error("Recording error:", error);

    result.textContent =
      "Microphone access unavailable. Check browser permissions.";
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
      console.error("Recognition stop error:", error);
    }
  }

  if (
    mediaRecorder &&
    mediaRecorder.state !== "inactive"
  ) {
    mediaRecorder.stop();
  }

  if (audioStream) {
    audioStream.getTracks().forEach(track => track.stop());
    audioStream = null;
  }

  startBtn.disabled = false;
  stopBtn.disabled = true;
  resetBtn.disabled = false;
  analyzeBtn.disabled = false;

  result.textContent =
    "Recording finished. Analyze your answer.";

  countWords();
}

// SAVE SESSION TO SUPABASE

async function saveSpeakingSession(session) {
  if (sessionSaved) return false;

  if (!client) {
    result.textContent =
      "Supabase connection is unavailable.";
    return false;
  }

  const {
    data: userData,
    error: userError
  } = await client.auth.getUser();

  if (userError || !userData.user) {
    console.error("Authentication error:", userError);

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
    console.error("Saving failed:", error);

    result.textContent =
      "Analysis is ready, but saving failed.";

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
    content === null || content === undefined || content === ""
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

  if (!Array.isArray(items) || items.length === 0) {
    addText(parent, "p", "No suggestions.");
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

// DISPLAY AI ANALYSIS

function displayAIAnalysis(
  feedback,
  originalText,
  words,
  speed
) {
  const oldAnalysis =
    document.getElementById("analysisDetails");

  if (oldAnalysis) oldAnalysis.remove();

  const analysis = document.createElement("div");

  analysis.id = "analysisDetails";
  analysis.className = "analysis-details";

  // TITLE

  addText(analysis, "h2", "AI Speaking Analysis");

  // ORIGINAL TRANSCRIPT

  addText(
    analysis,
    "h3",
    "Original transcript"
  );

  addText(
    analysis,
    "p",
    originalText,
    "transcript-original"
  );

  // CORRECTED TRANSCRIPT

  addText(
    analysis,
    "h3",
    "Corrected transcript"
  );

  addText(
    analysis,
    "p",
    feedback.corrected_transcript ||
      "No punctuation corrections needed.",
    "transcript-corrected"
  );

  // OVERALL SCORE

  addText(
    analysis,
    "h3",
    "Overall score: " +
      feedback.overall_score +
      "/10"
  );

  addText(
    analysis,
    "p",
    feedback.overall_feedback
  );

  // STATISTICS

  addText(analysis, "h3", "Speaking statistics");

  addText(
    analysis,
    "p",
    "Word count: " + words
  );

  addText(
    analysis,
    "p",
    "Speaking time: " + elapsedSeconds + " seconds"
  );

  addText(
    analysis,
    "p",
    "Speaking speed: " +
      (speed === null ? "Not available" : speed + " words/min")
  );

  // FEEDBACK SECTIONS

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

    addText(
      analysis,
      "h3",
      title + " — " + section.score + "/10"
    );

    addText(
      analysis,
      "p",
      section.feedback
    );

    // GRAMMAR CORRECTIONS

    if (
      title === "Grammar" &&
      Array.isArray(section.corrections)
    ) {
      section.corrections.forEach(correction => {
        addText(
          analysis,
          "p",
          "Original: " + correction.original
        );

        addText(
          analysis,
          "p",
          "Corrected: " + correction.corrected
        );

        addText(
          analysis,
          "p",
          "Explanation: " + correction.explanation
        );
      });
    }

    // VOCABULARY SUGGESTIONS

    if (title === "Vocabulary") {
      addList(
        analysis,
        "Vocabulary suggestions",
        section.suggestions
      );
    }

    // ARGUMENT IMPROVEMENTS

    if (title === "Arguments") {
      addList(
        analysis,
        "How to improve your arguments",
        section.improvements
      );
    }
  });

  // STRONGER ARGUMENTS

  addList(
    analysis,
    "Stronger arguments",
    feedback.stronger_arguments
  );

  // IMPROVED ANSWER

  addText(
    analysis,
    "h3",
    "Improved answer"
  );

  addText(
    analysis,
    "p",
    feedback.improved_answer
  );

  // NEXT STEPS

  addList(
    analysis,
    "Your next steps",
    feedback.next_steps
  );

  // PRONUNCIATION NOTE

  addText(
    analysis,
    "p",
    "Pronunciation and intonation are not assessed by this text-based analysis."
  );

  result.parentElement.appendChild(analysis);
}

// AI ANALYSIS

async function analyzeAnswer() {
  if (sessionSaved || isAnalyzing) return;

  const originalText = transcript.value.trim();

  if (!originalText) {
    result.textContent =
      "Please record or type an answer first.";
    return;
  }

  isAnalyzing = true;

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "AI is analyzing...";

  try {
    const words = originalText.split(/\s+/).length;

    const speed = elapsedSeconds > 0
      ? Math.round(words / (elapsedSeconds / 60))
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

    if (!response.ok || !data.success || !data.feedback) {
      throw new Error(
        data.error || "AI analysis failed."
      );
    }

    const feedback = data.feedback;

    // Display both original and corrected text
    displayAIAnalysis(
      feedback,
      originalText,
      words,
      speed
    );

    result.textContent =
      "AI analysis completed. Saving your session...";

    // Save complete feedback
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
      analyzeBtn.textContent = "Try saving again";
    }

  } catch (error) {
    console.error("AI analysis error:", error);

    result.textContent =
      "Error: " + error.message;

    analyzeBtn.textContent =
      "Analyze my answer";

  } finally {
    isAnalyzing = false;
    analyzeBtn.disabled = sessionSaved;
  }
}

// RESET SESSION

function resetSession() {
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

  result.textContent = "";

  const oldAnalysis =
    document.getElementById("analysisDetails");

  if (oldAnalysis) oldAnalysis.remove();

  startBtn.disabled = false;
  stopBtn.disabled = true;
  resetBtn.disabled = false;

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Analyze my answer";
}

// EVENT LISTENERS

startBtn.addEventListener("click", startRecording);
stopBtn.addEventListener("click", stopRecording);
resetBtn.addEventListener("click", resetSession);
analyzeBtn.addEventListener("click", analyzeAnswer);

// INITIAL STATE

stopBtn.disabled = true;
analyzeBtn.disabled = true;

updateTimer();
countWords();
