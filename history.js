
const historyClient = window.supabaseClient;

const historyList = document.getElementById("historyList");
const totalSessions = document.getElementById("totalSessions");
const averageWords = document.getElementById("averageWords");
const averageDuration = document.getElementById("averageDuration");

function formatDate(dateString) {
  return new Date(dateString).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function createSessionCard(session) {
  const card = document.createElement("article");
  card.className = "session-card";

  const title = document.createElement("h3");
  title.textContent = session.topic;

  const meta = document.createElement("div");
  meta.className = "session-meta";

  const date = document.createElement("span");
  date.textContent = formatDate(session.created_at);

  const words = document.createElement("span");
  words.textContent =
    "Words: " + (session.feedback?.word_count ?? 0);

  const duration = document.createElement("span");
  duration.textContent =
    "Duration: " + (session.duration_seconds ?? 0) + " sec";

  meta.append(date, words, duration);

  const score = document.createElement("p");
  score.className = "session-score";
  score.textContent =
    "Structure: " + (session.score ?? 0) + "/4";

  card.append(title, meta, score);

  return card;
}

async function loadHistory() {
  if (!historyClient) {
    historyList.textContent = "Supabase connection unavailable.";
    return;
  }

  const { data: userData, error: userError } =
    await historyClient.auth.getUser();

  if (userError || !userData.user) {
    historyList.textContent =
      "Please log in to view your speaking history.";
    return;
  }

  const { data, error } = await historyClient
    .from("speaking_sessions")
    .select("*")
    .eq("user_id", userData.user.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("History loading error:", error);
    historyList.textContent = "Could not load your sessions.";
    return;
  }

  totalSessions.textContent = data.length;

  const wordValues = data.map(
    session => Number(session.feedback?.word_count ?? 0)
  );

  const durationValues = data.map(
    session => Number(session.duration_seconds ?? 0)
  );

  const wordsAverage = wordValues.length
    ? Math.round(
        wordValues.reduce((sum, value) => sum + value, 0) /
        wordValues.length
      )
    : 0;

  const durationAverage = durationValues.length
    ? Math.round(
        durationValues.reduce((sum, value) => sum + value, 0) /
        durationValues.length
      )
    : 0;

  averageWords.textContent = wordsAverage;
  averageDuration.textContent = durationAverage + " sec";

  historyList.innerHTML = "";

  if (data.length === 0) {
    historyList.textContent =
      "You haven't saved any speaking sessions yet.";
    historyList.className = "empty";
    return;
  }

  historyList.className = "history-list";

  data.forEach(session => {
    historyList.appendChild(createSessionCard(session));
  });
}

loadHistory();
