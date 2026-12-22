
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
let audioChunks = [];
let recognition = null;
let recording = false;
let finalTranscript = "";
let sessionStarted = false;

function updateTimer() {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  timerDisplay.textContent =
    String(minutes).padStart(2, "0") +
    ":" +
    String(remainingSeconds).padStart(2, "0");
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
      updateTimer();
    } else {
      stopRecording();
      clearInterval(timer);
      timer = null;
      statusDisplay.textContent = "Time completed";
    }
  }, 1000);
}

function setupSpeechRecognition() {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    statusDisplay.textContent = "Transcription unavailable";
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onresult = (event) => {
    let temporaryTranscript = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0].transcript;

      if (event.results[i].isFinal) {
        finalTranscript += text + " ";
      } else {
        temporaryTranscript += text;
      }
    }

    transcript.value = finalTranscript + temporaryTranscript;
    countWords();
  };

  recognition.onerror = () => {
    statusDisplay.textContent = "Transcription issue";
  };
}

async function startRecording() {
  if (recording) return;

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true
    });

    audioChunks = [];

    mediaRecorder = new MediaRecorder(stream);

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      stream.getTracks().forEach(track => track.stop());
    };

    mediaRecorder.start();

    setupSpeechRecognition();

    if (recognition) {
      try {
        recognition.start();
      } catch (error) {
        console.log("Speech recognition could not start:", error);
      }
    }

    recording = true;
    sessionStarted = true;

    startBtn.disabled = true;
    stopBtn.disabled = false;

    statusDisplay.textContent = "Recording";
    result.textContent = "Your speaking session is in progress.";

    startCountdown();

  } catch (error) {
    statusDisplay.textContent = "Microphone unavailable";
    result.textContent =
      "Please allow microphone access in your browser and try again.";
  }
}

function stopRecording() {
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
  }

  startBtn.disabled = false;
  stopBtn.disabled = true;

  statusDisplay.textContent = "Completed";

  const words = transcript.value.trim()
    ? transcript.value.trim().split(/\s+/).length
    : 0;

  result.textContent =
    `Session completed. You spoke ${words} words. ` +
    `Time used: ${120 - seconds} seconds.`;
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

  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }

  seconds = 120;
  recording = false;
  sessionStarted = false;
  finalTranscript = "";

  transcript.value = "";
  audioChunks = [];

  updateTimer();
  countWords();

  startBtn.disabled = false;
  stopBtn.disabled = true;

  statusDisplay.textContent = "Ready";
  result.textContent =
    "Complete your speaking session to see your results.";
}

startBtn.addEventListener("click", startRecording);
stopBtn.addEventListener("click", stopRecording);
resetBtn.addEventListener("click", resetSession);

updateTimer();
countWords();
