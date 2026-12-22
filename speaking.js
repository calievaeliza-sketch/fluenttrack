
const client = window.supabaseClient;

// Elements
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

// Timer display
function updateTimer() {
  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;

  timer.textContent =
    String(minutes).padStart(2, "0") +
    ":" +
    String(seconds).padStart(2, "0");
}

// Word counter
function countWords() {
  const text = transcript.value.trim();
  const words = text ? text.split(/\s+/).length : 0;
  wordCount.textContent = words;
}

// Timer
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

// Speech recognition
function startSpeechRecognition() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    result.textContent =
      "Speech recognition is not supported in this browser. You can type your answer manually.";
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
    console.error("Could not start speech recognition:", error);
  }
}

// Start recording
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

    startSpeechRecognition();
    startTimer();

  } catch (error) {
    console.error("Recording error:", error);
    result.textContent =
      "Microphone access was unavailable. Please check your browser permissions.";
  }
}

// Stop recording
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

// Save session to Supabase
async function saveSpeakingSession(session) {
  if (sessionSaved) {
    console.log("This session has already been saved.");
    return false;
  }

  if (!client) {
    console.error("Supabase client not found.");
    result.textContent = "Supabase connection is unavailable.";
    return false;
  }

  const {
    data: userData,
    error: userError
  } = await client.auth.getUser();

  if (userError || !userData.user) {
    console.error("User authentication error:", userError);
    result.textContent = "Please log in before saving your session.";
    return false;
  }

  const { error } = await client
    .from("speaking_sessions")
    .insert({
      user_id: userData.user.id,
      ...session
    });

  if (error) {
    console.error("Saving session failed:", error);
    result.textContent =
      "Analysis is ready, but saving failed. Please try again.";
    return false;
  }

  sessionSaved = true;
  console.log("Speaking session saved!");

  return true;
}

// Analyze answer
async function analyzeAnswer() {
  if (sessionSaved || isAnalyzing) {
    return;
  }

  const text = transcript.value.trim();

  if (!text) {
    result.textContent =
      "Please record or type an answer first.";
    return;
  }

  isAnalyzing = true;
  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Analyzing...";

  try {
    const words = text.split(/\s+/).length;

    const speed = elapsedSeconds > 0
      ? Math.round(words / (elapsedSeconds / 60))
      : null;

    const lowerText = text.toLowerCase();

    const linkingWords = [
      "however",
      "moreover",
      "furthermore",
      "therefore",
      "because",
      "although",
      "for example",
      "for instance",
      "in addition",
      "on the other hand",
      "as a result"
    ];

    const foundLinkingWords =
      linkingWords.filter(word =>
        lowerText.includes(word)
      );

    const opinion = [
      "i think",
      "in my opinion",
      "i believe",
      "from my perspective"
    ].some(phrase => lowerText.includes(phrase));

    const reasons = [
      "because",
      "one reason",
      "firstly",
      "first of all",
      "secondly",
      "another reason"
    ].some(phrase => lowerText.includes(phrase));

    const examples = [
      "for example",
      "for instance",
      "such as",
      "to illustrate"
    ].some(phrase => lowerText.includes(phrase));

    const conclusion = [
      "in conclusion",
      "to sum up",
      "overall",
      "to conclude",
      "all in all"
    ].some(phrase => lowerText.includes(phrase));

    const structure = [
      ["Opinion", opinion],
      ["Arguments", reasons],
      ["Examples", examples],
      ["Conclusion", conclusion]
    ];

    const completedParts =
      structure.filter(item => item[1]).length;

    const oldAnalysis =
      document.getElementById("analysisDetails");

    if (oldAnalysis) oldAnalysis.remove();

    const analysis = document.createElement("div");
    analysis.id = "analysisDetails";
    analysis.className = "analysis-details";

    function addMetric(label, value) {
      const item = document.createElement("div");
      item.className = "analysis-metric";

      const heading = document.createElement("span");
      heading.textContent = label;

      const data = document.createElement("strong");
      data.textContent = value;

      item.append(heading, data);
      analysis.appendChild(item);
    }

    addMetric("Word count", words);
    addMetric("Speaking time", elapsedSeconds + " sec");
    addMetric(
      "Speaking speed",
      speed === null ? "Not available" : speed + " words/min"
    );
    addMetric("Linking expressions", foundLinkingWords.length);
    addMetric("Answer structure", completedParts + "/4 parts");

    const structureTitle = document.createElement("h3");
    structureTitle.textContent = "Your answer structure";
    analysis.appendChild(structureTitle);

    structure.forEach(([label, completed]) => {
      const line = document.createElement("p");

      line.textContent =
        (completed ? "✓ " : "○ ") +
        label +
        ": " +
        (completed ? "Detected" : "Not detected");

      analysis.appendChild(line);
    });

    const linkingTitle = document.createElement("h3");
    linkingTitle.textContent = "Linking expressions";
    analysis.appendChild(linkingTitle);

    const linkingText = document.createElement("p");

    linkingText.textContent =
      foundLinkingWords.length
        ? foundLinkingWords.join(", ")
        : "No common linking expressions detected.";

    analysis.appendChild(linkingText);

    const note = document.createElement("p");
    note.textContent =
      "This is a basic text-based check. It does not assess grammar accuracy, argument quality, pronunciation or intonation.";

    analysis.appendChild(note);

    result.parentElement.appendChild(analysis);

    const saved = await saveSpeakingSession({
      topic: TOPIC,
      transcript: text,
      duration_seconds: elapsedSeconds,
      score: completedParts,
      feedback: {
        word_count: words,
        speaking_speed: speed,
        linking_expressions: foundLinkingWords,
        structure: {
          opinion,
          reasons,
          examples,
          conclusion
        }
      }
    });

    if (saved) {
      result.textContent =
        "Your analysis is ready. Session saved successfully!";
      analyzeBtn.textContent = "Session saved";
    } else {
      analyzeBtn.textContent = "Try saving again";
    }

  } catch (error) {
    console.error("Analysis error:", error);
    result.textContent =
      "Something went wrong during analysis. Please try again.";
    analyzeBtn.textContent = "Analyze my answer";
  } finally {
    isAnalyzing = false;
    analyzeBtn.disabled = sessionSaved;
  }
}

// Reset session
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

// Event listeners
startBtn.addEventListener("click", startRecording);
stopBtn.addEventListener("click", stopRecording);
resetBtn.addEventListener("click", resetSession);
analyzeBtn.addEventListener("click", analyzeAnswer);

// Initial state
stopBtn.disabled = true;
analyzeBtn.disabled = true;

updateTimer();
countWords();
