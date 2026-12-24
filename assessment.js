const client = window.supabaseClient;

const AI_URL =
    "https://fluenttrack-ai.calievaeliza.workers.dev/";

const LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

const $ = id => document.getElementById(id);

const screens = [
    "loadingScreen",
    "welcomeScreen",
    "testScreen",
    "processingScreen",
    "resultScreen"
];

let currentUser = null;
let currentLevel = null;
let targetLevel = null;
let currentPart = 0;
let selectedTest = null;
let recognition = null;
let isRecording = false;
let assessmentSubmitted = false;

const answers = {};

const TESTS = {

    A2: {
        grammar: [
            {
                q: "She ___ to school every day.",
                options: ["go", "goes", "going", "gone"],
                correct: 1
            },
            {
                q: "Yesterday we ___ a film.",
                options: ["watch", "watches", "watched", "watching"],
                correct: 2
            },
            {
                q: "There ___ two books on the table.",
                options: ["is", "am", "are", "was"],
                correct: 2
            },
            {
                q: "I have lived here ___ 2024.",
                options: ["for", "since", "from", "during"],
                correct: 1
            }
        ],
        vocabulary: [
            {
                q: "Choose the opposite of expensive.",
                options: ["cheap", "large", "modern", "popular"],
                correct: 0
            },
            {
                q: "I usually ___ breakfast at 7 a.m.",
                options: ["do", "make", "have", "take"],
                correct: 2
            },
            {
                q: "A person who teaches students is a ___.",
                options: ["driver", "teacher", "waiter", "pilot"],
                correct: 1
            },
            {
                q: "We need an umbrella because it is ___.",
                options: ["sunny", "dry", "windy", "raining"],
                correct: 3
            }
        ],
        reading: {
            text: "Anna recently joined a local sports club. At first, she was nervous because she didn't know anyone. After a few weeks, however, she made new friends and began looking forward to every training session. Although the club is farther from her home than the old one, she believes the journey is worthwhile.",
            questions: [
                {
                    q: "Why was Anna nervous initially?",
                    options: [
                        "She disliked sports.",
                        "She didn't know anyone.",
                        "She was late.",
                        "She was tired."
                    ],
                    correct: 1
                },
                {
                    q: "What changed after a few weeks?",
                    options: [
                        "She stopped training.",
                        "She moved house.",
                        "She made friends.",
                        "She changed clubs."
                    ],
                    correct: 2
                },
                {
                    q: "What does Anna think about the longer journey?",
                    options: [
                        "It is worthwhile.",
                        "It is impossible.",
                        "It is dangerous.",
                        "It is boring."
                    ],
                    correct: 0
                }
            ]
        },
        speaking:
            "Describe a hobby you enjoy. Explain why you started it, what you have learned and how it makes you feel."
    },

    B1: {
        grammar: [
            {
                q: "If I ___ enough money, I will buy a laptop.",
                options: ["have", "had", "would have", "having"],
                correct: 0
            },
            {
                q: "She has worked here ___ three years.",
                options: ["since", "for", "from", "during"],
                correct: 1
            },
            {
                q: "The book ___ by thousands of people every year.",
                options: ["reads", "is read", "is reading", "has read"],
                correct: 1
            },
            {
                q: "I would rather ___ at home tonight.",
                options: ["stay", "to stay", "staying", "stayed"],
                correct: 0
            }
        ],
        vocabulary: [
            {
                q: "She decided to ___ a new skill.",
                options: ["develop", "increase", "grow", "raise"],
                correct: 0
            },
            {
                q: "The meeting was ___ until Monday.",
                options: ["put off", "put out", "put away", "put up"],
                correct: 0
            },
            {
                q: "His explanation was clear and easy to ___.",
                options: ["realize", "understand", "recognize", "notice"],
                correct: 1
            },
            {
                q: "Despite several ___, they completed the project.",
                options: ["difficult", "difficulty", "difficulties", "difficultly"],
                correct: 2
            }
        ],
        reading: {
            text: "Many students believe that spending more hours studying automatically leads to better results. However, researchers suggest that the quality of study time matters more than its length. Regular breaks, active recall and sufficient sleep can improve memory. This does not mean that study time is unimportant, but that students should consider how effectively they use it.",
            questions: [
                {
                    q: "What assumption do many students make?",
                    options: [
                        "Sleep is unnecessary.",
                        "Longer study always means better results.",
                        "Breaks reduce memory.",
                        "Recall is ineffective."
                    ],
                    correct: 1
                },
                {
                    q: "What can improve memory according to the text?",
                    options: [
                        "Avoiding breaks",
                        "Studying all night",
                        "Active recall",
                        "Reading without thinking"
                    ],
                    correct: 2
                },
                {
                    q: "What is the main message?",
                    options: [
                        "Never study for long.",
                        "Only sleep matters.",
                        "Study quality is important.",
                        "Exams are unnecessary."
                    ],
                    correct: 2
                }
            ]
        },
        speaking:
            "Some people believe students should have more free time instead of extra lessons. Do you agree? Give reasons and examples."
    },

    B2: {
        grammar: [
            {
                q: "If she ___ earlier, she would have caught the train.",
                options: ["left", "had left", "would leave", "has left"],
                correct: 1
            },
            {
                q: "Not only ___ late, but he also forgot his notes.",
                options: [
                    "he arrived",
                    "did he arrive",
                    "he did arrive",
                    "arrived he"
                ],
                correct: 1
            },
            {
                q: "The report is believed ___ next week.",
                options: [
                    "to publish",
                    "publishing",
                    "to be published",
                    "being published"
                ],
                correct: 2
            },
            {
                q: "I'd rather you ___ that information private.",
                options: ["keep", "kept", "will keep", "have kept"],
                correct: 1
            }
        ],
        vocabulary: [
            {
                q: "The evidence was insufficient to ___ a conclusion.",
                options: ["draw", "pull", "catch", "take"],
                correct: 0
            },
            {
                q: "Her argument was convincing and highly ___.",
                options: ["persuade", "persuasive", "persuasion", "persuasively"],
                correct: 1
            },
            {
                q: "The company aims to reduce its environmental ___.",
                options: ["impact", "contact", "connection", "relation"],
                correct: 0
            },
            {
                q: "The new policy could ___ significant changes.",
                options: ["bring about", "bring up", "bring out", "bring round"],
                correct: 0
            }
        ],
        reading: {
            text: "The widespread adoption of artificial intelligence has generated both optimism and concern. Supporters argue that automation can increase productivity and allow people to focus on creative tasks. Critics, however, point out that technological progress does not automatically benefit everyone equally. Workers whose jobs are easily automated may face uncertainty, while access to training can determine whether individuals benefit from new opportunities. Consequently, the success of technological innovation should be evaluated not only by efficiency but also by its broader social consequences.",
            questions: [
                {
                    q: "What do supporters of automation emphasize?",
                    options: [
                        "Its potential to improve productivity.",
                        "Its ability to eliminate education.",
                        "Its negative social effects.",
                        "Its lack of practical use."
                    ],
                    correct: 0
                },
                {
                    q: "What concern do critics raise?",
                    options: [
                        "Technology develops too slowly.",
                        "Benefits may be distributed unequally.",
                        "Creativity is always reduced.",
                        "Training is unnecessary."
                    ],
                    correct: 1
                },
                {
                    q: "What does the author suggest?",
                    options: [
                        "Efficiency is the only measure of success.",
                        "Automation should be completely avoided.",
                        "Social consequences should also be considered.",
                        "Workers should reject all innovation."
                    ],
                    correct: 2
                }
            ]
        },
        speaking:
            "To what extent should artificial intelligence be used in education? Discuss its benefits and limitations, and support your opinion with examples."
    },

    C1: {
        grammar: [
            {
                q: "Rarely ___ such a convincing explanation.",
                options: [
                    "I have heard",
                    "have I heard",
                    "I heard have",
                    "heard I have"
                ],
                correct: 1
            },
            {
                q: "Had they anticipated the problem, they ___ differently.",
                options: [
                    "act",
                    "will act",
                    "would have acted",
                    "had acted"
                ],
                correct: 2
            },
            {
                q: "The proposal, controversial ___ it may be, deserves consideration.",
                options: ["although", "despite", "as", "however"],
                correct: 2
            },
            {
                q: "The issue needs ___ before a decision can be made.",
                options: [
                    "to address",
                    "addressing",
                    "address",
                    "to addressing"
                ],
                correct: 1
            }
        ],
        vocabulary: [
            {
                q: "The findings ___ doubt on the previous theory.",
                options: ["cast", "throw", "put", "give"],
                correct: 0
            },
            {
                q: "The apparent contradiction was eventually ___.",
                options: [
                    "reconciled",
                    "reconciliation",
                    "reconcilement",
                    "reconciling"
                ],
                correct: 0
            },
            {
                q: "His conclusions were not ___ by sufficient evidence.",
                options: [
                    "substantiated",
                    "established",
                    "acquired",
                    "assumed"
                ],
                correct: 0
            },
            {
                q: "The reforms had several unintended ___.",
                options: [
                    "consequences",
                    "consequences of",
                    "consequent",
                    "consequential"
                ],
                correct: 0
            }
        ],
        reading: {
            text: "Public discussions of innovation often assume that technological advancement is inherently desirable. Yet this assumption obscures the distinction between what is technically feasible and what is socially beneficial. An innovation may solve an immediate problem while simultaneously creating new dependencies or exacerbating existing inequalities. This does not constitute an argument against innovation itself; rather, it highlights the necessity of examining the institutional and ethical frameworks within which technologies are developed and deployed. The relevant question is not simply whether a technology works, but whose interests it serves and at what cost.",
            questions: [
                {
                    q: "Which assumption does the author challenge?",
                    options: [
                        "All innovation is undesirable.",
                        "Technological progress is inherently beneficial.",
                        "Technology cannot solve problems.",
                        "Ethics prevents innovation."
                    ],
                    correct: 1
                },
                {
                    q: "What distinction is emphasized?",
                    options: [
                        "Innovation and tradition",
                        "Efficiency and productivity",
                        "Technical feasibility and social benefit",
                        "Public and private ownership"
                    ],
                    correct: 2
                },
                {
                    q: "What is the author's main position?",
                    options: [
                        "Technology should be rejected.",
                        "Only technical performance matters.",
                        "Innovation should be evaluated within broader frameworks.",
                        "All inequalities are caused by technology."
                    ],
                    correct: 2
                }
            ]
        },
        speaking:
            "Should societies prioritize technological innovation even when its long-term consequences remain uncertain? Develop a balanced argument, acknowledge counterarguments and justify your position."
    },

    C2: {
        grammar: [
            {
                q: "Only after the evidence emerged ___ the extent of the problem.",
                options: [
                    "they realized",
                    "did they realize",
                    "they did realize",
                    "realized they"
                ],
                correct: 1
            },
            {
                q: "Were it not for his intervention, the negotiations ___.",
                options: [
                    "would have collapsed",
                    "will collapse",
                    "had collapsed",
                    "collapse"
                ],
                correct: 0
            },
            {
                q: "The decision is open to criticism, not least ___ its timing.",
                options: ["because", "due", "given", "owing"],
                correct: 2
            },
            {
                q: "He denied ___ any knowledge of the arrangement.",
                options: ["have", "having", "to have", "had"],
                correct: 1
            }
        ],
        vocabulary: [
            {
                q: "The argument rests on a fundamentally ___ premise.",
                options: [
                    "flawed",
                    "flawless",
                    "flaw",
                    "flawing"
                ],
                correct: 0
            },
            {
                q: "The findings call into question the ___ of the theory.",
                options: [
                    "validity",
                    "validation",
                    "validness",
                    "validating"
                ],
                correct: 0
            },
            {
                q: "His account was at odds ___ the available evidence.",
                options: ["to", "with", "against", "for"],
                correct: 1
            },
            {
                q: "The proposal was rejected on the ___ that it was impractical.",
                options: ["grounds", "basis of", "reason of", "cause of"],
                correct: 0
            }
        ],
        reading: {
            text: "The tendency to interpret complex social phenomena through a single explanatory framework is intellectually appealing precisely because it reduces uncertainty. However, explanatory elegance can come at the expense of empirical adequacy. A theory that accounts for a wide range of observations may nevertheless fail to capture the contingent relationships that produce particular outcomes. Recognizing such limitations does not entail abandoning theoretical generalization; it requires remaining attentive to the conditions under which generalizations hold and the circumstances in which competing interpretations become more persuasive.",
            questions: [
                {
                    q: "Why are single explanatory frameworks appealing?",
                    options: [
                        "They eliminate all errors.",
                        "They reduce uncertainty.",
                        "They explain every outcome.",
                        "They require no evidence."
                    ],
                    correct: 1
                },
                {
                    q: "What is the potential disadvantage of explanatory elegance?",
                    options: [
                        "Excessive empirical detail",
                        "A lack of intellectual appeal",
                        "Insufficient empirical adequacy",
                        "Too many competing theories"
                    ],
                    correct: 2
                },
                {
                    q: "What does the author ultimately recommend?",
                    options: [
                        "Rejecting all generalizations",
                        "Accepting one universal theory",
                        "Ignoring contingent relationships",
                        "Considering the limits of generalizations"
                    ],
                    correct: 3
                }
            ]
        },
        speaking:
            "Is intellectual certainty an obstacle to genuine understanding? Examine the relationship between knowledge, doubt and decision-making, using examples and counterarguments."
    }
};

function showScreen(id) {
    screens.forEach(screen => {
        $(screen).classList.toggle("hidden", screen !== id);
    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function showMessage(text, type = "info") {
    const element = $("message");

    element.textContent = text;
    element.className = `message ${type}`;
}

function escapeHTML(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function getLocalDate() {
    const date = new Date();

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

async function initialize() {

    if (!client) {
        showMessage(
            "Supabase connection is unavailable.",
            "error"
        );
        return;
    }

    try {

        const { data: authData, error: authError } =
            await client.auth.getUser();

        if (authError || !authData?.user) {
            window.location.href = "auth.html";
            return;
        }

        currentUser = authData.user;

        const { data: goal, error } = await client
            .from("user_goals")
            .select(
                "current_level, target_level, " +
                "next_assessment_date, learning_path_active"
            )
            .eq("user_id", currentUser.id)
            .maybeSingle();

        if (error) throw error;

        if (!goal?.learning_path_active) {

            showMessage(
                "Set up your Learning Path before starting an assessment.",
                "info"
            );

            showScreen("welcomeScreen");

            $("welcomeScreen").innerHTML = `
                <div class="panel">
                    <h2>No active learning path</h2>
                    <p>Choose your target level and assessment schedule first.</p>
                    <a href="learning-path.html"
                       class="primary link-button">
                        Set up Learning Path
                    </a>
                </div>
            `;

            return;
        }

        currentLevel = goal.current_level;
        targetLevel = goal.target_level;

        const currentIndex = LEVELS.indexOf(currentLevel);
        const targetIndex = LEVELS.indexOf(targetLevel);

        if (
            currentIndex === -1 ||
            targetIndex !== currentIndex + 1
        ) {

            showScreen("welcomeScreen");

            $("welcomeScreen").innerHTML = `
                <div class="panel">
                    <h2>Choose your next level</h2>
                    <p>
                        This assessment currently supports one
                        CEFR level at a time.
                    </p>
                    <a href="learning-path.html"
                       class="primary link-button">
                        Update Learning Path
                    </a>
                </div>
            `;

            return;
        }

        selectedTest = TESTS[targetLevel];

        if (!selectedTest) {
            throw new Error("Assessment questions are unavailable.");
        }

        $("currentLevel").textContent = currentLevel;
        $("targetLevel").textContent = targetLevel;

        showScreen("welcomeScreen");

        if (
            goal.next_assessment_date &&
            getLocalDate() < goal.next_assessment_date
        ) {

            $("startBtn").disabled = true;
            $("startBtn").textContent = "Assessment not available yet";

            showMessage(
                `Your next assessment is scheduled for ${goal.next_assessment_date}.`,
                "info"
            );
        }

    } catch (error) {

        console.error(error);

        showMessage(
            "Could not load your learning path: " +
            error.message,
            "error"
        );
    }
}

function renderQuestions(part, questions) {

    const container = $("questionsContainer");

    container.innerHTML = "";

    questions.forEach((question, index) => {

        const card = document.createElement("div");

        card.className = "question-card";

        const key = `${part}_${index}`;

        card.innerHTML = `
            <div class="question-number">
                QUESTION ${String(index + 1).padStart(2, "0")}
            </div>

            <div class="question-text">
                ${escapeHTML(question.q)}
            </div>

            <div class="options">
                ${question.options.map((option, optionIndex) => `
                    <label class="option">
                        <input
                            type="radio"
                            name="${key}"
                            value="${optionIndex}"
                            ${answers[key] === optionIndex ? "checked" : ""}
                        >
                        <span>${escapeHTML(option)}</span>
                    </label>
                `).join("")}
            </div>
        `;

        card.querySelectorAll("input").forEach(input => {

            input.addEventListener("change", () => {
                answers[key] = Number(input.value);
            });

        });

        container.appendChild(card);
    });
}

function renderPart() {

    const titles = [
        "Grammar",
        "Vocabulary",
        "Reading",
        "Speaking"
    ];

    $("partNumber").textContent =
        `PART ${currentPart + 1} OF 4`;

    $("partTitle").textContent = titles[currentPart];

    const progress = currentPart * 25;

    $("progressText").textContent = `${progress}%`;
    $("progressFill").style.width = `${progress}%`;

    $("questionsContainer").innerHTML = "";
    $("speakingContainer").classList.add("hidden");
    $("backBtn").classList.toggle("hidden", currentPart === 0);

    $("nextBtn").textContent =
        currentPart === 3
            ? "Finish assessment"
            : "Continue";

    if (currentPart === 0) {

        renderQuestions(
            "grammar",
            selectedTest.grammar
        );

    } else if (currentPart === 1) {

        renderQuestions(
            "vocabulary",
            selectedTest.vocabulary
        );

    } else if (currentPart === 2) {

        const reading = document.createElement("div");

        reading.className = "reading-text";

        reading.textContent = selectedTest.reading.text;

        $("questionsContainer").appendChild(reading);

        renderQuestions(
            "reading",
            selectedTest.reading.questions
        );

    } else {

        $("speakingContainer").classList.remove("hidden");

        $("speakingTopic").textContent =
            selectedTest.speaking;

        updateWordCount();
    }
}

function updateWordCount() {

    const text = $("speakingAnswer").value.trim();

    const count = text
        ? text.split(/\s+/).length
        : 0;

    $("wordCount").textContent =
        `${count} words`;
}

function validatePart() {

    let part = "";
    let questions = [];

    if (currentPart === 0) {
        part = "grammar";
        questions = selectedTest.grammar;
    }

    if (currentPart === 1) {
        part = "vocabulary";
        questions = selectedTest.vocabulary;
    }

    if (currentPart === 2) {
        part = "reading";
        questions = selectedTest.reading.questions;
    }

    if (currentPart < 3) {

        const complete = questions.every((_, index) => {
            return Number.isInteger(answers[`${part}_${index}`]);
        });

        if (!complete) {

            showMessage(
                "Please answer every question before continuing.",
                "error"
            );

            return false;
        }

    } else {

        const words = $("speakingAnswer")
            .value
            .trim()
            .split(/\s+/)
            .filter(Boolean);

        if (words.length < 30) {

            showMessage(
                "Please provide at least 30 words in your answer.",
                "error"
            );

            return false;
        }
    }

    $("message").className = "message hidden";

    return true;
}

function calculateSection(part, questions) {

    let correct = 0;

    questions.forEach((question, index) => {

        if (
            answers[`${part}_${index}`] ===
            question.correct
        ) {
            correct++;
        }
    });

    return Math.round(
        correct / questions.length * 100
    );
}

function getCorrectedText(data, original) {

    return data.corrected_transcript ||
           data.transcript ||
           original;
}

async function analyzeSpeaking(transcript) {

    const response = await fetch(AI_URL, {

        method: "POST",

        headers: {
            "Content-Type": "application/json"
        },

        body: JSON.stringify({
            transcript: transcript,
            topic: selectedTest.speaking,
            mode: "assessment"
        })
    });

    if (!response.ok) {

        throw new Error(
            `AI analysis failed (${response.status}).`
        );
    }

    const data = await response.json();

    let score = Number(data.overall_score);

    if (!Number.isFinite(score)) {
        throw new Error("AI did not return a valid score.");
    }

    // Поддержка шкалы 0–10 и шкалы 0–100.
    if (score >= 0 && score <= 10) {
        score *= 10;
    }

    score = Math.max(
        0,
        Math.min(100, Math.round(score))
    );

    return {
        score,
        feedback:
            data.overall_feedback ||
            data.feedback ||
            "Speaking analysis completed.",
        corrected:
            getCorrectedText(data, transcript),
        nextSteps:
            Array.isArray(data.next_steps)
                ? data.next_steps
                : [],
        details: data
    };
}

async function saveAssessment(result) {

    const payload = {

        user_id: currentUser.id,

        level_before: currentLevel,

        target_level: targetLevel,

        overall_score: result.overall,

        grammar_score: result.grammar,

        vocabulary_score: result.vocabulary,

        reading_score: result.reading,

        speaking_score: result.speaking,

        passed: result.passed,

        transcript: result.transcript,

        answers: {
            responses: answers,
            speaking_answer: result.transcript
        },

        feedback: {
            overall_feedback: result.feedback,
            corrected_transcript: result.corrected,
            next_steps: result.nextSteps,
            ai_analysis: result.details,
            verification: "client_calculated_provisional"
        }
    };

    const { error } = await client
        .from("level_assessments")
        .insert(payload);

    if (error) throw error;
}

function renderResults(result) {

    showScreen("resultScreen");

    $("overallScore").textContent =
        `${result.overall}%`;

    $("resultTitle").textContent =
        result.passed
            ? "Passing requirements met"
            : "Keep developing your skills";

    $("resultDescription").textContent =
        result.passed
            ? "Your result meets the current passing thresholds. It is awaiting progression verification."
            : "Some skills need more practice before progressing.";

    const skills = [
        ["Grammar", result.grammar],
        ["Vocabulary", result.vocabulary],
        ["Reading", result.reading],
        ["Speaking", result.speaking]
    ];

    $("skillResults").innerHTML = skills.map(
        ([name, score]) => {

            const passed = score >= 70;

            return `
                <div class="result-row">

                    <div class="result-row-top">
                        <span>${name}</span>
                        <span>${score}%</span>
                    </div>

                    <div class="score-track">
                        <div
                            class="score-fill ${passed ? "passed" : "failed"}"
                            style="width:${score}%">
                        </div>
                    </div>

                    <div class="status-text">
                        ${passed
                            ? "Meets requirement"
                            : "Needs improvement"}
                    </div>

                </div>
            `;
        }
    ).join("");

    $("speakingFeedback").textContent =
        result.feedback;

    const steps = result.nextSteps.length
        ? result.nextSteps
        : [
            "Review your weakest skill.",
            "Complete your daily speaking challenges.",
            "Practise using detailed answers and examples."
        ];

    $("nextSteps").innerHTML = steps.map(
        step => `
            <div class="step-item">
                ${escapeHTML(step)}
            </div>
        `
    ).join("");

    $("progressText").textContent = "100%";
    $("progressFill").style.width = "100%";
}

async function finishAssessment() {

    if (assessmentSubmitted) return;

    assessmentSubmitted = true;

    showScreen("processingScreen");

    try {

        const grammar = calculateSection(
            "grammar",
            selectedTest.grammar
        );

        const vocabulary = calculateSection(
            "vocabulary",
            selectedTest.vocabulary
        );

        const reading = calculateSection(
            "reading",
            selectedTest.reading.questions
        );

        const transcript =
            $("speakingAnswer").value.trim();

        const ai = await analyzeSpeaking(transcript);

        const speaking = ai.score;

        const overall = Math.round(
            (grammar + vocabulary + reading + speaking) / 4
        );

        const passed =
            overall >= 75 &&
            grammar >= 70 &&
            vocabulary >= 70 &&
            reading >= 70 &&
            speaking >= 70;

        const result = {

            grammar,
            vocabulary,
            reading,
            speaking,
            overall,
            passed,
            transcript,
            feedback: ai.feedback,
            corrected: ai.corrected,
            nextSteps: ai.nextSteps,
            details: ai.details
        };

        await saveAssessment(result);

        renderResults(result);

        $("saveStatus").textContent =
            "Your assessment result has been saved.";

        $("saveStatus").className =
            "message success";

    } catch (error) {

        console.error(error);

        assessmentSubmitted = false;

        showScreen("testScreen");

        showMessage(
            "Could not finish the assessment: " +
            error.message +
            " Your answers are still available. Try again.",
            "error"
        );
    }
}

function initializeSpeech() {

    const SpeechRecognition =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition;

    if (!SpeechRecognition) {

        $("recordBtn").disabled = true;

        $("recordStatus").textContent =
            "Speech recognition is unavailable. You can type your answer.";

        return;
    }

    recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = "";

    $("recordBtn").addEventListener("click", () => {

        if (isRecording) return;

        finalTranscript =
            $("speakingAnswer").value.trim();

        if (finalTranscript) {
            finalTranscript += " ";
        }

        try {

            recognition.start();

            isRecording = true;

            $("recordBtn").disabled = true;
            $("stopBtn").disabled = false;

            $("recordStatus").textContent =
                "Listening...";

        } catch (error) {

            $("recordStatus").textContent =
                "Could not start the microphone.";
        }
    });

    $("stopBtn").addEventListener("click", () => {

        if (recognition && isRecording) {
            recognition.stop();
        }
    });

    recognition.onresult = event => {

        let interim = "";

        for (
            let i = event.resultIndex;
            i < event.results.length;
            i++
        ) {

            const text =
                event.results[i][0].transcript;

            if (event.results[i].isFinal) {

                finalTranscript += text + " ";

            } else {

                interim += text;
            }
        }

        $("speakingAnswer").value =
            finalTranscript + interim;

        updateWordCount();
    };

    recognition.onerror = event => {

        $("recordStatus").textContent =
            "Microphone error: " + event.error;
    };

    recognition.onend = () => {

        isRecording = false;

        $("recordBtn").disabled = false;
        $("stopBtn").disabled = true;

        $("recordStatus").textContent =
            "Recording stopped.";

        $("speakingAnswer").value =
            finalTranscript.trim();

        updateWordCount();
    };
}

$("startBtn").addEventListener("click", () => {

    currentPart = 0;

    showScreen("testScreen");

    renderPart();
});

$("nextBtn").addEventListener("click", () => {

    if (!validatePart()) return;

    if (currentPart < 3) {

        currentPart++;

        renderPart();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    } else {

        finishAssessment();
    }
});

$("backBtn").addEventListener("click", () => {

    if (currentPart > 0) {

        currentPart--;

        renderPart();
    }
});

$("speakingAnswer").addEventListener(
    "input",
    updateWordCount
);

initializeSpeech();
initialize();
