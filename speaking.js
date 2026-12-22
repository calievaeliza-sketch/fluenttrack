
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

function updateTimer() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  timer.textContent =
    String(minutes).padStart(2, "0") +
    ":" +
    String(seconds).padStart(2, "0");
}

function countWords() {
  const text = transcript.value.trim();
  const words = text ? text.split(/\s+/).length : 0;
  wordCount.textContent = words;
}

function startTimer() {
  clearInterval(timerInterval);

  timerInterval = setInterval(() => {
    if (remainingSeconds <= 0) {
      stopRecording();
      return;
    }

    remainingSeconds--;
    elapsedSeconds++;
    updateTimer();
  }, 1000);
}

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

    startBtn.disabled = true;
    stopBtn.disabled = false;
    resetBtn.disabled = true;
    analyzeBtn.disabled = true;

    result.textContent = "Recording started...";

    const oldAnalysis =
      document.getElementById("analysisDetails");

    if (oldAnalysis) oldAnalysis.remove();

    startSpeechRecognition();
    startTimer();

  } catch (error) {
    console.error("Recording error:", error);

    result.textContent =
      "Microphone access unavailable. Check browser permissions.";
  }
}

function stopRecording() {
  if (!isRecording) return;

  isRecording = false;
  clearInterval(timerInterval);

  if (recognition) {
    try {
      recognition.stop();
    } catch (error) {
      console.error(error);
    }
  }

  if (mediaRecorder && mediaRecorder.state !== "inactive") {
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

async function saveSpeakingSession(session) {
  if (sessionSaved) return false;

  if (!client) {
    result.textContent = "Supabase connection is unavailable.";
    return false;
  }

  const {
    data: userData,
    error: userError
  } = await client.auth.getUser();

  if (userError || !userData.user) {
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
      "AI analysis is ready, but saving failed.";
    return false;
  }

  sessionSaved = true;
  return true;
}

function addText(parent, tag, content) {
  const element = document.createElement(tag);
  element.textContent = content || "No feedback provided.";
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

function displayAIAnalysis(feedback, words, speed) {
  const oldAnalysis =
    document.getElementById("analysisDetails");

  if (oldAnalysis) oldAnalysis.remove();

  const analysis = document.createElement("div");
  analysis.id = "analysisDetails";
  analysis.className = "analysis-details";

  addText(analysis, "h2", "AI Speaking Analysis");

  addText(
    analysis,
    "h3",
    "Overall score: " +
      (feedback.overall_score ?? "N/A") +
      "/10"
  );

  addText(
    analysis,
    "p",
    feedback.overall_feedback
  );

  addText(analysis, "h3", "Speaking statistics");
  addText(analysis, "p", "Word count: " + words);
  addText(
    analysis,
    "p",
    "Speaking time: " + elapsedSeconds + " seconds"
  );
  addText(
    analysis,
    "p",
    "Estimated speed: " +
      (speed === null ? "N/A" : speed + " words/min")
  );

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
      title + " — " + (section.score ?? "N/A") + "/10"
    );

    addText(analysis, "p", section.feedback);

    if (title === "Grammar" && Array.isArray(section.corrections)) {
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

    if (title === "Vocabulary") {
      addList(
        analysis,
        "Vocabulary suggestions",
        section.suggestions
      );
    }

    if (title === "Arguments") {
      addList(
        analysis,
        "How to improve your arguments",
        section.improvements
      );
    }
  });

  addList(
    analysis,
    "Stronger arguments",
    feedback.stronger_arguments
  );

  addText(analysis, "h3", "Improved answer");
  addText(analysis, "p", feedback.improved_answer);

  addList(
    analysis,
    "Your next steps",
    feedback.next_steps
  );

  addText(
    analysis,
    "p",
    "Pronunciation and intonation are not assessed by this text-based analysis."
  );

  result.parentElement.appendChild(analysis);
}

async function analyzeAnswer() {
  if (sessionSaved || isAnalyzing) return;

  const text = transcript.value.trim();

  if (!text) {
    result.textContent =
      "Please record or type an answer first.";
    return;
  }

  isAnalyzing = true;
  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "AI is analyzing...";

  try {
    const words = text.split(/\s+/).length;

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
        transcript: text,
        topic: TOPIC,
        duration_seconds: elapsedSeconds
      })
    });

    const data = await response.json();

    if (!response.ok || !data.success || !data.feedback) {
      throw new Error(
        data.error || "AI analysis failed. Please try again."
      );
    }

    const feedback = data.feedback;

    displayAIAnalysis(feedback, words, speed);

    result.textContent = "AI analysis completed. Saving your session...";

    const saved = await saveSpeakingSession({
      topic: TOPIC,
      transcript: text,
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

    analyzeBtn.textContent = "Analyze my answer";
  } finally {
    isAnalyzing = false;
    analyzeBtn.disabled = sessionSaved;
  }
}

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

startBtn.addEventListener("click", startRecording);
stopBtn.addEventListener("click", stopRecording);
resetBtn.addEventListener("click", resetSession);
analyzeBtn.addEventListener("click", analyzeAnswer);

stopBtn.disabled = true;
analyzeBtn.disabled = true;

updateTimer();
countWords();
