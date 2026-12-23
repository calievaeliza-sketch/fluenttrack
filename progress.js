
const client = window.supabaseClient;

const skillCategories = [
  { key: "grammar", name: "Grammar" },
  { key: "vocabulary", name: "Vocabulary" },
  { key: "fluency", name: "Fluency" },
  { key: "coherence", name: "Coherence" },
  { key: "arguments", name: "Arguments" },
  { key: "examples", name: "Examples" }
];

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

  if (minutes < 60) {
    return `${minutes} min`;
  }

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
    goal?.current_level &&
    goal.current_level !== "unknown"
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

function showError(message) {
  const containers = [
    "skillsList",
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
}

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

    const sessions = sessionsResult.data || [];
    const goal = goalResult.data || null;

    updateOverview(sessions, goal);
    renderScoreChart(sessions);
    renderSkills(sessions);
    renderActivity(sessions);

  } catch (error) {
    console.error("Progress loading error:", error);
    showError("Could not load your progress. Please refresh the page.");
  }
}

loadProgress();
