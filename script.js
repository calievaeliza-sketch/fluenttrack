
const translations = {
  en: {
    title: "Speak with confidence.",
    description: "Build fluency, improve pronunciation and prepare for English Olympiads.",
    start: "Start practicing →",
    tag: "YOUR ENGLISH SPEAKING JOURNEY",
    sessions: "Practice sessions",
    minutes: "Minutes practiced",
    level: "Your current level",
    today: "Today's practice",
    topic: "Expressing and supporting your opinion",
    explore: "Explore topic →"
  },
  ru: {
    title: "Говори уверенно.",
    description: "Развивай беглость речи, улучшай произношение и готовься к олимпиадам по английскому.",
    start: "Начать практику →",
    tag: "ТВОЙ ПУТЬ К СВОБОДНОМУ АНГЛИЙСКОМУ",
    sessions: "Практических занятий",
    minutes: "Минут практики",
    level: "Твой текущий уровень",
    today: "Практика на сегодня",
    topic: "Как выражать и аргументировать своё мнение",
    explore: "Открыть тему →"
  }
};

let currentLanguage = "en";

const languageButton = document.getElementById("languageBtn");

languageButton.addEventListener("click", () => {
  currentLanguage = currentLanguage === "en" ? "ru" : "en";

  const t = translations[currentLanguage];

  document.querySelector(".welcome h1").textContent = t.title;
  document.querySelector(".welcome .tag").textContent = t.tag;
  document.querySelector(".welcome > p:not(.tag)").textContent = t.description;
  document.getElementById("startBtn").textContent = t.start;

  const statLabels = document.querySelectorAll(".stats span");
  statLabels[0].textContent = t.sessions;
  statLabels[1].textContent = t.minutes;
  statLabels[2].textContent = t.level;

  document.querySelector(".practice h2").textContent = t.today;
  document.querySelector(".practice p").textContent = t.topic;
  document.getElementById("topicBtn").textContent = t.explore;

  languageButton.textContent = currentLanguage === "en" ? "RU" : "EN";
});

document.getElementById("startBtn").addEventListener("click", () => {
  document.querySelector(".practice").scrollIntoView({
    behavior: "smooth"
  });
});

document.getElementById("topicBtn").addEventListener("click", () => {
  alert(
    currentLanguage === "en"
      ? "Your first speaking topic: Expressing and supporting your opinion. More exercises are coming soon!"
      : "Твоя первая тема: Как выражать и аргументировать своё мнение. Скоро здесь появятся упражнения!"
  );
});
