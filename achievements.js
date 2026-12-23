
const client = window.supabaseClient;

const achievementsGrid = document.getElementById("achievementsGrid");
const achievementCount = document.getElementById("achievementCount");
const achievementMessage = document.getElementById("achievementMessage");
const progressCircle = document.getElementById("progressCircle");
const progressPercent = document.getElementById("progressPercent");

function dateKey(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date) {
  if (!date) return "";

  return new Date(date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

function getScore(session) {
  const score = Number(session.feedback?.overall_score);

  return Number.isFinite(score) ? score : null;
}

function getAchievementData(sessions) {
  const sorted = [...sessions].sort(
    (a, b) => new Date(a.created_at) - new Date(b.created_at)
  );

  const activeDays = [...new Set(
    sorted.map(session => dateKey(session.created_at))
  )].sort();

  const count = sorted.length;

  const achievements = {
    first: {
      unlocked: count >= 1,
      date: count >= 1 ? sorted[0].created_at : null,
      progress: Math.min(count, 1),
      target: 1
    },

    streak3: {
      unlocked: false,
      date: null,
      progress: 0,
      target: 3
    },

    streak7: {
      unlocked: false,
      date: null,
      progress: 0,
      target: 7
    },

    sessions10: {
      unlocked: count >= 10,
      date: count >= 10 ? sorted[9].created_at : null,
      progress: Math.min(count, 10),
      target: 10
    },

    sessions25: {
      unlocked: count >= 25,
      date: count >= 25 ? sorted[24].created_at : null,
      progress: Math.min(count, 25),
      target: 25
    },

    sessions50: {
      unlocked: count >= 50,
      date: count >= 50 ? sorted[49].created_at : null,
      progress: Math.min(count, 50),
      target: 50
    },

    risingStar: {
      unlocked: false,
      date: null,
      progress: 0,
      target: 80
    },

    perfect: {
      unlocked: false,
      date: null,
      progress: 0,
      target: 100
    }
  };

  // Calculate consecutive active-day streaks.
  let currentRun = 0;
  let longestRun = 0;
  let previousDay = null;

  const dayRuns = [];

  activeDays.forEach(day => {
    const currentDate = new Date(`${day}T12:00:00`);

    if (previousDay) {
      const previousDate = new Date(`${previousDay}T12:00:00`);
      const difference = Math.round(
        (currentDate - previousDate) / 86400000
      );

      currentRun = difference === 1 ? currentRun + 1 : 1;
    } else {
      currentRun = 1;
    }

    longestRun = Math.max(longestRun, currentRun);

    dayRuns.push({
      day,
      run: currentRun
    });

    previousDay = day;
  });

  const firstThreeDay = dayRuns.find(item => item.run >= 3);
  const firstSevenDay = dayRuns.find(item => item.run >= 7);

  achievements.streak3.unlocked = Boolean(firstThreeDay);
  achievements.streak3.date = firstThreeDay
    ? new Date(`${firstThreeDay.day}T12:00:00`).toISOString()
    : null;
  achievements.streak3.progress = Math.min(longestRun, 3);

  achievements.streak7.unlocked = Boolean(firstSevenDay);
  achievements.streak7.date = firstSevenDay
    ? new Date(`${firstSevenDay.day}T12:00:00`).toISOString()
    : null;
  achievements.streak7.progress = Math.min(longestRun, 7);

  // Calculate the average AI score over time.
  let scoreTotal = 0;
  let scoredSessions = 0;

  sorted.forEach(session => {
    const score = getScore(session);

    if (score === null) return;

    scoreTotal += score;
    scoredSessions++;

    const average = scoreTotal / scoredSessions;

    if (average >= 80 && !achievements.risingStar.unlocked) {
      achievements.risingStar.unlocked = true;
      achievements.risingStar.date = session.created_at;
    }

    achievements.risingStar.progress = Math.min(
      Math.round(average),
      80
    );

    if (score >= 100 && !achievements.perfect.unlocked) {
      achievements.perfect.unlocked = true;
      achievements.perfect.date = session.created_at;
    }
  });

  if (scoredSessions === 0) {
    achievements.risingStar.progress = 0;
  }

  return achievements;
}

const achievementDefinitions = [
  {
    id: "first",
    icon: "🚀",
    title: "First Steps",
    description: "Complete your first speaking practice.",
    status: "Your journey begins here."
  },
  {
    id: "streak3",
    icon: "🔥",
    title: "3-Day Streak",
    description: "Practise English for 3 consecutive days.",
    status: "Build your consistency."
  },
  {
    id: "streak7",
    icon: "⚡",
    title: "Week Warrior",
    description: "Practise English for 7 consecutive days.",
    status: "A full week of dedication."
  },
  {
    id: "sessions10",
    icon: "🎯",
    title: "Dedicated Learner",
    description: "Complete 10 speaking sessions.",
    status: "Keep building your experience."
  },
  {
    id: "sessions25",
    icon: "🏅",
    title: "Consistent Speaker",
    description: "Complete 25 speaking sessions.",
    status: "You're building a strong habit."
  },
  {
    id: "sessions50",
    icon: "🏆",
    title: "Speaking Master",
    description: "Complete 50 speaking sessions.",
    status: "A major milestone."
  },
  {
    id: "risingStar",
    icon: "⭐",
    title: "Rising Star",
    description: "Reach an average AI Score of 80 or higher.",
    status: "Your speaking skills are growing."
  },
  {
    id: "perfect",
    icon: "💎",
    title: "Perfect Performance",
    description: "Receive an AI Score of 100.",
    status: "One outstanding performance."
  }
];

function renderAchievements(data) {
  const unlockedCount = achievementDefinitions.filter(
    item => data[item.id].unlocked
  ).length;

  const percentage = Math.round(
    (unlockedCount / achievementDefinitions.length) * 100
  );

  achievementCount.textContent =
    `${unlockedCount} / ${achievementDefinitions.length} unlocked`;

  progressPercent.textContent = `${percentage}%`;

  progressCircle.style.background =
    `conic-gradient(#607b9f ${percentage * 3.6}deg, #e9edf3 0deg)`;

  if (unlockedCount === achievementDefinitions.length) {
    achievementMessage.textContent =
      "Amazing! You've unlocked every achievement.";
  } else if (unlockedCount === 0) {
    achievementMessage.textContent =
      "Complete your first speaking session to begin.";
  } else {
    achievementMessage.textContent =
      `${achievementDefinitions.length - unlockedCount} more achievements waiting for you.`;
  }

  document.getElementById("totalCount").textContent =
    `${achievementDefinitions.length} awards`;

  achievementsGrid.innerHTML = achievementDefinitions.map(item => {
    const achievement = data[item.id];
    const unlocked = achievement.unlocked;

    const progress = achievement.target
      ? Math.min(
          100,
          (achievement.progress / achievement.target) * 100
        )
      : 0;

    const statusText = unlocked
      ? "✓ Unlocked"
      : "🔒 Locked";

    const detailText = unlocked
      ? `Unlocked ${formatDate(achievement.date)}`
      : item.status;

    const progressText = !unlocked && achievement.target > 1
      ? `<div class="award-progress">
           <div class="award-progress-fill" style="width: ${progress}%"></div>
         </div>
         <span class="award-date">${achievement.progress} / ${achievement.target}</span>`
      : "";

    return `
      <article class="achievement-card ${unlocked ? "unlocked" : "locked"}">
        <div class="award-icon">${item.icon}</div>

        <div class="award-content">
          <h3>${item.title}</h3>
          <p>${item.description}</p>
          <span class="award-status">${statusText}</span>
          <span class="award-date">${detailText}</span>
          ${progressText}
        </div>
      </article>
    `;
  }).join("");
}

async function loadAchievements() {
  try {
    if (!client) {
      throw new Error("Supabase client is not available.");
    }

    const { data: userData, error: userError } =
      await client.auth.getUser();

    if (userError) throw userError;

    const user = userData.user;

    if (!user) {
      window.location.href = "auth.html";
      return;
    }

    const { data: sessions, error } = await client
      .from("speaking_sessions")
      .select("id, created_at, feedback")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true });

    if (error) throw error;

    const achievementData = getAchievementData(sessions || []);

    renderAchievements(achievementData);

  } catch (error) {
    console.error("Achievements error:", error);

    achievementsGrid.innerHTML = `
      <div class="error-message">
        Could not load achievements. Please refresh the page.
      </div>
    `;
  }
}

loadAchievements();
