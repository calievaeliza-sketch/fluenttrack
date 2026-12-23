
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

function formatDuration(seconds) {
  const value = Number(seconds) || 0;
  const minutes = Math.floor(value / 60);
  const remainingSeconds = value % 60;

  if (minutes === 0) return `${remainingSeconds}s`;
  if (remainingSeconds === 0) return `${minutes} min`;

  return `${minutes}m ${remainingSeconds}s`;
}

function getFeedback(session) {
  return session.feedback && typeof session.feedback === "object"
    ? session.feedback
    : {};
}

function getScore(session) {
  const feedback = getFeedback(session);
  const score = Number(feedback.overall_score);

  return Number.isFinite(score) ? score : null;
}

function getWordCount(session) {
  const feedback = getFeedback(session);
  return Number(feedback.word_count) || 0;
}

function createElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

function createScoreBadge(score) {
  const badge = createElement(
    "span",
    "score-badge",
    score === null ? "Not scored" : `${score}/100`
  );

  if (score !== null) {
    if (score >= 80) badge.classList.add("score-high");
    else if (score >= 60) badge.classList.add("score-medium");
    else badge.classList.add("score-low");
  }

  return badge;
}

function addDetailRow(container, label, value) {
  if (!value) return;

  const row = createElement("div", "detail-row");
  row.append(
    createElement("span", "detail-label", label),
    createElement("span", "detail-value", String(value))
  );

  container.appendChild(row);
}

function addFeedbackSection(container, title, content) {
  if (!content) return;

  const section = createElement("div", "feedback-section");
  section.appendChild(createElement("h4", "", title));

  if (Array.isArray(content)) {
    const list = createElement("ul", "feedback-list");

    content.forEach(item => {
      const li = createElement(
        "li",
        "",
        typeof item === "string" ? item : JSON.stringify(item)
      );
      list.appendChild(li);
    });

    section.appendChild(list);
  } else if (typeof content === "object") {
    const list = createElement("ul", "feedback-list");

    Object.entries(content).forEach(([key, value]) => {
      const li = createElement(
        "li",
        "",
        `${key.replaceAll("_", " ")}: ${
          typeof value === "object" ? JSON.stringify(value) : value
        }`
      );

      list.appendChild(li);
    });

    section.appendChild(list);
  } else {
    section.appendChild(createElement("p", "feedback-text", String(content)));
  }

  container.appendChild(section);
}

function createDetails(session) {
  const feedback = getFeedback(session);
  const details = createElement("div", "session-details");

  addFeedbackSection(
    details,
    "Overall feedback",
    feedback.overall_feedback
  );

  const categories = [
    ["Grammar", feedback.grammar],
    ["Vocabulary", feedback.vocabulary],
    ["Arguments", feedback.arguments],
    ["Examples", feedback.examples],
    ["Coherence", feedback.coherence],
    ["Fluency", feedback.fluency]
  ];

  categories.forEach(([title, data]) => {
    if (!data) return;

    const section = createElement("div", "feedback-section");
    section.appendChild(createElement("h4", "", title));

    if (typeof data === "object") {
      if (data.score !== undefined) {
        section.appendChild(
          createElement("p", "category-score", `Score: ${data.score}/100`)
        );
      }

      if (data.feedback) {
        section.appendChild(
          createElement("p", "feedback-text", String(data.feedback))
        );
      }

      if (Array.isArray(data.corrections)) {
        const list = createElement("ul", "feedback-list");

        data.corrections.forEach(item => {
          list.appendChild(
            createElement(
              "li",
              "",
              typeof item === "string" ? item : JSON.stringify(item)
            )
          );
        });

        section.appendChild(list);
      }
    } else {
      section.appendChild(createElement("p", "feedback-text", String(data)));
    }

    details.appendChild(section);
  });

  addFeedbackSection(
    details,
    "Suggested improvements",
    feedback.next_steps
  );

  addFeedbackSection(
    details,
    "Stronger arguments",
    feedback.stronger_arguments
  );

  if (feedback.improved_answer) {
    const section = createElement("div", "feedback-section");
    section.appendChild(createElement("h4", "", "Improved answer"));
    section.appendChild(
      createElement("p", "improved-answer", String(feedback.improved_answer))
    );
    details.appendChild(section);
  }

  if (session.transcript) {
    const section = createElement("div", "feedback-section");
    section.appendChild(createElement("h4", "", "Your transcript"));
    section.appendChild(
      createElement("p", "transcript-text", session.transcript)
    );
    details.appendChild(section);
  }

  if (feedback.corrected_transcript) {
    const section = createElement("div", "feedback-section");
    section.appendChild(createElement("h4", "", "Corrected transcript"));
    section.appendChild(
      createElement(
        "p",
        "transcript-text",
        String(feedback.corrected_transcript)
      )
    );
    details.appendChild(section);
  }

  if (!details.children.length) {
    details.appendChild(
      createElement(
        "p",
        "feedback-text",
        "No detailed feedback is available for this session."
      )
    );
  }

  return details;
}

function createSessionCard(session) {
  const card = createElement("article", "session-card");

  const top = createElement("div", "session-top");

  const heading = createElement("div", "session-heading");
  heading.append(
    createElement("span", "session-date", formatDate(session.created_at)),
    createElement("h3", "session-title", session.topic || "Speaking practice")
  );

  top.append(heading, createScoreBadge(getScore(session)));

  const meta = createElement("div", "session-meta");

  const wordCount = getWordCount(session);

  meta.append(
    createElement("span", "", `${wordCount} words`),
    createElement("span", "", formatDuration(session.duration_seconds))
  );

  const toggle = createElement("button", "details-button", "View details");
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");

  const details = createDetails(session);
  details.hidden = true;

  toggle.addEventListener("click", () => {
    const isOpen = !details.hidden;

    details.hidden = isOpen;
    toggle.textContent = isOpen ? "View details" : "Hide details";
    toggle.setAttribute("aria-expanded", String(!isOpen));
  });

  card.append(top, meta, toggle, details);

  return card;
}

function updateStatistics(sessions) {
  totalSessions.textContent = sessions.length;

  const words = sessions.map(getWordCount);

  const average = words.length
    ? Math.round(words.reduce((sum, value) => sum + value, 0) / words.length)
    : 0;

  averageWords.textContent = average;

  const totalSeconds = sessions.reduce(
    (sum, session) => sum + (Number(session.duration_seconds) || 0),
    0
  );

  averageDuration.textContent = formatDuration(
    sessions.length ? Math.round(totalSeconds / sessions.length) : 0
  );

  const totalMinutes = Math.round(totalSeconds / 60);

  let totalTime = document.getElementById("totalPracticeTime");

  if (!totalTime) {
    const stats = document.querySelector(".stats");

    if (stats) {
      const card = createElement("article", "stat-card");
      card.append(
        createElement("span", "", "Total practice time"),
        createElement("strong", "", "0 min")
      );

      totalTime = card.querySelector("strong");
      totalTime.id = "totalPracticeTime";

      stats.appendChild(card);
    }
  }

  if (totalTime) {
    totalTime.textContent = `${totalMinutes} min`;
  }
}

async function loadHistory() {
  historyList.className = "history-list";
  historyList.textContent = "Loading your sessions...";

  if (!historyClient) {
    historyList.className = "error";
    historyList.textContent = "Supabase connection unavailable.";
    return;
  }

  try {
    const { data: userData, error: userError } =
      await historyClient.auth.getUser();

    if (userError || !userData.user) {
      historyList.className = "error";
      historyList.textContent =
        "Please log in to view your speaking history.";
      return;
    }

    const { data, error } = await historyClient
      .from("speaking_sessions")
      .select("*")
      .eq("user_id", userData.user.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const sessions = data || [];

    updateStatistics(sessions);

    historyList.innerHTML = "";

    if (!sessions.length) {
      historyList.className = "empty";
      historyList.textContent =
        "You haven't saved any speaking sessions yet. Start practicing to see your progress!";
      return;
    }

    historyList.className = "history-list";

    sessions.forEach(session => {
      historyList.appendChild(createSessionCard(session));
    });

  } catch (error) {
    console.error("History loading error:", error);
    historyList.className = "error";
    historyList.textContent = "Could not load your sessions. Please try again.";
  }
}

loadHistory();
