
const client = window.supabaseClient;

const skillCategories = [
  { key: "grammar", name: "Grammar" },
  { key: "vocabulary", name: "Vocabulary" },
  { key: "fluency", name: "Fluency" },
  { key: "coherence", name: "Coherence" },
  { key: "arguments", name: "Arguments" },
  { key: "examples", name: "Examples" }
];

let allSessions = [];
let currentGoal = null;
let currentPeriod = "all";

// ---------- GENERAL HELPERS ----------

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function getScore(session) {
  const value = session.feedback?.overall_score;

  if (value === null || value === undefined || value === "") {
    return null;
  }

  const score = Number(value);
  return Number.isFinite(score) ? score : null;
}

function formatDuration(seconds) {
  const minutes = Math.round((Number(seconds) || 0) / 60);

  if (minutes < 60) return `${minutes} min`;

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes
    ? `${hours}h ${remainingMinutes}m`
    : `${hours}h`;
}

function calculateAverage(values) {
  const valid = values.filter(value =>
    value !== null &&
    value !== undefined &&
    Number.isFinite(Number(value))
  );

  if (!valid.length) return null;

  return valid.reduce((sum, value) => sum + Number(value), 0)
    / valid.length;
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// ---------- DATE FILTER ----------

function createDateFilter() {
  if (document.getElementById("dateFilter")) return;

  const filter = document.createElement("section");
  filter.id = "dateFilter";
  filter.className = "date-filter";

  filter.innerHTML = `
    <div class="date-filter-heading">
      <span class="date-filter-title">Performance overview</span>
      <small>Choose a time period</small>
    </div>

    <div class="date-filter-options">
      <button type="button" data-period="7">7 Days</button>
      <button type="button" data-period="30">30 Days</button>
      <button type="button" data-period="all" class="selected">All Time</button>
    </div>
  `;

  const intro = document.querySelector(".intro");
  const statsGrid = document.querySelector(".stats-grid");
  const main = document.querySelector("main");

  if (intro && intro.parentNode) {
    intro.parentNode.insertBefore(filter, intro.nextSibling);
  } else if (statsGrid && statsGrid.parentNode) {
    statsGrid.parentNode.insertBefore(filter, statsGrid);
  } else if (main) {
    main.prepend(filter);
  } else {
    document.body.prepend(filter);
  }

  filter.querySelectorAll("button").forEach(button => {
    button.addEventListener("click", () => {
      currentPeriod = button.dataset.period;

      filter.querySelectorAll("button").forEach(item => {
        item.classList.toggle(
          "selected",
          item.dataset.period === currentPeriod
        );
      });

      renderFilteredProgress();
    });
  });
}

function getFilteredSessions(sessions) {
  if (currentPeriod === "all") return sessions;

  const days = Number(currentPeriod);

  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);
  startDate.setDate(startDate.getDate() - (days - 1));

  const endDate = new Date();

  return sessions.filter(session => {
    if (!session.created_at) return false;

    const date = new Date(session.created_at);

    return date >= startDate && date <= endDate;
  });
}

function renderFilteredProgress() {
  const filteredSessions = getFilteredSessions(allSessions);

  updateOverview(filteredSessions, currentGoal);
  renderScoreChart(filteredSessions);
  renderSkills(filteredSessions);
  renderInsights(filteredSessions);
  renderActivity(filteredSessions);

  const periodNames = {
    "7": "the last 7 days",
    "30": "the last 30 days",
    all: "all time"
  };

  setText(
    "chartMessage",
    `Showing performance for ${periodNames[currentPeriod]}.`
  );
}

// ---------- STREAKS ----------

function createStreakSection() {
  if (document.getElementById("streakSection")) return;

  const section = document.createElement("section");
  section.id = "streakSection";
  section.className = "panel streak-panel";

  section.innerHTML = `
    <div class="section-heading">
      <div>
        <p class="eyebrow">YOUR CONSISTENCY</p>
        <h2>Practice streaks</h2>
        <p>Small steps every day lead to real progress.</p>
      </div>
    </div>

    <div class="streak-stats">

      <article class="streak-stat streak-current">
        <div class="streak-icon">🔥</div>
        <span>Current streak</span>
        <strong id="currentStreak">0</strong>
        <small>days in a row</small>
      </article>

      <article class="streak-stat">
        <div class="streak-icon">🏆</div>
        <span>Longest streak</span>
        <strong id="longestStreak">0</strong>
        <small>personal best</small>
      </article>

      <article class="streak-stat">
        <div class="streak-icon">📅</div>
        <span>Active days</span>
        <strong id="activeDays">0</strong>
        <small>total practice days</small>
      </article>

    </div>

    <div class="streak-week">
      <h3>Last 7 days</h3>
      <div id="streakCalendar" class="streak-calendar"></div>
    </div>

    <p id="streakMessage" class="streak-message">
      Start practising to build your first streak.
    </p>
  `;

  const activityPanel = document.querySelector(".activity-panel");

  if (activityPanel && activityPanel.parentNode) {
    activityPanel.parentNode.insertBefore(section, activityPanel);
  } else {
    document.querySelector("main")?.appendChild(section);
  }
}

function getSessionDateKeys(sessions) {
  return [...new Set(
    sessions
      .filter(session => session.created_at)
      .map(session => getDateKey(new Date(session.created_at)))
  )].sort();
}

function getYesterdayKey() {
  const yesterday = new Date();
  yesterday.setHours(0, 0, 0, 0);
  yesterday.setDate(yesterday.getDate() - 1);

  return getDateKey(yesterday);
}

function calculateStreaks(sessions) {
  const activeDates = getSessionDateKeys(sessions);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayKey = getDateKey(today);
  const yesterdayKey = getYesterdayKey();

  let currentStreak = 0;
  let longestStreak = 0;
  let runningStreak = 0;

  for (let i = 0; i < activeDates.length; i++) {
    if (i === 0) {
      runningStreak = 1;
    } else {
      const previous = new Date(`${activeDates[i - 1]}T00:00:00`);
      const current = new Date(`${activeDates[i]}T00:00:00`);

      const difference = Math.round(
        (current - previous) / (1000 * 60 * 60 * 24)
      );

      runningStreak = difference === 1
        ? runningStreak + 1
        : 1;
    }

    longestStreak = Math.max(longestStreak, runningStreak);
  }

  const lastActiveDate = activeDates[activeDates.length - 1];

  if (lastActiveDate === todayKey || lastActiveDate === yesterdayKey) {
    currentStreak = 1;

    for (let i = activeDates.length - 1; i > 0; i--) {
      const current = new Date(`${activeDates[i]}T00:00:00`);
      const previous = new Date(`${activeDates[i - 1]}T00:00:00`);

      const difference = Math.round(
        (current - previous) / (1000 * 60 * 60 * 24)
      );

      if (difference === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  return {
    currentStreak,
    longestStreak,
    activeDays: activeDates.length,
    activeDates,
    todayKey
  };
}

function renderStreaks(sessions) {
  createStreakSection();

  const stats = calculateStreaks(sessions);

  setText("currentStreak", stats.currentStreak);
  setText("longestStreak", stats.longestStreak);
  setText("activeDays", stats.activeDays);

  const calendar = document.getElementById("streakCalendar");
  if (!calendar) return;

  calendar.innerHTML = "";

  const activeSet = new Set(stats.activeDates);

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);

    const key = getDateKey(date);
    const isActive = activeSet.has(key);
    const isToday = key === stats.todayKey;

    const day = document.createElement("div");
    day.className = "streak-day";

    if (isActive) day.classList.add("is-active");
    if (isToday) day.classList.add("is-today");

    const name = document.createElement("span");
    name.className = "streak-day-name";
    name.textContent = date.toLocaleDateString("en", {
      weekday: "short"
    });

    const circle = document.createElement("div");
    circle.className = "streak-day-circle";
    circle.textContent = isActive ? "✓" : "·";

    const number = document.createElement("span");
    number.className = "streak-day-number";
    number.textContent = date.getDate();

    day.append(name, circle, number);
    calendar.appendChild(day);
  }

  const message = document.getElementById("streakMessage");

  if (!stats.activeDays) {
    message.textContent =
      "Your first practice session will start your streak.";
  } else if (stats.currentStreak === 0) {
    message.textContent =
      "Start a new streak today. Every practice session counts!";
  } else if (stats.currentStreak === 1) {
    message.textContent =
      "Great start! Practise again tomorrow to build your streak.";
  } else {
    message.textContent =
      `You're on a ${stats.currentStreak}-day streak. Keep it going!`;
  }
}

// ---------- OVERVIEW ----------

function updateOverview(sessions, goal) {
  const scores = sessions
    .map(getScore)
    .filter(score => score !== null);

  const average = calculateAverage(scores);

  const totalSeconds = sessions.reduce((sum, session) => {
    return sum + (Number(session.duration_seconds) || 0);
  }, 0);

  setText(
    "averageScore",
    average === null ? "—" : `${Math.round(average)}%`
  );

  setText("totalSessions", sessions.length);
  setText("totalTime", formatDuration(totalSeconds));

  setText(
    "currentLevel",
    goal?.current_level && goal.current_level !== "unknown"
      ? goal.current_level
      : "—"
  );

  setText(
    "targetLevel",
    goal?.target_level
      ? `Target: ${goal.target_level}`
      : "Your learning level"
  );

  if (goal?.goal) {
    setText("goalMessage", goal.goal);
  } else if (goal?.daily_minutes) {
    setText(
      "goalMessage",
      `Your daily practice goal is ${goal.daily_minutes} minutes. Keep building your consistency.`
    );
  } else {
    setText(
      "goalMessage",
      "Keep practising regularly to build stronger speaking skills."
    );
  }
}

// ---------- SCORE CHART ----------

function renderScoreChart(sessions) {
  const svg = document.getElementById("scoreChart");
  const labels = document.getElementById("chartLabels");
  const message = document.getElementById("chartMessage");

  if (!svg || !labels) return;

  svg.innerHTML = "";
  labels.innerHTML = "";

  const scoredSessions = sessions
    .filter(session => getScore(session) !== null)
    .slice(-10);

  if (!scoredSessions.length) {
    svg.innerHTML = `
      <text x="300" y="110" text-anchor="middle"
        fill="#8792a0" font-size="13">
        No analysed sessions yet
      </text>
    `;

    if (message) {
      message.textContent =
        "Your AI score trend will appear after your first analysed session.";
    }

    return;
  }

  const width = 600;
  const height = 220;
  const padding = 12;
  const usableWidth = width - padding * 2;
  const usableHeight = height - padding * 2;

  const points = scoredSessions.map((session, index) => {
    const x = scoredSessions.length === 1
      ? width / 2
      : padding + (index / (scoredSessions.length - 1)) * usableWidth;

    const score = Math.max(0, Math.min(100, getScore(session)));
    const y = padding + ((100 - score) / 100) * usableHeight;

    return { x, y, score, session };
  });

  const namespace = "http://www.w3.org/2000/svg";

  const createSvgElement = (tag, attributes) => {
    const element = document.createElementNS(namespace, tag);

    Object.entries(attributes).forEach(([key, value]) => {
      element.setAttribute(key, value);
    });

    return element;
  };

  if (points.length > 1) {
    const areaPath = [
      `M ${points[0].x} ${height - padding}`,
      ...points.map(point => `L ${point.x} ${point.y}`),
      `L ${points[points.length - 1].x} ${height - padding}`,
      "Z"
    ].join(" ");

    svg.appendChild(createSvgElement("path", {
      d: areaPath,
      fill: "#edf2f8",
      stroke: "none"
    }));

    const linePath = points
      .map((point, index) =>
        `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`
      )
      .join(" ");

    svg.appendChild(createSvgElement("path", {
      d: linePath,
      fill: "none",
      stroke: "#607b9f",
      "stroke-width": "3",
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    }));
  }

  points.forEach(point => {
    const circle = createSvgElement("circle", {
      cx: point.x,
      cy: point.y,
      r: "5",
      fill: "#ffffff",
      stroke: "#607b9f",
      "stroke-width": "3"
    });

    const title = createSvgElement("title", {});
    title.textContent = `${Math.round(point.score)}%`;

    circle.appendChild(title);
    svg.appendChild(circle);
  });

  points.forEach(point => {
    const label = document.createElement("span");
    const date = new Date(point.session.created_at);

    label.textContent = date.toLocaleDateString("en", {
      day: "numeric",
      month: "short"
    });

    labels.appendChild(label);
  });

  if (message) {
    message.textContent =
      `Showing ${scoredSessions.length} analysed session${scoredSessions.length === 1 ? "" : "s"}.`;
  }
}

// ---------- SKILLS ----------

function getSkillResults(sessions) {
  return skillCategories
    .map(category => {
      const values = sessions
        .map(session => {
          const value = session.feedback?.[category.key]?.score;

          if (value === null || value === undefined || value === "") {
            return null;
          }

          const number = Number(value);
          return Number.isFinite(number) ? number : null;
        })
        .filter(value => value !== null);

      return {
        name: category.name,
        average: calculateAverage(values)
      };
    })
    .filter(item => item.average !== null)
    .sort((a, b) => b.average - a.average);
}

function renderSkills(sessions) {
  const container = document.getElementById("skillsList");

  if (!container) return;

  container.innerHTML = "";

  skillCategories.forEach(category => {
    const values = sessions
      .map(session => {
        const score = session.feedback?.[category.key]?.score;

        if (score === null || score === undefined || score === "") {
          return null;
        }

        const number = Number(score);
        return Number.isFinite(number) ? number : null;
      })
      .filter(value => value !== null);

    const average = calculateAverage(values);

    const item = document.createElement("div");
    item.className = "skill-item";

    const name = document.createElement("span");
    name.className = "skill-name";
    name.textContent = category.name;

    const track = document.createElement("div");
    track.className = "skill-track";

    const fill = document.createElement("div");
    fill.className = "skill-fill";

    if (average !== null) {
      fill.style.width = `${Math.max(0, Math.min(100, average))}%`;
    } else {
      fill.style.width = "0%";
      fill.style.background = "#dfe4eb";
    }

    track.appendChild(fill);

    const score = document.createElement("span");
    score.className = "skill-score";
    score.textContent = average === null
      ? "—"
      : `${Math.round(average)}%`;

    item.append(name, track, score);
    container.appendChild(item);
  });

  if (!sessions.length) {
    const note = document.createElement("p");
    note.className = "empty-state";
    note.textContent =
      "Complete an analysed speaking session to see your skill scores.";
    container.appendChild(note);
  }
}

// ---------- PERSONAL INSIGHTS ----------

function renderInsights(sessions) {
  const strengthsContainer = document.getElementById("strengthsList");
  const improvementsContainer = document.getElementById("improvementsList");

  if (!strengthsContainer || !improvementsContainer) return;

  strengthsContainer.innerHTML = "";
  improvementsContainer.innerHTML = "";

  const results = getSkillResults(sessions);

  function addEmptyMessage(container, message) {
    const note = document.createElement("p");
    note.className = "empty-state";
    note.textContent = message;
    container.appendChild(note);
  }

  function addInsight(container, item, type) {
    const element = document.createElement("div");
    element.className = `insight-item ${type}`;

    const details = document.createElement("div");
    details.className = "insight-details";

    const name = document.createElement("strong");
    name.textContent = item.name;

    const track = document.createElement("div");
    track.className = "insight-track";

    const fill = document.createElement("div");
    fill.className = "insight-fill";
    fill.style.width =
      `${Math.max(0, Math.min(100, item.average))}%`;

    const score = document.createElement("span");
    score.textContent = `${Math.round(item.average)}%`;

    track.appendChild(fill);
    details.append(name, track);
    element.append(details, score);

    container.appendChild(element);
  }

  if (!results.length) {
    addEmptyMessage(
      strengthsContainer,
      "Complete an analysed session to discover your strengths."
    );

    addEmptyMessage(
      improvementsContainer,
      "Your improvement areas will appear after your first analysed session."
    );

    return;
  }

  const strongest = results.slice(0, 2);
  const weakest = results.slice(-2).reverse();

  strongest.forEach(item => {
    addInsight(strengthsContainer, item, "strength");
  });

  weakest.forEach(item => {
    addInsight(improvementsContainer, item, "improvement");
  });
}

// ---------- ACTIVITY ----------

function renderActivity(sessions) {
  const container = document.getElementById("activityList");

  if (!container) return;

  container.innerHTML = "";

  const today = new Date();
  const days = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date(today);
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - i);

    days.push(date);
  }

  days.forEach(date => {
    const count = sessions.filter(session => {
      if (!session.created_at) return false;

      const sessionDate = new Date(session.created_at);

      return sessionDate.getFullYear() === date.getFullYear() &&
        sessionDate.getMonth() === date.getMonth() &&
        sessionDate.getDate() === date.getDate();
    }).length;

    const day = document.createElement("div");
    day.className = `activity-day${count ? " has-activity" : ""}`;

    const name = document.createElement("span");
    name.className = "day-name";
    name.textContent = date.toLocaleDateString("en", {
      weekday: "short"
    });

    const number = document.createElement("strong");
    number.className = "day-count";
    number.textContent = count;

    const caption = document.createElement("span");
    caption.className = "day-caption";
    caption.textContent = count === 1 ? "session" : "sessions";

    day.append(name, number, caption);
    container.appendChild(day);
  });
}

// ---------- ERRORS ----------

function showError(message) {
  const containers = [
    "skillsList",
    "strengthsList",
    "improvementsList",
    "activityList"
  ];

  containers.forEach(id => {
    const element = document.getElementById(id);

    if (element) {
      element.innerHTML = "";

      const error = document.createElement("p");
      error.className = "error-state";
      error.textContent = message;

      element.appendChild(error);
    }
  });

  setText("chartMessage", message);
  setText("streakMessage", message);
}

// ---------- LOAD PROGRESS ----------

async function loadProgress() {
  if (!client) {
    showError("Supabase connection was not found. Check supabase.js.");
    return;
  }

  try {
    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();

    if (sessionError) throw sessionError;

    const authSession = sessionData?.session;

    if (!authSession) {
      showError("Please sign in to view your personal progress.");

      setText("averageScore", "—");
      setText("totalSessions", "—");
      setText("totalTime", "—");
      setText("currentLevel", "—");

      return;
    }

    const userId = authSession.user.id;

    const [sessionsResult, goalResult] = await Promise.all([
      client
        .from("speaking_sessions")
        .select("id, topic, duration_seconds, score, feedback, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: true }),

      client
        .from("user_goals")
        .select("goal, current_level, target_level, daily_minutes")
        .eq("user_id", userId)
        .maybeSingle()
    ]);

    if (sessionsResult.error) throw sessionsResult.error;
    if (goalResult.error) throw goalResult.error;

    allSessions = sessionsResult.data || [];
    currentGoal = goalResult.data || null;

    createDateFilter();
    renderFilteredProgress();

    // Streaks always use the complete practice history.
    renderStreaks(allSessions);

  } catch (error) {
    console.error("Progress loading error:", error);
    showError("Could not load your progress. Please refresh the page.");
  }
}

loadProgress();
