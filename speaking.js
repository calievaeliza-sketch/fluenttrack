
const client = window.supabaseClient;

const AI_URL = "https://fluenttrack-ai.calievaeliza.workers.dev/";
const TOTAL_TIME = 120;
const HISTORY_LIMIT = 30;

// --------------------------------------------------
// DOM ELEMENTS
// --------------------------------------------------

const timer = document.getElementById("timer");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const resetBtn = document.getElementById("resetBtn");
const transcript = document.getElementById("transcript");
const wordCount = document.getElementById("wordCount");
const result = document.getElementById("result");
const status = document.getElementById("status");

let analyzeBtn = document.getElementById("analyzeBtn");

if (!analyzeBtn) {
  analyzeBtn = document.createElement("button");
  analyzeBtn.id = "analyzeBtn";
  analyzeBtn.className = "analyze-btn";
  analyzeBtn.textContent = "Analyze my answer";
  analyzeBtn.disabled = true;
  transcript.parentElement.appendChild(analyzeBtn);
}

// --------------------------------------------------
// STATE
// --------------------------------------------------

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

// --------------------------------------------------
// TOPIC LIBRARY
// --------------------------------------------------

const TOPICS = {
  A1: [
    {
      title: "My daily routine",
      description: "Talk about the things you usually do during a normal day.",
      task: "Describe your daily routine. Explain what you do in the morning, afternoon and evening.",
      questions: [
        "What time do you usually wake up?",
        "What do you do after school?",
        "What is your favourite part of the day?"
      ]
    },
    {
      title: "My favourite food",
      description: "Talk about food you enjoy and your eating habits.",
      task: "Describe your favourite food and explain why you like it.",
      questions: [
        "What is your favourite dish?",
        "When do you usually eat it?",
        "Who usually prepares it?"
      ]
    },
    {
      title: "A place I like",
      description: "Describe a place that is important or interesting to you.",
      task: "Talk about a place you like visiting and explain what makes it special.",
      questions: [
        "Where is this place?",
        "What can people do there?",
        "Why do you like going there?"
      ]
    },
    {
      title: "My favourite hobby",
      description: "Talk about an activity you enjoy in your free time.",
      task: "Describe your favourite hobby and explain why you enjoy it.",
      questions: [
        "When did you start this hobby?",
        "How often do you do it?",
        "Would you recommend it to other people?"
      ]
    },
    {
      title: "My best friend",
      description: "Talk about someone you enjoy spending time with.",
      task: "Describe your best friend and explain what you like about them.",
      questions: [
        "How did you meet?",
        "What do you enjoy doing together?",
        "What makes a good friend?"
      ]
    },
    {
      title: "My school",
      description: "Talk about your school and your everyday experience there.",
      task: "Describe your school and explain what you like about it.",
      questions: [
        "What is your favourite subject?",
        "What does a normal school day look like?",
        "What would you improve at your school?"
      ]
    }
  ],

  A2: [
    {
      title: "A memorable weekend",
      description: "Describe a weekend that you particularly enjoyed.",
      task: "Talk about a memorable weekend. Explain what happened and why you enjoyed it.",
      questions: [
        "Where did you go?",
        "Who did you spend time with?",
        "What made the weekend memorable?"
      ]
    },
    {
      title: "Learning something new",
      description: "Talk about a skill or subject you would like to learn.",
      task: "Describe something new you would like to learn and explain why.",
      questions: [
        "Why are you interested in it?",
        "How could you learn it?",
        "What might be difficult?"
      ]
    },
    {
      title: "Life in a big city",
      description: "Talk about the advantages and disadvantages of city life.",
      task: "Explain what you like and dislike about living in a big city.",
      questions: [
        "What facilities can cities offer?",
        "What problems do people experience?",
        "Would you prefer a city or a small town?"
      ]
    },
    {
      title: "The importance of sport",
      description: "Talk about how sport can influence people's lives.",
      task: "Explain why sport is important and give examples of its benefits.",
      questions: [
        "How can sport improve people's lives?",
        "Should schools offer more sports activities?",
        "What makes a sport enjoyable?"
      ]
    },
    {
      title: "A person I admire",
      description: "Describe someone whose actions or achievements inspire you.",
      task: "Talk about a person you admire and explain what you have learned from them.",
      questions: [
        "What qualities do they have?",
        "What have they achieved?",
        "How have they influenced you?"
      ]
    },
    {
      title: "Technology in everyday life",
      description: "Discuss how people use technology in their daily routines.",
      task: "Explain how technology makes everyday life easier and mention one disadvantage.",
      questions: [
        "Which devices do you use most?",
        "How has technology changed communication?",
        "Could people live without smartphones?"
      ]
    }
  ],

  B1: [
    {
      title: "Should students have homework every day?",
      description: "Consider the role of homework in students' education and personal lives.",
      task: "Give your opinion, explain two reasons and support your ideas with relevant examples.",
      questions: [
        "Does homework help students remember what they learn?",
        "How can too much homework affect free time?",
        "What would be a fair amount of homework?"
      ]
    },
    {
      title: "Is social media doing more harm than good?",
      description: "Consider how social media affects communication, learning and everyday life.",
      task: "Discuss both positive and negative effects before giving your own opinion.",
      questions: [
        "How can social media help people?",
        "What problems can excessive use cause?",
        "How can people use it more responsibly?"
      ]
    },
    {
      title: "Should school uniforms be compulsory?",
      description: "Think about equality, self-expression and school identity.",
      task: "Present arguments for and against school uniforms and reach a conclusion.",
      questions: [
        "Can uniforms reduce social pressure?",
        "Do students need more freedom of choice?",
        "What would be the fairest school policy?"
      ]
    },
    {
      title: "The value of learning foreign languages",
      description: "Explore the educational, cultural and professional benefits of languages.",
      task: "Explain why learning foreign languages matters and support your view with examples.",
      questions: [
        "How can languages create opportunities?",
        "Is speaking a language more important than grammar?",
        "What makes language learning difficult?"
      ]
    },
    {
      title: "Are books still important?",
      description: "Consider reading habits in a world full of digital media.",
      task: "Discuss whether traditional books remain valuable today.",
      questions: [
        "What can reading teach us?",
        "Are digital books as useful as printed ones?",
        "How can schools encourage reading?"
      ]
    },
    {
      title: "Should teenagers have part-time jobs?",
      description: "Think about responsibility, independence and balancing work with school.",
      task: "Discuss the benefits and possible disadvantages of part-time jobs for teenagers.",
      questions: [
        "What skills can teenagers develop?",
        "Could work affect their studies?",
        "What conditions would make a job suitable?"
      ]
    }
  ],

  B2: [
    {
      title: "Does technology make people less independent?",
      description: "Explore the relationship between convenience, personal skills and dependence on technology.",
      task: "Develop a balanced argument, consider opposing views and reach a justified conclusion.",
      questions: [
        "Which everyday skills might people lose through automation?",
        "Can technology also increase independence?",
        "Where should people draw the line?"
      ]
    },
    {
      title: "Should academic success be the main priority for teenagers?",
      description: "Consider education alongside health, relationships and personal development.",
      task: "Evaluate whether academic achievement deserves priority over other aspects of teenage life.",
      questions: [
        "What opportunities can good academic results provide?",
        "What happens when students focus only on grades?",
        "How can teenagers maintain a healthy balance?"
      ]
    },
    {
      title: "Is online education as effective as traditional education?",
      description: "Compare flexibility, interaction and the quality of learning.",
      task: "Compare both approaches and argue which is more effective in different circumstances.",
      questions: [
        "How does online learning affect motivation?",
        "Which skills are easier to develop in a classroom?",
        "Could a combination of both approaches work better?"
      ]
    },
    {
      title: "Should governments invest more in public transport?",
      description: "Think about environmental impact, accessibility and public spending.",
      task: "Evaluate the benefits of investment in public transport and address possible objections.",
      questions: [
        "How could better transport reduce pollution?",
        "Would everyone benefit equally?",
        "What other priorities might governments have?"
      ]
    },
    {
      title: "Can competition improve education?",
      description: "Explore the effects of competition on motivation, achievement and cooperation.",
      task: "Discuss whether competition between students leads to better learning outcomes.",
      questions: [
        "Can competition motivate students?",
        "When might it become unhealthy?",
        "How can schools encourage cooperation as well?"
      ]
    },
    {
      title: "Should people prioritise experience over money?",
      description: "Consider personal fulfilment, financial security and long-term goals.",
      task: "Present a nuanced argument about the value of experiences compared with financial rewards.",
      questions: [
        "Can experiences create lasting benefits?",
        "Why is financial stability important?",
        "Does the answer depend on a person's circumstances?"
      ]
    }
  ],

  C1: [
    {
      title: "Does convenience come at the expense of critical thinking?",
      description: "Examine how instant access to information and automated tools may influence independent judgement.",
      task: "Develop a sophisticated argument, challenge at least one assumption and propose a balanced conclusion.",
      questions: [
        "Can easy access to information weaken analytical habits?",
        "How can technology support rather than replace critical thinking?",
        "What responsibility do educational institutions have?"
      ]
    },
    {
      title: "Is individual responsibility enough to address environmental problems?",
      description: "Consider personal behaviour, corporate accountability and government policy.",
      task: "Evaluate the limits of individual action and discuss how responsibility should be distributed.",
      questions: [
        "What changes can individuals realistically make?",
        "Why might systemic changes be more influential?",
        "How should responsibility be shared?"
      ]
    },
    {
      title: "Should scientific progress always be encouraged?",
      description: "Explore the tension between innovation, ethics and potential unintended consequences.",
      task: "Assess the benefits and risks of scientific progress and establish clear ethical boundaries.",
      questions: [
        "Can innovation create problems that are difficult to reverse?",
        "Who should decide which research is acceptable?",
        "How can society balance caution with progress?"
      ]
    },
    {
      title: "Has globalisation weakened cultural identity?",
      description: "Examine cultural exchange, economic integration and the preservation of local traditions.",
      task: "Present a balanced evaluation of globalisation's influence on cultural identity.",
      questions: [
        "Does cultural exchange necessarily lead to cultural loss?",
        "How can communities preserve traditions?",
        "Can local and global identities coexist?"
      ]
    },
    {
      title: "Should merit be the primary basis for social success?",
      description: "Consider opportunity, structural inequality and the meaning of merit.",
      task: "Critically evaluate whether achievement alone should determine social and professional success.",
      questions: [
        "Do all people have equal opportunities to demonstrate merit?",
        "How should effort and circumstances be considered?",
        "Can a merit-based system still produce inequality?"
      ]
    },
    {
      title: "Can artificial intelligence improve human creativity?",
      description: "Explore collaboration between people and AI, originality and creative ownership.",
      task: "Assess whether AI expands creative possibilities or risks limiting independent creativity.",
      questions: [
        "What aspects of creativity remain distinctly human?",
        "Can AI-generated ideas support original work?",
        "How should authorship and responsibility be understood?"
      ]
    }
  ],

  C2: [
    {
      title: "Is intellectual humility essential to genuine expertise?",
      description: "Examine the relationship between knowledge, uncertainty and the willingness to revise established beliefs.",
      task: "Construct a precise, carefully qualified argument and address a plausible counterposition.",
      questions: [
        "Can expertise coexist with uncertainty?",
        "When does confidence become intellectual rigidity?",
        "How should experts communicate the limits of their knowledge?"
      ]
    },
    {
      title: "To what extent should freedom of expression be limited?",
      description: "Consider individual liberty, social responsibility and the consequences of public speech.",
      task: "Evaluate competing principles and defend a position that recognises difficult edge cases.",
      questions: [
        "Where is the boundary between expression and harm?",
        "Who should determine those boundaries?",
        "How can restrictions themselves be abused?"
      ]
    },
    {
      title: "Does economic growth necessarily improve human well-being?",
      description: "Explore the limitations of economic indicators and alternative measures of social progress.",
      task: "Critically examine the relationship between economic growth and quality of life.",
      questions: [
        "What aspects of well-being are not captured by GDP?",
        "Can growth increase inequality?",
        "What should governments measure instead?"
      ]
    },
    {
      title: "Can education ever be politically neutral?",
      description: "Consider curriculum choices, institutional values and the interpretation of knowledge.",
      task: "Examine whether neutrality is achievable in education and distinguish impartiality from the absence of values.",
      questions: [
        "Who decides what knowledge is important?",
        "Is presenting multiple perspectives sufficient?",
        "How can educators minimise ideological bias?"
      ]
    },
    {
      title: "Is technological progress outpacing ethical development?",
      description: "Explore how institutions and societies respond to rapidly changing technologies.",
      task: "Evaluate whether ethical frameworks can keep pace with innovation and propose practical safeguards.",
      questions: [
        "Why do ethical standards sometimes lag behind innovation?",
        "Should regulation be proactive or reactive?",
        "How can international cooperation help?"
      ]
    },
    {
      title: "Can a society value equality without sacrificing individual freedom?",
      description: "Explore the tension between equal opportunities, equal outcomes and personal autonomy.",
      task: "Develop a nuanced position that defines equality and freedom before assessing their relationship.",
      questions: [
        "Are equal opportunities enough to create a fair society?",
        "When might policies intended to promote equality restrict freedom?",
        "What principles could help reconcile the two?"
      ]
    }
  ]
};

// --------------------------------------------------
// DATE AND LEVEL HELPERS
// --------------------------------------------------

function getLocalDateString() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatHistoryDate(dateString) {
  if (!dateString) return "Date unavailable";

  const parts = String(dateString).split("-");
  if (parts.length !== 3) return dateString;

  const date = new Date(
    Number(parts[0]),
    Number(parts[1]) - 1,
    Number(parts[2])
  );

  if (Number.isNaN(date.getTime())) return dateString;

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function normaliseLevel(level) {
  const value = String(level || "B1")
    .trim()
    .toUpperCase()
    .replace(/\s|\+/g, "");

  for (const levelName of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
    if (value.startsWith(levelName)) return levelName;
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
    1: "Focus on giving a clear and simple answer.",
    2: "Explain your ideas with reasons and examples.",
    3: "Develop at least two arguments and use linking expressions.",
    4: "Include a counterargument and explain why your position is stronger.",
    5: "Present a nuanced argument, evaluate opposing views and reach a well-supported conclusion."
  };

  return instructions[value] || instructions[1];
}

function hashString(value) {
  let hash = 0;

  for (let i = 0; i < value.length; i++) {
    hash = ((hash << 5) - hash) + value.charCodeAt(i);
    hash |= 0;
  }

  return Math.abs(hash);
}

// --------------------------------------------------
// ADAPTIVE DIFFICULTY
// --------------------------------------------------

async function calculateDifficulty(userId) {
  const { data, error } = await client
    .from("speaking_sessions")
    .select("feedback, score")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(5);

  if (error || !data || data.length === 0) return 1;

  const scores = data
    .map(session => {
      const value = session.feedback?.overall_score ?? session.score;
      const score = Number(value);
      return Number.isFinite(score) ? score : null;
    })
    .filter(score => score !== null);

  if (scores.length === 0) return 1;

  const average =
    scores.reduce((sum, score) => sum + score, 0) / scores.length;

  if (average >= 90) return 5;
  if (average >= 80) return 4;
  if (average >= 70) return 3;
  if (average >= 55) return 2;

  return 1;
}

// --------------------------------------------------
// TOPIC HISTORY UI
// --------------------------------------------------

function createTopicHistorySection() {
  let section = document.getElementById("topicHistory");

  if (section) return section;

  const style = document.createElement("style");
  style.id = "topicHistoryStyles";

  style.textContent = `
    #topicHistory {
      margin: 28px 0;
      padding: 26px;
      background: #ffffff;
      border: 1px solid #e8ebf0;
      border-radius: 16px;
      color: #27364a;
    }

    #topicHistory .history-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 8px;
    }

    #topicHistory .history-heading {
      margin: 0;
      font-size: 21px;
      font-weight: 700;
      color: #20364f;
    }

    #topicHistory .history-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 30px;
      height: 30px;
      padding: 0 9px;
      border-radius: 20px;
      background: #edf2f8;
      color: #526b8b;
      font-size: 13px;
      font-weight: 700;
    }

    #topicHistory .history-subtitle {
      margin: 0 0 20px;
      color: #8792a0;
      font-size: 14px;
      line-height: 1.5;
    }

    #topicHistory .history-list {
      display: grid;
      gap: 10px;
    }

    #topicHistory .history-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 15px 16px;
      border: 1px solid #edf0f4;
      border-radius: 12px;
      background: #ffffff;
    }

    #topicHistory .history-topic {
      margin: 0 0 6px;
      color: #27364a;
      font-size: 14px;
      font-weight: 650;
      line-height: 1.45;
    }

    #topicHistory .history-date {
      color: #8792a0;
      font-size: 12px;
    }

    #topicHistory .history-meta {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 6px;
      flex-shrink: 0;
    }

    #topicHistory .history-tag {
      padding: 5px 9px;
      border-radius: 20px;
      background: #f1f4f8;
      color: #526b8b;
      font-size: 11px;
      font-weight: 650;
      white-space: nowrap;
    }

    #topicHistory .history-empty {
      padding: 24px 16px;
      border: 1px dashed #dce2ea;
      border-radius: 12px;
      color: #8792a0;
      text-align: center;
      font-size: 14px;
      line-height: 1.6;
    }

    #topicHistory .history-loading {
      color: #8792a0;
      font-size: 14px;
      padding: 12px 0;
    }

    @media (max-width: 600px) {
      #topicHistory {
        padding: 19px;
      }

      #topicHistory .history-item {
        align-items: flex-start;
        flex-direction: column;
        gap: 10px;
      }

      #topicHistory .history-meta {
        justify-content: flex-start;
      }
    }
  `;

  document.head.appendChild(style);

  section = document.createElement("section");
  section.id = "topicHistory";

  section.innerHTML = `
    <div class="history-header">
      <h2 class="history-heading">Topic History</h2>
      <span class="history-count" id="topicHistoryCount">0</span>
    </div>
    <p class="history-subtitle">
      Your recent daily speaking topics.
    </p>
    <div class="history-list" id="topicHistoryList">
      <p class="history-loading">Loading your topic history...</p>
    </div>
  `;

  const challengeSection = document.getElementById("dailyChallenge");

  if (challengeSection) {
    challengeSection.insertAdjacentElement("afterend", section);
  } else {
    const speakingSection =
      transcript.closest("section") || transcript.parentElement;

    speakingSection.insertAdjacentElement("beforebegin", section);
  }

  return section;
}

async function loadTopicHistory() {
  const section = createTopicHistorySection();
  const list = section.querySelector("#topicHistoryList");
  const count = section.querySelector("#topicHistoryCount");

  list.replaceChildren();

  if (!client || !currentUser) {
    list.textContent = "Please log in to view your topic history.";
    count.textContent = "0";
    return;
  }

  try {
    const { data, error } = await client
      .from("daily_challenges")
      .select("topic, challenge_date, level, difficulty")
      .eq("user_id", currentUser.id)
      .order("challenge_date", { ascending: false })
      .limit(HISTORY_LIMIT);

    if (error) throw error;

    const topics = data || [];
    count.textContent = String(topics.length);

    if (topics.length === 0) {
      const empty = document.createElement("div");
      empty.className = "history-empty";
      empty.textContent =
        "Your topic history will appear here after your first Daily Challenge.";
      list.appendChild(empty);
      return;
    }

    topics.forEach(topic => {
      const item = document.createElement("article");
      item.className = "history-item";

      const information = document.createElement("div");

      const title = document.createElement("h3");
      title.className = "history-topic";
      title.textContent = topic.topic || "Untitled topic";

      const date = document.createElement("span");
      date.className = "history-date";
      date.textContent = formatHistoryDate(topic.challenge_date);

      information.appendChild(title);
      information.appendChild(date);

      const meta = document.createElement("div");
      meta.className = "history-meta";

      const levelTag = document.createElement("span");
      levelTag.className = "history-tag";
      levelTag.textContent = topic.level || "B1";

      const difficultyTag = document.createElement("span");
      difficultyTag.className = "history-tag";
      difficultyTag.textContent =
        `Difficulty ${topic.difficulty || 1}/5`;

      meta.appendChild(levelTag);
      meta.appendChild(difficultyTag);

      item.appendChild(information);
      item.appendChild(meta);

      list.appendChild(item);
    });

  } catch (error) {
    console.error("Topic History error:", error);

    const message = document.createElement("div");
    message.className = "history-empty";
    message.textContent =
      "Could not load topic history. Please refresh the page.";

    list.appendChild(message);
  }
}

// --------------------------------------------------
// DAILY CHALLENGE
// --------------------------------------------------

function renderChallenge(challenge) {
  document.getElementById("challengeTitle").textContent =
    challenge.topic;

  document.getElementById("challengeDescription").textContent =
    challenge.description || "";

  document.getElementById("challengeTask").textContent =
    challenge.task || "";

  document.getElementById("challengeLevel").textContent =
    `${challenge.level} · ${getDifficultyLabel(challenge.difficulty)}`;

  document.getElementById("challengeDifficulty").textContent =
    `Difficulty: ${challenge.difficulty}/5`;

  document.getElementById("challengeDate").textContent =
    "Today's topic";

  const list = document.getElementById("questionsList");
  list.replaceChildren();

  (challenge.questions || []).forEach(question => {
    const item = document.createElement("li");
    item.textContent = question;
    list.appendChild(item);
  });
}

async function loadDailyChallenge() {
  if (!client) {
    throw new Error("Supabase connection is unavailable.");
  }

  const {
    data: userData,
    error: userError
  } = await client.auth.getUser();

  if (userError || !userData?.user) {
    throw new Error("Please log in to use Daily Challenge.");
  }

  currentUser = userData.user;

  const today = getLocalDateString();

  // Check today's existing topic.

  const { data: existing, error: existingError } = await client
    .from("daily_challenges")
    .select("*")
    .eq("user_id", currentUser.id)
    .eq("challenge_date", today)
    .maybeSingle();

  if (existingError) throw existingError;

  if (existing) {
    dailyChallenge = existing;
    renderChallenge(existing);
    return;
  }

  // Read current level.

  const { data: goal, error: goalError } = await client
    .from("user_goals")
    .select("current_level")
    .eq("user_id", currentUser.id)
    .maybeSingle();

  if (goalError) {
    console.warn("Could not load user level:", goalError.message);
  }

  const level = normaliseLevel(goal?.current_level);
  const difficulty = await calculateDifficulty(currentUser.id);

  // Avoid recently used topics.

  const topicPool = TOPICS[level] || TOPICS.B1;

  const { data: previousTopics, error: historyError } = await client
    .from("daily_challenges")
    .select("topic")
    .eq("user_id", currentUser.id)
    .order("challenge_date", { ascending: false })
    .limit(30);

  if (historyError) {
    console.warn("Could not load previous topics:", historyError.message);
  }

  const usedTopics = new Set(
    (previousTopics || []).map(item => item.topic)
  );

  let availableTopics = topicPool.filter(
    item => !usedTopics.has(item.title)
  );

  if (availableTopics.length === 0) {
    availableTopics = topicPool;
  }

  const seed = hashString(
    `${currentUser.id}-${today}-${level}-${difficulty}`
  );

  const selectedTopic =
    availableTopics[seed % availableTopics.length];

  const challengeData = {
    user_id: currentUser.id,
    challenge_date: today,
    topic: selectedTopic.title,
    description: selectedTopic.description,
    task:
      selectedTopic.task +
      "\n\nAdditional challenge: " +
      getDifficultyInstruction(difficulty),
    questions: selectedTopic.questions,
    level,
    difficulty
  };

  const { error: insertError } = await client
    .from("daily_challenges")
    .insert(challengeData);

  if (insertError && insertError.code !== "23505") {
    throw insertError;
  }

  const { data: saved, error: savedError } = await client
    .from("daily_challenges")
    .select("*")
    .eq("user_id", currentUser.id)
    .eq("challenge_date", today)
    .single();

  if (savedError) throw savedError;

  dailyChallenge = saved;
  renderChallenge(saved);
}

// --------------------------------------------------
// DISPLAY HELPERS
// --------------------------------------------------

function addText(parent, tag, content, className = "") {
  const element = document.createElement(tag);

  element.textContent =
    content === null ||
    content === undefined ||
    content === ""
      ? "No feedback provided."
      : String(content);

  if (className) element.className = className;

  element.style.whiteSpace = "pre-wrap";
  parent.appendChild(element);

  return element;
}

function addList(parent, title, items) {
  addText(parent, "h3", title);

  if (!Array.isArray(items) || items.length === 0) {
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

// --------------------------------------------------
// TIMER
// --------------------------------------------------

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

// --------------------------------------------------
// WORD COUNTER
// --------------------------------------------------

function countWords() {
  const text = transcript.value.trim();
  const words = text ? text.split(/\s+/).length : 0;

  wordCount.textContent = words + " words";

  analyzeBtn.disabled =
    !text ||
    isRecording ||
    isAnalyzing ||
    sessionSaved;
}

transcript.addEventListener("input", countWords);

// --------------------------------------------------
// SPEECH RECOGNITION
// --------------------------------------------------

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

  recognition.onresult = event => {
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

  recognition.onerror = event => {
    console.error("Speech recognition error:", event.error);
  };

  try {
    recognition.start();
  } catch (error) {
    console.error("Recognition start error:", error);
  }
}

// --------------------------------------------------
// START RECORDING
// --------------------------------------------------

async function startRecording() {
  if (isRecording || isAnalyzing) return;

  if (!dailyChallenge) {
    result.textContent =
      "Your daily topic is still loading. Please wait.";
    return;
  }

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

    const oldAnalysis = document.getElementById("analysisDetails");
    if (oldAnalysis) oldAnalysis.remove();

    startBtn.disabled = true;
    stopBtn.disabled = false;
    resetBtn.disabled = true;
    analyzeBtn.disabled = true;

    analyzeBtn.textContent = "Analyze my answer";

    status.textContent = "Recording";

    result.textContent =
      "Recording started. Develop your ideas and support them with examples.";

    updateTimer();

    startSpeechRecognition();
    startTimer();

  } catch (error) {
    console.error("Recording error:", error);

    result.textContent =
      error.message ||
      "Microphone access unavailable. Check browser permissions.";

    if (audioStream) {
      audioStream.getTracks().forEach(track => track.stop());
      audioStream = null;
    }

    startBtn.disabled = false;
    stopBtn.disabled = true;
    resetBtn.disabled = false;

    countWords();
  }
}

// --------------------------------------------------
// STOP RECORDING
// --------------------------------------------------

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

    recognition = null;
  }

  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    try {
      mediaRecorder.stop();
    } catch (error) {
      console.error("Recorder stop error:", error);
    }
  }

  if (audioStream) {
    audioStream.getTracks().forEach(track => track.stop());
    audioStream = null;
  }

  startBtn.disabled = false;
  stopBtn.disabled = true;
  resetBtn.disabled = false;

  status.textContent = "Completed";

  result.textContent = transcript.value.trim()
    ? "Recording finished. Your answer is ready for AI analysis."
    : "Recording finished. No speech was recognized. You can type your answer.";

  countWords();
}

// --------------------------------------------------
// SAVE SESSION
// --------------------------------------------------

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
    console.error("Saving failed:", error);

    result.textContent =
      "Analysis completed, but saving failed: " + error.message;

    return false;
  }

  sessionSaved = true;
  console.log("Speaking session saved!");

  return true;
}

// --------------------------------------------------
// AI ANALYSIS DISPLAY
// --------------------------------------------------

function displayAIAnalysis(feedback, originalText, words, speed) {
  const oldAnalysis = document.getElementById("analysisDetails");
  if (oldAnalysis) oldAnalysis.remove();

  const analysis = document.createElement("div");

  analysis.id = "analysisDetails";
  analysis.className = "analysis-details";

  const scoreCard = document.createElement("div");
  scoreCard.className = "overall-score-card";

  addText(scoreCard, "p", "YOUR OVERALL RESULT", "score-label");

  const score = Number(feedback.overall_score);

  addText(
    scoreCard,
    "div",
    Number.isFinite(score) ? score + "/100" : "N/A",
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

  addText(statsCard, "h3", "Speaking statistics");

  const statsGrid = document.createElement("div");
  statsGrid.className = "stats-grid";

  [
    ["Words", words],
    ["Speaking time", elapsedSeconds + " sec"],
    ["Speaking speed", speed === null ? "N/A" : speed + " WPM"]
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

  addText(analysis, "h3", "Your performance");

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

    addText(card, "p", section.feedback, "category-feedback");

    categoryGrid.appendChild(card);
  });

  analysis.appendChild(categoryGrid);

  // ORIGINAL ANSWER

  const originalCard = document.createElement("div");
  originalCard.className = "analysis-content-card";

  addText(originalCard, "h3", "Your original answer");
  addText(originalCard, "p", originalText, "analysis-text");

  analysis.appendChild(originalCard);

  // CORRECTED TRANSCRIPT

  const correctedCard = document.createElement("div");
  correctedCard.className =
    "analysis-content-card corrected-card";

  addText(correctedCard, "h3", "Corrected transcript");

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

    addText(card, "h3", "Grammar corrections");

    feedback.grammar.corrections.forEach(correction => {
      const item = document.createElement("div");
      item.className = "correction-item";

      addText(item, "p", "Original: " + correction.original);
      addText(item, "p", "Corrected: " + correction.corrected);
      addText(item, "p", "Explanation: " + correction.explanation);

      card.appendChild(item);
    });

    analysis.appendChild(card);
  }

  // VOCABULARY

  if (feedback.vocabulary) {
    const card = document.createElement("div");
    card.className = "analysis-content-card";

    addText(card, "h3", "Vocabulary improvements");
    addText(card, "p", feedback.vocabulary.feedback);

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

    addText(card, "h3", "Improve your arguments");
    addText(card, "p", feedback.arguments.feedback);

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

  addText(strongerCard, "h3", "Stronger arguments");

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

  addText(improvedCard, "h3", "Improved answer");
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

  addText(nextCard, "h3", "Your next steps");

  addList(
    nextCard,
    "Focus on",
    feedback.next_steps
  );

  analysis.appendChild(nextCard);

  addText(
    analysis,
    "p",
    "Note: This text-based analysis does not assess pronunciation or intonation.",
    "analysis-note"
  );

  result.parentElement.appendChild(analysis);
}

// --------------------------------------------------
// AI ANALYSIS
// --------------------------------------------------

async function analyzeAnswer() {
  if (sessionSaved || isAnalyzing || isRecording) return;

  const originalText = transcript.value.trim();

  if (!originalText) {
    result.textContent = "Please record or type an answer first.";
    return;
  }

  if (!dailyChallenge) {
    result.textContent = "Your daily topic is not available yet.";
    return;
  }

  isAnalyzing = true;

  analyzeBtn.disabled = true;
  resetBtn.disabled = true;
  analyzeBtn.textContent = "AI is analyzing...";

  try {
    const words = originalText.split(/\s+/).length;

    const speed = elapsedSeconds > 0
      ? Math.round(words / (elapsedSeconds / 60))
      : null;

    result.textContent =
      "Sending your answer to FluentTrack AI...";

    const topicForAI = [
      dailyChallenge.topic,
      dailyChallenge.description,
      dailyChallenge.task
    ].filter(Boolean).join("\n");

    const response = await fetch(AI_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        transcript: originalText,
        topic: topicForAI,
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
      throw new Error(data.error || "AI analysis failed.");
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
      topic: dailyChallenge.topic,
      transcript: originalText,
      duration_seconds: elapsedSeconds,
      score: Number(feedback.overall_score) || 0,
      feedback: {
        ...feedback,
        word_count: words,
        speaking_speed: speed,
        challenge_date: dailyChallenge.challenge_date,
        challenge_level: dailyChallenge.level,
        challenge_difficulty: dailyChallenge.difficulty
      }
    });

    if (saved) {
      result.textContent =
        "Your attempt has been saved! You can try the same topic again.";

      analyzeBtn.textContent = "Session saved";
    } else {
      analyzeBtn.textContent = "Try saving again";
    }

  } catch (error) {
    console.error("AI analysis error:", error);

    result.textContent = "Error: " + error.message;
    analyzeBtn.textContent = "Analyze my answer";

  } finally {
    isAnalyzing = false;
    resetBtn.disabled = false;
    countWords();
  }
}

// --------------------------------------------------
// RESET SESSION
// --------------------------------------------------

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
    "Ready for another attempt at today's topic.";

  const oldAnalysis = document.getElementById("analysisDetails");
  if (oldAnalysis) oldAnalysis.remove();

  startBtn.disabled = !dailyChallenge;
  stopBtn.disabled = true;
  resetBtn.disabled = false;

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Analyze my answer";

  status.textContent = "Ready";
}

// --------------------------------------------------
// EVENT LISTENERS
// --------------------------------------------------

startBtn.addEventListener("click", startRecording);
stopBtn.addEventListener("click", stopRecording);
resetBtn.addEventListener("click", resetSession);
analyzeBtn.addEventListener("click", analyzeAnswer);

// --------------------------------------------------
// INITIALISE
// --------------------------------------------------

async function initialiseSpeakingStudio() {
  startBtn.disabled = true;
  stopBtn.disabled = true;
  analyzeBtn.disabled = true;

  updateTimer();
  countWords();

  // Create the history block immediately.
  createTopicHistorySection();

  try {
    await loadDailyChallenge();

    // Load the user's recent topics.
    await loadTopicHistory();

    startBtn.disabled = false;

    result.textContent =
      "Your daily challenge is ready. Start whenever you are ready.";

  } catch (error) {
    console.error("Daily Challenge error:", error);

    document.getElementById("challengeTitle").textContent =
      "Unable to load today's topic";

    document.getElementById("challengeDescription").textContent =
      error.message;

    document.getElementById("challengeTask").textContent =
      "Please refresh the page or check your Supabase connection.";

    result.textContent = error.message;

    // Still try to display history if the challenge failed.
    await loadTopicHistory();
  }
}

initialiseSpeakingStudio();
