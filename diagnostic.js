const client = window.supabaseClient;

const AI_URL = "https://fluenttrack-ai.calievaeliza.workers.dev/";

const questions = [
  // GRAMMAR — 6 questions
  {
    id: "g1",
    section: "Grammar",
    question: "She _____ to school every day.",
    options: ["go", "goes", "going", "gone"],
    answer: 1
  },
  {
    id: "g2",
    section: "Grammar",
    question: "If I _____ more time, I would learn another language.",
    options: ["have", "will have", "had", "would have"],
    answer: 2
  },
  {
    id: "g3",
    section: "Grammar",
    question: "By the time we arrived, the film _____.",
    options: [
      "already started",
      "has already started",
      "had already started",
      "was already starting"
    ],
    answer: 2
  },
  {
    id: "g4",
    section: "Grammar",
    question: "Not only _____ the exam, but she also received the highest score.",
    options: [
      "she passed",
      "did she pass",
      "she had passed",
      "passed she"
    ],
    answer: 1
  },
  {
    id: "g5",
    section: "Grammar",
    question: "The report _____ by the time the manager arrives tomorrow.",
    options: [
      "will complete",
      "will have completed",
      "will have been completed",
      "has been completing"
    ],
    answer: 2
  },
  {
    id: "g6",
    section: "Grammar",
    question: "I wish I _____ so much time on that project yesterday.",
    options: [
      "didn't waste",
      "haven't wasted",
      "wouldn't waste",
      "hadn't wasted"
    ],
    answer: 3
  },

  // VOCABULARY — 6 questions
  {
    id: "v1",
    section: "Vocabulary",
    question: "Choose the closest meaning of 'reliable'.",
    options: [
      "Difficult to understand",
      "Able to be trusted",
      "Extremely expensive",
      "Likely to change"
    ],
    answer: 1
  },
  {
    id: "v2",
    section: "Vocabulary",
    question: "The company needs to _____ its resources more effectively.",
    options: [
      "allocate",
      "hesitate",
      "persuade",
      "interpret"
    ],
    answer: 0
  },
  {
    id: "v3",
    section: "Vocabulary",
    question: "Which word means 'to make something less severe'?",
    options: [
      "intensify",
      "complicate",
      "mitigate",
      "undermine"
    ],
    answer: 2
  },
  {
    id: "v4",
    section: "Vocabulary",
    question: "Her explanation was so _____ that nobody misunderstood the instructions.",
    options: [
      "ambiguous",
      "coherent",
      "reluctant",
      "redundant"
    ],
    answer: 1
  },
  {
    id: "v5",
    section: "Vocabulary",
    question: "The new policy may have serious _____ for small businesses.",
    options: [
      "implications",
      "permissions",
      "intentions",
      "assumptions"
    ],
    answer: 0
  },
  {
    id: "v6",
    section: "Vocabulary",
    question: "Choose the best word: The evidence was not _____ enough to support the conclusion.",
    options: [
      "substantial",
      "temporary",
      "conventional",
      "reluctant"
    ],
    answer: 0
  },

  // READING — 6 questions
  {
    id: "r1",
    section: "Reading",
    passage:
      "Many students believe that studying for long hours is the best way to achieve good results. However, research suggests that short, focused study sessions with regular breaks can improve concentration and memory. The quality of study is often more important than the number of hours spent studying.",
    question: "What is the main idea of the passage?",
    options: [
      "Students should study for as many hours as possible.",
      "Study quality can matter more than study duration.",
      "Taking breaks prevents students from learning.",
      "Memory is unrelated to concentration."
    ],
    answer: 1
  },
  {
    id: "r2",
    section: "Reading",
    passage:
      "Many students believe that studying for long hours is the best way to achieve good results. However, research suggests that short, focused study sessions with regular breaks can improve concentration and memory. The quality of study is often more important than the number of hours spent studying.",
    question: "According to the passage, what can regular breaks improve?",
    options: [
      "Concentration and memory",
      "The number of school subjects",
      "The length of examinations",
      "The difficulty of assignments"
    ],
    answer: 0
  },
  {
    id: "r3",
    section: "Reading",
    passage:
      "Urban green spaces provide more than visual beauty. Parks and gardens can reduce the effects of heat, support biodiversity and create opportunities for social interaction. Nevertheless, their benefits are not always distributed equally, as some neighbourhoods have far less access to green areas than others.",
    question: "Which benefit of green spaces is NOT mentioned?",
    options: [
      "Reducing the effects of heat",
      "Supporting biodiversity",
      "Creating opportunities for social interaction",
      "Increasing public transport availability"
    ],
    answer: 3
  },
  {
    id: "r4",
    section: "Reading",
    passage:
      "Urban green spaces provide more than visual beauty. Parks and gardens can reduce the effects of heat, support biodiversity and create opportunities for social interaction. Nevertheless, their benefits are not always distributed equally, as some neighbourhoods have far less access to green areas than others.",
    question: "What problem does the writer highlight?",
    options: [
      "Parks are too expensive to maintain.",
      "Some neighbourhoods have less access to green spaces.",
      "Green spaces reduce biodiversity.",
      "People no longer use public gardens."
    ],
    answer: 1
  },
  {
    id: "r5",
    section: "Reading",
    passage:
      "The rapid development of artificial intelligence has encouraged schools to reconsider traditional assessment methods. Although automated tools can provide immediate feedback, they cannot always evaluate creativity, context or the reasoning behind a student's answer. For this reason, educators are increasingly exploring ways to combine technology with human judgement.",
    question: "What is the writer's main concern about automated assessment?",
    options: [
      "It is always slower than human assessment.",
      "It cannot be used in schools.",
      "It may fail to recognise some complex aspects of learning.",
      "It makes feedback completely unnecessary."
    ],
    answer: 2
  },
  {
    id: "r6",
    section: "Reading",
    passage:
      "The rapid development of artificial intelligence has encouraged schools to reconsider traditional assessment methods. Although automated tools can provide immediate feedback, they cannot always evaluate creativity, context or the reasoning behind a student's answer. For this reason, educators are increasingly exploring ways to combine technology with human judgement.",
    question: "What does the writer suggest educators should do?",
    options: [
      "Replace all teachers with automated systems.",
      "Stop using technology in education.",
      "Use only traditional examinations.",
      "Combine technological tools with human judgement."
    ],
    answer: 3
  }
];

const intro = document.getElementById("intro");
const testSection = document.getElementById("testSection");
const speakingSection = document.getElementById("speakingSection");
const loadingSection = document.getElementById("loadingSection");
const resultsSection = document.getElementById("resultsSection");

const beginBtn = document.getElementById("beginBtn");
const previousBtn = document.getElementById("previousBtn");
const nextBtn = document.getElementById("nextBtn");

const questionCounter = document.getElementById("questionCounter");
const questionNumber = document.getElementById("questionNumber");
const sectionLabel = document.getElementById("sectionLabel");
const questionText = document.getElementById("questionText");
const optionsContainer = document.getElementById("options");

const progressFill = document.getElementById("progressFill");
const progressPercent = document.getElementById("progressPercent");

const startSpeakingBtn = document.getElementById("startSpeakingBtn");
const stopSpeakingBtn = document.getElementById("stopSpeakingBtn");
const finishDiagnosticBtn = document.getElementById("finishDiagnosticBtn");
const speakingTranscript = document.getElementById("speakingTranscript");
const speakingStatus = document.getElementById("recordingStatus");
const speakingTime = document.getElementById("recordingTime");
const speakingError = document.getElementById("speakingError");

let currentQuestion = 0;
let userAnswers = {};

let currentUser = null;
let recognition = null;
let finalTranscript = "";
let speakingStarted = false;
let speakingStartTime = null;
let speakingInterval = null;
let speakingDuration = 0;

const TOTAL_QUESTIONS = questions.length;
const MAX_SPEAKING_SECONDS = 120;

// --------------------------------------------------
// AUTHENTICATION
// --------------------------------------------------

async function checkUser() {
  if (!client) {
    alert("Supabase is not configured. Please check supabase.js.");
    return false;
  }

  const { data, error } = await client.auth.getUser();

  if (error || !data.user) {
    window.location.href = "auth.html";
    return false;
  }

  currentUser = data.user;
  return true;
}

// --------------------------------------------------
// START TEST
// --------------------------------------------------

beginBtn.addEventListener("click", async () => {
  beginBtn.disabled = true;
  beginBtn.textContent = "Loading...";

  const authenticated = await checkUser();

  if (!authenticated) {
    beginBtn.disabled = false;
    beginBtn.textContent = "Start diagnostic test";
    return;
  }

  intro.classList.add("hidden");
  testSection.classList.remove("hidden");

  currentQuestion = 0;
  userAnswers = {};

  renderQuestion();
});

// --------------------------------------------------
// QUESTION RENDERING
// --------------------------------------------------

function renderQuestion() {
  const question = questions[currentQuestion];

  questionCounter.textContent =
    `Question ${currentQuestion + 1} of ${TOTAL_QUESTIONS}`;

  questionNumber.textContent =
    `QUESTION ${String(currentQuestion + 1).padStart(2, "0")}`;

  sectionLabel.textContent = question.section.toUpperCase();
  questionText.textContent = question.question;

  const percent = Math.round(
    (currentQuestion / TOTAL_QUESTIONS) * 100
  );

  progressFill.style.width = `${percent}%`;
  progressPercent.textContent = `${percent}%`;

  optionsContainer.innerHTML = "";

  const existingPassage = document.getElementById("readingPassage");

  if (existingPassage) {
    existingPassage.remove();
  }

  if (question.passage) {
    const passage = document.createElement("div");
    passage.id = "readingPassage";
    passage.style.cssText = `
      background:#f8fafd;
      border:1px solid #e7ebf0;
      border-radius:10px;
      padding:17px;
      margin-bottom:20px;
      color:#657386;
      font-size:13px;
      line-height:1.8;
    `;

    passage.textContent = question.passage;
    questionText.before(passage);
  }

  question.options.forEach((optionText, index) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "option";

    if (userAnswers[question.id] === index) {
      button.classList.add("selected");
    }

    const letter = document.createElement("span");
    letter.className = "option-letter";
    letter.textContent = String.fromCharCode(65 + index);

    const label = document.createElement("span");
    label.textContent = optionText;

    button.append(letter, label);

    button.addEventListener("click", () => {
      userAnswers[question.id] = index;

      document.querySelectorAll(".option").forEach(item => {
        item.classList.remove("selected");
      });

      button.classList.add("selected");
      nextBtn.disabled = false;
    });

    optionsContainer.appendChild(button);
  });

  previousBtn.disabled = currentQuestion === 0;

  nextBtn.textContent =
    currentQuestion === TOTAL_QUESTIONS - 1
      ? "Continue to speaking →"
      : "Next question →";

  nextBtn.disabled = userAnswers[question.id] === undefined;
}

// --------------------------------------------------
// NAVIGATION
// --------------------------------------------------

nextBtn.addEventListener("click", () => {
  const question = questions[currentQuestion];

  if (userAnswers[question.id] === undefined) {
    return;
  }

  if (currentQuestion < TOTAL_QUESTIONS - 1) {
    currentQuestion++;
    renderQuestion();
    return;
  }

  progressFill.style.width = "100%";
  progressPercent.textContent = "100%";

  testSection.classList.add("hidden");
  speakingSection.classList.remove("hidden");

  window.scrollTo({ top: 0, behavior: "smooth" });
});

previousBtn.addEventListener("click", () => {
  if (currentQuestion > 0) {
    currentQuestion--;
    renderQuestion();
  }
});

// --------------------------------------------------
// SPEAKING RECOGNITION
// --------------------------------------------------

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(remainingSeconds).padStart(2, "0")
  );
}

function stopSpeakingTimer() {
  if (speakingInterval) {
    clearInterval(speakingInterval);
    speakingInterval = null;
  }
}

function stopSpeakingRecognition() {
  if (recognition) {
    try {
      recognition.stop();
    } catch (error) {
      console.log("Recognition already stopped.");
    }
  }

  recognition = null;
}

function finishRecording() {
  if (!speakingStarted) return;

  speakingStarted = false;

  stopSpeakingTimer();
  stopSpeakingRecognition();

  if (speakingStartTime) {
    speakingDuration = Math.min(
      MAX_SPEAKING_SECONDS,
      Math.floor((Date.now() - speakingStartTime) / 1000)
    );
  }

  speakingStatus.textContent = "Speaking completed";
  startSpeakingBtn.classList.remove("hidden");
  startSpeakingBtn.textContent = "Record again";
  stopSpeakingBtn.classList.add("hidden");

  speakingTime.textContent = formatTime(speakingDuration);
}

startSpeakingBtn.addEventListener("click", () => {
  speakingError.textContent = "";
  finalTranscript = speakingTranscript.value.trim();

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    speakingStatus.textContent =
      "Speech recognition is unavailable. You can type your answer below.";
    return;
  }

  speakingTranscript.value = "";
  finalTranscript = "";
  speakingDuration = 0;
  speakingStartTime = Date.now();
  speakingStarted = true;

  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onstart = () => {
    speakingStatus.textContent = "Listening... Speak naturally.";
  };

  recognition.onresult = event => {
    let interimTranscript = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const text = event.results[i][0].transcript;

      if (event.results[i].isFinal) {
        finalTranscript += text + " ";
      } else {
        interimTranscript += text;
      }
    }

    speakingTranscript.value =
      (finalTranscript + interimTranscript).trim();
  };

  recognition.onerror = event => {
    speakingStatus.textContent =
      "Speech recognition issue: " + event.error +
      ". You can type your answer instead.";
  };

  recognition.onend = () => {
    if (speakingStarted) {
      try {
        recognition.start();
      } catch (error) {
        console.log("Recognition restart unavailable.");
      }
    }
  };

  try {
    recognition.start();
  } catch (error) {
    speakingStarted = false;
    speakingStatus.textContent =
      "Could not start speech recognition. Please type your answer.";
    return;
  }

  startSpeakingBtn.classList.add("hidden");
  stopSpeakingBtn.classList.remove("hidden");

  speakingInterval = setInterval(() => {
    const elapsed = Math.floor(
      (Date.now() - speakingStartTime) / 1000
    );

    speakingTime.textContent = formatTime(elapsed);

    if (elapsed >= MAX_SPEAKING_SECONDS) {
      finishRecording();
    }
  }, 1000);
});

stopSpeakingBtn.addEventListener("click", finishRecording);

// --------------------------------------------------
// CALCULATE OBJECTIVE SCORES
// --------------------------------------------------

function calculateSectionScore(sectionName) {
  const sectionQuestions = questions.filter(
    question => question.section === sectionName
  );

  let correct = 0;

  sectionQuestions.forEach(question => {
    if (userAnswers[question.id] === question.answer) {
      correct++;
    }
  });

  return Math.round(
    (correct / sectionQuestions.length) * 100
  );
}

function calculateObjectiveScore() {
  let correct = 0;

  questions.forEach(question => {
    if (userAnswers[question.id] === question.answer) {
      correct++;
    }
  });

  return Math.round((correct / TOTAL_QUESTIONS) * 100);
}

// --------------------------------------------------
// CEFR ESTIMATION
// --------------------------------------------------

function estimateLevel(score) {
  if (score < 25) return "A1";
  if (score < 40) return "A2";
  if (score < 55) return "B1";
  if (score < 70) return "B2";
  if (score < 85) return "C1";
  return "C2";
}

function getLevelDescription(level) {
  const descriptions = {
    A1: "You are at the beginner stage. Focus on basic grammar, everyday vocabulary and simple communication.",
    A2: "You can understand and use basic English. Your next goal is to become more confident with everyday communication.",
    B1: "You have an intermediate foundation. Work on more complex grammar, vocabulary and expressing your ideas clearly.",
    B2: "You have an upper-intermediate foundation. Focus on precision, complex language and developing detailed arguments.",
    C1: "You demonstrate advanced English skills. Continue improving accuracy, flexibility and nuanced expression.",
    C2: "Your results indicate a very advanced level. Continue developing precision and confidence across different contexts."
  };

  return descriptions[level];
}

// --------------------------------------------------
// RECOMMENDATIONS
// --------------------------------------------------

function createRecommendations(scores) {
  const recommendations = [];

  const skillAdvice = [
    {
      name: "Grammar",
      score: scores.grammar,
      advice: "Review grammar structures and practise using them in context."
    },
    {
      name: "Vocabulary",
      score: scores.vocabulary,
      advice: "Build your vocabulary through collocations, word formation and contextual practice."
    },
    {
      name: "Reading",
      score: scores.reading,
      advice: "Practise identifying main ideas, implied meaning and specific information."
    },
    {
      name: "Speaking",
      score: scores.speaking,
      advice: "Practise giving longer answers, supporting opinions and using examples."
    }
  ];

  skillAdvice
    .sort((a, b) => a.score - b.score)
    .slice(0, 2)
    .forEach(skill => {
      recommendations.push(
        `${skill.name}: ${skill.advice}`
      );
    });

  recommendations.push(
    "Complete regular practice sessions and take another assessment after further study."
  );

  return recommendations;
}

// --------------------------------------------------
// AI SPEAKING ANALYSIS
// --------------------------------------------------

async function analyseSpeaking(transcript) {
  const response = await fetch(AI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      transcript,
      topic: "Diagnostic speaking assessment: Learning and personal development",
      duration_seconds: speakingDuration
    })
  });

  if (!response.ok) {
    throw new Error(
      "The AI service could not analyse your answer. Please try again."
    );
  }

  const result = await response.json();

  if (result.error) {
    throw new Error(result.error);
  }

  const score = Number(
    result.overall_score ??
    result.fluency?.score
  );

  if (!Number.isFinite(score)) {
    throw new Error("The AI returned an invalid speaking score.");
  }

  return {
    score: Math.max(0, Math.min(100, Math.round(score))),
    feedback: result
  };
}

// --------------------------------------------------
// SAVE RESULTS
// --------------------------------------------------

async function saveDiagnosticResults(data) {
  const { error } = await client
    .from("diagnostic_results")
    .insert({
      user_id: currentUser.id,
      overall_score: data.overall,
      grammar_score: data.grammar,
      vocabulary_score: data.vocabulary,
      reading_score: data.reading,
      speaking_score: data.speaking,
      estimated_level: data.level,
      transcript: data.transcript,
      answers: userAnswers,
      recommendations: data.recommendations
    });

  if (error) {
    throw new Error(
      "Your results could not be saved: " + error.message
    );
  }

  // Update the current level if a user_goals record already exists.
  const { error: goalError } = await client
    .from("user_goals")
    .update({
      current_level: data.level,
      updated_at: new Date().toISOString()
    })
    .eq("user_id", currentUser.id);

  if (goalError) {
    console.warn("Could not update current level:", goalError.message);
  }
}

// --------------------------------------------------
// DISPLAY RESULTS
// --------------------------------------------------

function setScore(id, fillId, score) {
  document.getElementById(id).textContent = `${score}%`;

  document.getElementById(fillId).style.width =
    `${score}%`;
}

function displayResults(data) {
  speakingSection.classList.add("hidden");
  loadingSection.classList.add("hidden");
  resultsSection.classList.remove("hidden");

  document.getElementById("levelValue").textContent =
    data.level;

  document.getElementById("levelDescription").textContent =
    getLevelDescription(data.level);

  document.getElementById("overallScore").textContent =
    `${data.overall}%`;

  document.getElementById("overallFill").style.width =
    `${data.overall}%`;

  setScore("grammarScore", "grammarFill", data.grammar);
  setScore("vocabularyScore", "vocabularyFill", data.vocabulary);
  setScore("readingScore", "readingFill", data.reading);
  setScore("speakingScore", "speakingFill", data.speaking);

  const recommendationsContainer =
    document.getElementById("recommendations");

  recommendationsContainer.innerHTML = "";

  data.recommendations.forEach(recommendation => {
    const item = document.createElement("div");
    item.className = "recommendation-item";
    item.textContent = recommendation;

    recommendationsContainer.appendChild(item);
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// --------------------------------------------------
// FINISH DIAGNOSTIC
// --------------------------------------------------

finishDiagnosticBtn.addEventListener("click", async () => {
  const transcript = speakingTranscript.value.trim();

  if (transcript.split(/\s+/).filter(Boolean).length < 15) {
    speakingError.textContent =
      "Please provide at least 15 words in your speaking answer before continuing.";
    return;
  }

  finishDiagnosticBtn.disabled = true;
  finishDiagnosticBtn.textContent = "Analysing...";

  speakingError.textContent = "";

  if (speakingStarted) {
    finishRecording();
  }

  speakingSection.classList.add("hidden");
  loadingSection.classList.remove("hidden");

  try {
    const grammar = calculateSectionScore("Grammar");
    const vocabulary = calculateSectionScore("Vocabulary");
    const reading = calculateSectionScore("Reading");
    const objective = calculateObjectiveScore();

    const speakingAnalysis = await analyseSpeaking(transcript);
    const speaking = speakingAnalysis.score;

    // Objective questions account for 75%; speaking accounts for 25%.
    const overall = Math.round(
      objective * 0.75 + speaking * 0.25
    );

    const level = estimateLevel(overall);

    const scores = {
      grammar,
      vocabulary,
      reading,
      speaking
    };

    const recommendations = createRecommendations(scores);

    const resultData = {
      overall,
      grammar,
      vocabulary,
      reading,
      speaking,
      level,
      transcript,
      recommendations
    };

    await saveDiagnosticResults(resultData);

    displayResults(resultData);

  } catch (error) {
    console.error("Diagnostic error:", error);

    loadingSection.classList.add("hidden");
    speakingSection.classList.remove("hidden");

    speakingError.textContent =
      error.message ||
      "Something went wrong. Please try again.";

    finishDiagnosticBtn.disabled = false;
    finishDiagnosticBtn.textContent = "Analyse my results →";
  }
});

// --------------------------------------------------
// INITIALISE
// --------------------------------------------------

async function initialiseDiagnostic() {
  if (!client) {
    speakingError.textContent =
      "Supabase is not configured. Check your supabase.js file.";
    return;
  }

  const { data, error } = await client.auth.getUser();

  if (error || !data.user) {
    window.location.href = "auth.html";
    return;
  }

  currentUser = data.user;
}

initialiseDiagnostic();
