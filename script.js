
let currentLanguage = "en";
let allSessions = [];
let userGoal = null;

const languageButton = document.getElementById("languageBtn");

function translatePage() {
  document.documentElement.lang = currentLanguage;

  document.querySelectorAll("[data-en][data-ru]").forEach(element => {
    // Allows intentional <em> and <br> formatting in our own HTML translations.
    element.innerHTML = element.dataset[currentLanguage];
  });

  if (languageButton) {
    languageButton.textContent = currentLanguage === "en" ? "RU" : "EN";
  }

  renderRecentSessions(allSessions);
  updateLevelDisplay();
}

if (languageButton) {
  languageButton.addEventListener("click", () => {
    currentLanguage = currentLanguage === "en" ? "ru" : "en";
    translatePage();
  });
}

function setText(id, value) {
  const element = document.getElementById(id);
  if (element) element.textContent = value;
}

function formatDate(dateString) {
  if (!dateString) return "";

  const date = new Date(dateString);

  return date.toLocaleDateString(
    currentLanguage === "ru" ? "ru-RU" : "en-US",
    {
      day: "numeric",
      month: "short",
      year: "numeric"
    }
  );
}

function updateLevelDisplay() {
  const level = document.getElementById("currentLevel");
  const foot = document.getElementById("levelFoot");

  if (!level || !foot) return;

  const currentLevel = userGoal?.current_level;

  if (!currentLevel || currentLevel === "unknown" || currentLevel === "Not assessed") {
    level.textContent = "—";
    foot.textContent = currentLanguage === "ru"
      ? "Пока не определён"
      : "Not assessed yet";
    return;
  }

  level.textContent = currentLevel;

  foot.textContent = currentLanguage === "ru"
    ? "Результат диагностики"
    : "Diagnostic result";
}

function renderRecentSessions(sessions) {
  const container = document.getElementById("recentSessions");

  if (!container) return;

  container.innerHTML = "";

  if (!sessions || sessions.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";

    const symbol = document.createElement("span");
    symbol.textContent = "❧";

    const message = document.createElement("p");
    message.textContent = currentLanguage === "ru"
      ? "Здесь будут отображаться завершённые занятия."
      : "Your completed speaking sessions will appear here.";

    empty.append(symbol, message);
    container.appendChild(empty);
    return;
  }

  sessions.slice(0, 3).forEach(session => {
    const item = document.createElement("article");
    item.className = "recent-item";

    const details = document.createElement("div");

    const topic = document.createElement("h3");
    topic.textContent = session.topic || (
      currentLanguage === "ru" ? "Практика речи" : "Speaking practice"
    );

    const meta = document.createElement("span");
    meta.className = "recent-meta";

    const duration = Math.max(
      0,
      Math.round((Number(session.duration_seconds) || 0) / 60)
    );

    meta.textContent = `${formatDate(session.created_at)} · ${duration} ${
      currentLanguage === "ru" ? "мин." : "min"
    }`;

    details.append(topic, meta);

    const score = document.createElement("strong");
    score.className = "recent-score";

    score.textContent = session.score !== null && session.score !== undefined
      ? `${Math.round(Number(session.score))}%`
      : "—";

    item.append(details, score);
    container.appendChild(item);
  });
}

function updateStatistics(sessions) {
  const totalSessions = sessions.length;

  const totalSeconds = sessions.reduce((sum, session) => {
    return sum + (Number(session.duration_seconds) || 0);
  }, 0);

  const minutes = Math.round(totalSeconds / 60);

  const scoredSessions = sessions.filter(session =>
    session.score !== null &&
    session.score !== undefined &&
    !Number.isNaN(Number(session.score))
  );

  const average = scoredSessions.length
    ? scoredSessions.reduce((sum, session) => {
        return sum + Number(session.score);
      }, 0) / scoredSessions.length
    : null;

  setText("sessionsCount", totalSessions);
  setText("minutesCount", minutes);
  setText(
    "averageScore",
    average === null ? "—" : `${Math.round(average)}%`
  );

  const progressMessage = document.getElementById("progressMessage");

  if (progressMessage) {
    if (totalSessions === 0) {
      progressMessage.textContent = currentLanguage === "ru"
        ? "Заверши первое занятие, чтобы начать отслеживать свой прогресс."
        : "Complete your first speaking session to start tracking your progress.";
    } else {
      progressMessage.textContent = currentLanguage === "ru"
        ? `Ты уже завершила ${totalSessions} занятий. Продолжай практиковаться!`
        : `You've completed ${totalSessions} sessions. Keep practising!`;
    }
  }

  renderRecentSessions(sessions);
}

async function loadDashboard() {
  const accountLink = document.getElementById("accountLink");
  const client = window.supabaseClient;

  if (!client) {
    console.error("Supabase client was not found.");
    return;
  }

  try {
    const { data: sessionData, error: sessionError } =
      await client.auth.getSession();

    if (sessionError) throw sessionError;

    const session = sessionData?.session;

    if (!session) {
      if (accountLink) {
        accountLink.textContent = currentLanguage === "ru"
          ? "Войти"
          : "Sign in";
      }

      setText(
        "progressMessage",
        currentLanguage === "ru"
          ? "Войди в аккаунт, чтобы сохранять занятия и отслеживать прогресс."
          : "Sign in to save your sessions and track your progress."
      );

      updateLevelDisplay();
      return;
    }

    if (accountLink) {
      accountLink.textContent = currentLanguage === "ru"
        ? "Мой аккаунт"
        : "My account";
    }

    const userId = session.user.id;

    // Load user's learning goal and diagnostic level.
    const { data: goalData, error: goalError } = await client
      .from("user_goals")
      .select("goal, current_level, target_level, daily_minutes")
      .eq("user_id", userId)
      .maybeSingle();

    if (goalError) throw goalError;

    userGoal = goalData || null;
    updateLevelDisplay();

    // Load speaking sessions.
    const { data, error } = await client
      .from("speaking_sessions")
      .select("id, topic, duration_seconds, score, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    allSessions = data || [];
    updateStatistics(allSessions);

  } catch (error) {
    console.error("Dashboard loading error:", error);

    setText(
      "progressMessage",
      currentLanguage === "ru"
        ? "Не удалось загрузить данные. Попробуй обновить страницу."
        : "Could not load your data. Try refreshing the page."
    );
  }
}

translatePage();
loadDashboard();
