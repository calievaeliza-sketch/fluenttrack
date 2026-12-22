
const timerDisplay = document.getElementById("timer");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const resetBtn = document.getElementById("resetBtn");
const statusDisplay = document.getElementById("status");
const transcript = document.getElementById("transcript");
const wordCount = document.getElementById("wordCount");
const result = document.getElementById("result");

let seconds = 120;
let timer = null;
let mediaRecorder = null;
let recognition = null;
let stream = null;
let recording = false;
let finalTranscript = "";
let elapsedSeconds = 0;

// Create analysis button
const analyzeBtn = document.createElement("button");
analyzeBtn.textContent = "Analyze my answer";
analyzeBtn.className = "primary-btn";
analyzeBtn.style.marginTop = "15px";

transcript.parentElement.appendChild(analyzeBtn);

function updateTimer() {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  timerDisplay.textContent =
    String(minutes).padStart(2, "0") +
    ":" +
    String(remaining).padStart(2, "0");
}

function countWords() {
  const text = transcript.value.trim();
  const words = text ? text.split(/\s+/).length : 0;

  wordCount.textContent = `${words} words`;
}

transcript.addEventListener("input", countWords);

function startCountdown() {
  if (timer) return;

  timer = setInterval(() => {
    if (seconds > 0) {
      seconds--;
      elapsedSeconds++;
      updateTimer();
    } else {
      stopRecording(true);
    }
  }, 1000);
}

function setupSpeechRecognition() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    statusDisplay.textContent = "Transcription unavailable";
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let temporaryText = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0].transcript;

      if (event.results[i].isFinal) {
        finalTranscript += text + " ";
      } else {
        temporaryText += text;
      }
    }

    transcript.value = finalTranscript + temporaryText;
    countWords();
  };

  recognition.onerror = () => {
    statusDisplay.textContent = "Transcription issue";
  };
}

async function startRecording() {
  if (recording) return;

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    finalTranscript = transcript.value.trim();

    if (finalTranscript) {
      finalTranscript += " ";
    }

    mediaRecorder = new MediaRecorder(stream);

    mediaRecorder.onstop = () => {
      stream.getTracks().forEach(track => track.stop());
      stream = null;
    };

    mediaRecorder.start();

    setupSpeechRecognition();

    if (recognition) {
      try {
        recognition.start();
      } catch (error) {
        console.log("Recognition could not start:", error);
      }
    }

    recording = true;

    startBtn.disabled = true;
    stopBtn.disabled = false;

    statusDisplay.textContent = "Recording";
    result.textContent = "Your session is in progress.";

    startCountdown();

  } catch (error) {
    statusDisplay.textContent = "Microphone unavailable";
    result.textContent =
      "Please allow microphone access and try again.";
  }
}

function stopRecording(timeCompleted = false) {
  if (!recording) return;

  recording = false;

  if (timer) {
    clearInterval(timer);
    timer = null;
  }

  if (recognition) {
    try {
      recognition.stop();
    } catch (error) {
      console.log("Recognition already stopped.");
    }
  }

  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  } else if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  startBtn.disabled = false;
  stopBtn.disabled = true;

  statusDisplay.textContent = timeCompleted
    ? "Time completed"
    : "Completed";

  analyzeAnswer();
}

function analyzeAnswer() {
  const text = transcript.value.trim();
  const lowerText = text.toLowerCase();

  const words = text ? text.split(/\s+/).length : 0;

  const minutes = elapsedSeconds / 60;

  const speed = minutes > 0
    ? Math.round(words / minutes)
    : null;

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

  const foundLinkingWords = linkingWords.filter(word =>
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

  const completedParts = structure.filter(item => item[1]).length;

  result.textContent = "Your speaking analysis is ready.";
  saveSpeakingSession({
  topic: "Should students have homework every day?",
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

  const oldAnalysis = document.getElementById("analysisDetails");

  if (oldAnalysis) {
    oldAnalysis.remove();
  }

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
  addMetric("Speaking time", `${elapsedSeconds} sec`);
  addMetric(
    "Speaking speed",
    speed === null ? "Not available" : `${speed} words/min`
  );
  addMetric(
    "Linking expressions",
    foundLinkingWords.length
  );
  addMetric(
    "Answer structure",
    `${completedParts}/4 parts`
  );

  const structureTitle = document.createElement("h3");
  structureTitle.textContent = "Your answer structure";
  analysis.appendChild(structureTitle);

  structure.forEach(([label, completed]) => {
    const line = document.createElement("p");

    line.textContent =
      `${completed ? "✓" : "○"} ${label}: ` +
      (completed ? "Detected" : "Not detected");

    line.className = completed ? "analysis-good" : "analysis-missing";
    analysis.appendChild(line);
  });

  const linkingTitle = document.createElement("h3");
  linkingTitle.textContent = "Linking expressions";
  analysis.appendChild(linkingTitle);

  const linkingText = document.createElement("p");

  linkingText.textContent = foundLinkingWords.length
    ? foundLinkingWords.join(", ")
    : "No common linking expressions detected.";

  analysis.appendChild(linkingText);

  const note = document.createElement("p");
  note.className = "analysis-note";
  note.textContent =
    "This is an automatic text-based check. It does not assess " +
    "pronunciation, grammar accuracy or the quality of your arguments.";

  analysis.appendChild(note);

  result.parentElement.appendChild(analysis);
}

function resetSession() {
  if (recording) {
    stopRecording();
  }

  if (timer) {
    clearInterval(timer);
    timer = null;
  }

  if (recognition) {
    try {
      recognition.stop();
    } catch (error) {
      console.log("Recognition already stopped.");
    }
  }

  if (stream) {
    stream.getTracks().forEach(track => track.stop());
    stream = null;
  }

  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }

  seconds = 120;
  elapsedSeconds = 0;
  recording = false;
  finalTranscript = "";

  transcript.value = "";

  const oldAnalysis = document.getElementById("analysisDetails");
  if (oldAnalysis) oldAnalysis.remove();

  updateTimer();
  countWords();

  startBtn.disabled = false;
  stopBtn.disabled = true;

  statusDisplay.textContent = "Ready";
  result.textContent =
    "Complete your speaking session to see your results.";
}

startBtn.addEventListener("click", startRecording);
stopBtn.addEventListener("click", () => stopRecording());
resetBtn.addEventListener("click", resetSession);
analyzeBtn.addEventListener("click", analyzeAnswer);

updateTimer();
countWords();
async function saveSpeakingSession(session) {
  const client = window.supabaseClient;

  if (!client) {
    console.error("Supabase client not found.");
    return;
  }

  const { data: userData, error: userError } =
    await client.auth.getUser();

  if (userError || !userData.user) {
    console.error("User not authenticated.");
    return;
  }

  const { error } = await client
    .from("speaking_sessions")
    .insert({
      user_id: userData.user.id,
      ...session
    });

  if (error) {
    console.error("Saving session failed:", error);
  } else {
    console.log("Speaking session saved!");
  }
}
