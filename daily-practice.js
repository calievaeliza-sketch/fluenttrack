"use strict";

/* =========================================
   FLUENTTRACK — DAILY PRACTICE
   Version 1.0
   Exercise 1: Quick Response
   ========================================= */

const WORKER_URL =
    "https://fluenttrack-ai.calievaeliza.workers.dev";

const TRANSCRIBE_URL =
    `${WORKER_URL}/transcribe`;

const PRONUNCIATION_URL =
    `${WORKER_URL}/pronunciation`;

const ANALYSIS_URL =
    `${WORKER_URL}/`;

const PREPARATION_TIME = 5;
const RECORDING_TIME = 30;

const LEVELS = [
    "A1",
    "A2",
    "B1",
    "B1+",
    "B2",
    "C1",
    "C2"
];

const $ = id => document.getElementById(id);

/* =========================================
   APPLICATION STATE
   ========================================= */

let client = null;
let currentUser = null;
let currentLevel = null;

let currentQuestion = "";
let exerciseCompleted = false;

let currentStream = null;
let mediaRecorder = null;
let audioChunks = [];
let recordedAudio = null;

let timerInterval = null;
let preparationInterval = null;

let isRecording = false;
let isPreparing = false;
let isTranscribing = false;
let isAnalyzing = false;

let latestTextFeedback = null;
let latestPronunciation = null;

let audioContext = null;
let analyser = null;
let microphoneSource = null;
let voiceDetectionFrame = null;

let recordingStartedAt = 0;
let firstSpeechAt = null;
let measuredResponseDelay = null;

let operationId = 0;

/* =========================================
   QUESTIONS BY LEVEL
   ========================================= */

const QUICK_QUESTIONS = {
    A1: [
        "What do you usually eat for breakfast?",
        "Tell me about your favourite day of the week.",
        "What do you like doing after school?",
        "Describe your favourite room.",
        "What is your favourite season and why?",
        "Tell me about a person you like.",
        "What do you usually do in the evening?",
        "Describe your favourite food."
    ],

    A2: [
        "What would you like to do next weekend?",
        "Describe a place you enjoy visiting.",
        "What makes a good friend?",
        "Tell me about something new you want to learn.",
        "Would you rather live in a city or a village?",
        "What do you usually do when you feel bored?",
        "Describe a perfect school day.",
        "What would you buy with fifty dollars?"
    ],

    B1: [
        "Is it better to study alone or with other people?",
        "What skill would you like to develop this year?",
        "Should students have less homework?",
        "What makes someone a good leader?",
        "Would you prefer to travel alone or with friends?",
        "Is technology making everyday life easier?",
        "What is more important: talent or hard work?",
        "Describe one thing you would change about your school."
    ],

    "B1+": [
        "Is failure necessary for success?",
        "Should teenagers start learning about business at school?",
        "Would you rather have more free time or more money?",
        "Can social media be useful for education?",
        "What makes a person independent?",
        "Is it better to plan everything or be spontaneous?",
        "Should people always follow their dreams?",
        "How can students become more confident?"
    ],

    B2: [
        "Is discipline more important than motivation?",
        "Should schools teach practical life skills?",
        "Can artificial intelligence improve education?",
        "Is success mainly determined by individual effort?",
        "Would you choose a secure career or a risky opportunity?",
        "Does competition help people perform better?",
        "Should teenagers be encouraged to start businesses?",
        "Is being busy the same as being productive?"
    ],

    C1: [
        "Does modern education reward creativity sufficiently?",
        "Is uncertainty necessary for personal development?",
        "Should society value ambition more than stability?",
        "Can technological progress reduce inequality?",
        "Is adaptability more valuable than specialised knowledge?",
        "Does individual success depend on collective support?",
        "Should people prioritise meaningful work over financial security?",
        "Can failure be more educational than success?"
    ],

    C2: [
        "Does convenience gradually undermine human independence?",
        "Can ambition become counterproductive?",
        "Is knowledge valuable without practical application?",
        "Does innovation necessarily improve quality of life?",
        "Should uncertainty be embraced rather than eliminated?",
        "Can objectivity exist without acknowledging personal bias?",
        "Is freedom possible without responsibility?",
        "Does technological efficiency come at a social cost?"
    ]
};

/* =========================================
   UTILITIES
   ========================================= */

function setText(id, value) {
    const element = $(id);

    if (element) {
        element.textContent = value;
    }
}

function show(id) {
    const element = $(id);

    if (element) {
        element.hidden = false;
    }
}

function hide(id) {
    const element = $(id);

    if (element) {
        element.hidden = true;
    }
}

function disable(id, value = true) {
    const element = $(id);

    if (element) {
        element.disabled = value;
    }
}

function wait(milliseconds) {
    return new Promise(resolve => {
        setTimeout(resolve, milliseconds);
    });
}

function setMessage(message, type = "normal") {
    const element = $("quickMessage");

    if (!element) return;

    element.textContent = message;

    if (type === "error") {
        element.style.color = "#b85e5e";
    } else if (type === "success") {
        element.style.color = "#568466";
    } else {
        element.style.color = "";
    }
}

function setStatus(message) {
    setText("practiceStatus", message);
}

function normalizeLevel(value) {
    const level = String(value || "")
        .toUpperCase()
        .replace(/\s+/g, "");

    return LEVELS.includes(level) ? level : null;
}

function getTodayKey() {
    const date = new Date();

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1)
        .padStart(2, "0");

    const day = String(date.getDate())
        .padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function hashString(value) {
    let hash = 0;

    for (let i = 0; i < value.length; i++) {
        hash =
            (hash * 31 + value.charCodeAt(i)) >>> 0;
    }

    return hash;
}

function formatTimer(seconds) {
    const safe = Math.max(0, Math.ceil(seconds));

    const minutes = String(
        Math.floor(safe / 60)
    ).padStart(2, "0");

    const remaining = String(
        safe % 60
    ).padStart(2, "0");

    return `${minutes}:${remaining}`;
}

function formatPercent(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return `${Math.round(number)}%`;
}

function formatTenScore(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "—";
    }

    return `${number.toFixed(1)}/10`;
}

function getPronunciationPercent(value) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return null;
    }

    if (number >= 0 && number <= 1) {
        return Math.round(number * 100);
    }

    if (number >= 0 && number <= 100) {
        return Math.round(number);
    }

    return null;
}

/* =========================================
   SUPABASE CONNECTION
   ========================================= */

async function connectSupabase() {
    for (let attempt = 0; attempt < 50; attempt++) {
        if (
            window.supabaseClient &&
            window.supabaseClient.auth
        ) {
            client = window.supabaseClient;
            return client;
        }

        await wait(100);
    }

    throw new Error(
        "Supabase connection is unavailable."
    );
}

async function loadCurrentUser() {
    await connectSupabase();

    const {
        data,
        error
    } = await client.auth.getUser();

    if (error) {
        throw error;
    }

    if (!data?.user) {
        throw new Error(
            "Please sign in to start daily practice."
        );
    }

    currentUser = data.user;

    return currentUser;
}

async function loadLearningLevel() {
    const {
        data,
        error
    } = await client
        .from("user_goals")
        .select("current_level, target_level, learning_path_active")
        .eq("user_id", currentUser.id)
        .maybeSingle();

    if (error) {
        throw error;
    }

    if (!data) {
        throw new Error(
            "Complete your diagnostic test and set up your learning path first."
        );
    }

    if (!data.learning_path_active) {
        throw new Error(
            "Your learning path is not active."
        );
    }

    const level = normalizeLevel(
        data.current_level
    );

    if (!level) {
        throw new Error(
            "Your current English level could not be loaded."
        );
    }

    currentLevel = level;

    setText("currentLevel", currentLevel);

    return currentLevel;
}

/* =========================================
   DAILY QUESTION
   ========================================= */

function chooseDailyQuestion() {
    const questions =
        QUICK_QUESTIONS[currentLevel];

    if (!questions?.length) {
        throw new Error(
            "No questions are available for this level."
        );
    }

    const seed = hashString(
        `${currentUser.id}-${currentLevel}-${getTodayKey()}`
    );

    const index = seed % questions.length;

    currentQuestion = questions[index];

    setText("questionText", currentQuestion);

    return currentQuestion;
}

/* =========================================
   DAILY PROGRESS
   VERSION 1: CURRENT PAGE SESSION ONLY
   ========================================= */

function updateDailyProgress() {
    const completed = exerciseCompleted ? 1 : 0;
    const total = 5;

    const percent = Math.round(
        (completed / total) * 100
    );

    setText(
        "completedCount",
        `${completed}/${total}`
    );

    setText(
        "progressPercent",
        `${percent}%`
    );

    const fill = $("progressFill");

    if (fill) {
        fill.style.width = `${percent}%`;
    }

    const card = $("exercise-quick");

    if (card) {
        card.classList.toggle(
            "completed",
            exerciseCompleted
        );
    }
}

function renderPracticeDate() {
    const formatted = new Date()
        .toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "short"
        });

    setText("practiceDate", formatted);
}

/* =========================================
   AUDIO CLEANUP
   ========================================= */

function clearAllTimers() {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    if (preparationInterval) {
        clearInterval(preparationInterval);
        preparationInterval = null;
    }
}

async function stopVoiceDetection() {
    if (voiceDetectionFrame) {
        cancelAnimationFrame(
            voiceDetectionFrame
        );

        voiceDetectionFrame = null;
    }

    try {
        microphoneSource?.disconnect();
    } catch (_) {}

    microphoneSource = null;
    analyser = null;

    if (audioContext) {
        try {
            await audioContext.close();
        } catch (_) {}
    }

    audioContext = null;
}

function stopMicrophoneTracks() {
    if (!currentStream) return;

    currentStream
        .getTracks()
        .forEach(track => track.stop());

    currentStream = null;
}

async function releaseAudio() {
    await stopVoiceDetection();
    stopMicrophoneTracks();
}

/* =========================================
   AUDIO FORMAT
   ========================================= */

function getSupportedMimeType() {
    const formats = [
        "audio/webm;codecs=opus",
        "audio/ogg;codecs=opus",
        "audio/mp4",
        "audio/webm"
    ];

    for (const format of formats) {
        if (
            typeof MediaRecorder !== "undefined" &&
            MediaRecorder.isTypeSupported(format)
        ) {
            return format;
        }
    }

    return "";
}

/* =========================================
   VOICE ONSET DETECTION

   Estimates how quickly the user begins
   speaking after recording starts.

   This is a simple microphone-energy estimate,
   not a professional voice activity detector.
   ========================================= */

async function startVoiceDetection(stream) {
    try {
        const AudioContextClass =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioContextClass) {
            return;
        }

        audioContext = new AudioContextClass();

        if (audioContext.state === "suspended") {
            await audioContext.resume();
        }

        microphoneSource =
            audioContext.createMediaStreamSource(
                stream
            );

        analyser = audioContext.createAnalyser();

        analyser.fftSize = 1024;

        microphoneSource.connect(analyser);

        const samples = new Float32Array(
            analyser.fftSize
        );

        let consecutiveFrames = 0;

        function detect() {
            if (
                !isRecording ||
                !analyser ||
                firstSpeechAt !== null
            ) {
                return;
            }

            analyser.getFloatTimeDomainData(
                samples
            );

            let sum = 0;

            for (const sample of samples) {
                sum += sample * sample;
            }

            const rms = Math.sqrt(
                sum / samples.length
            );

            if (rms > 0.025) {
                consecutiveFrames++;
            } else {
                consecutiveFrames = 0;
            }

            if (consecutiveFrames >= 3) {
                firstSpeechAt = performance.now();

                measuredResponseDelay = Math.max(
                    0,
                    (firstSpeechAt -
                        recordingStartedAt) /
                        1000
                );

                return;
            }

            voiceDetectionFrame =
                requestAnimationFrame(detect);
        }

        detect();
    } catch (error) {
        console.warn(
            "Response delay measurement unavailable:",
            error
        );

        measuredResponseDelay = null;
    }
}

/* =========================================
   CONVERT RECORDING TO WAV PCM16

   Browser recording:
   WebM / Ogg / MP4

   Server recording:
   Mono WAV PCM16
   ========================================= */

async function convertToWav(blob) {
    const AudioContextClass =
        window.AudioContext ||
        window.webkitAudioContext;

    if (!AudioContextClass) {
        throw new Error(
            "Audio conversion is not supported."
        );
    }

    const context = new AudioContextClass();

    try {
        const arrayBuffer =
            await blob.arrayBuffer();

        const decoded =
            await context.decodeAudioData(
                arrayBuffer.slice(0)
            );

        const channelCount =
            decoded.numberOfChannels;

        const sampleRate =
            decoded.sampleRate;

        const sampleCount =
            decoded.length;

        const mono =
            new Float32Array(sampleCount);

        for (
            let channel = 0;
            channel < channelCount;
            channel++
        ) {
            const channelData =
                decoded.getChannelData(channel);

            for (
                let i = 0;
                i < sampleCount;
                i++
            ) {
                mono[i] +=
                    channelData[i] / channelCount;
            }
        }

        const bytesPerSample = 2;

        const dataSize =
            sampleCount * bytesPerSample;

        const buffer =
            new ArrayBuffer(44 + dataSize);

        const view =
            new DataView(buffer);

        function writeString(offset, value) {
            for (
                let i = 0;
                i < value.length;
                i++
            ) {
                view.setUint8(
                    offset + i,
                    value.charCodeAt(i)
                );
            }
        }

        writeString(0, "RIFF");

        view.setUint32(
            4,
            36 + dataSize,
            true
        );

        writeString(8, "WAVE");
        writeString(12, "fmt ");

        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, 1, true);

        view.setUint32(
            24,
            sampleRate,
            true
        );

        view.setUint32(
            28,
            sampleRate * 2,
            true
        );

        view.setUint16(32, 2, true);
        view.setUint16(34, 16, true);

        writeString(36, "data");

        view.setUint32(
            40,
            dataSize,
            true
        );

        let offset = 44;

        for (let i = 0; i < mono.length; i++) {
            const sample = Math.max(
                -1,
                Math.min(1, mono[i])
            );

            const pcm = sample < 0
                ? sample * 32768
                : sample * 32767;

            view.setInt16(
                offset,
                pcm,
                true
            );

            offset += 2;
        }

        return new Blob(
            [buffer],
            { type: "audio/wav" }
        );
    } finally {
        try {
            await context.close();
        } catch (_) {}
    }
}

/* =========================================
   WORKER REQUESTS
   ========================================= */

async function readWorkerResponse(response) {
    const raw = await response.text();

    let data;

    try {
        data = JSON.parse(raw);
    } catch (_) {
        throw new Error(
            `Server returned an invalid response (HTTP ${response.status}).`
        );
    }

    if (!response.ok || !data?.success) {
        throw new Error(
            data?.error ||
            data?.message ||
            `Request failed (HTTP ${response.status}).`
        );
    }

    return data;
}

async function postAudio(
    endpoint,
    audio,
    referenceText = null
) {
    const maximumAttempts = 2;

    for (
        let attempt = 1;
        attempt <= maximumAttempts;
        attempt++
    ) {
        const form = new FormData();

        form.append(
            "audio",
            audio,
            "recording.wav"
        );

        if (referenceText !== null) {
            form.append(
                "text",
                referenceText
            );
        }

        try {
            const response = await fetch(
                endpoint,
                {
                    method: "POST",
                    body: form
                }
            );

            if (
                [502, 503, 504].includes(
                    response.status
                ) &&
                attempt < maximumAttempts
            ) {
                await wait(3000);
                continue;
            }

            return await readWorkerResponse(
                response
            );
        } catch (error) {
            if (
                error instanceof TypeError &&
                attempt < maximumAttempts
            ) {
                await wait(3000);
                continue;
            }

            throw error;
        }
    }

    throw new Error(
        "The audio service is temporarily unavailable."
    );
}

/* =========================================
   WHISPER TRANSCRIPTION
   ========================================= */

async function transcribeRecording() {
    if (!recordedAudio) {
        throw new Error(
            "No recorded audio is available."
        );
    }

    const data = await postAudio(
        TRANSCRIBE_URL,
        recordedAudio
    );

    const transcript =
        typeof data.transcript === "string"
            ? data.transcript.trim()
            : "";

    if (!transcript) {
        throw new Error(
            "No speech was detected. Please try again."
        );
    }

    return transcript;
}

/* =========================================
   TEXT-BASED SPEAKING ANALYSIS
   ========================================= */

async function requestSpeakingAnalysis(
    transcript
) {
    const response = await fetch(
        ANALYSIS_URL,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                transcript,
                topic: currentQuestion,
                duration_seconds: RECORDING_TIME
            })
        }
    );

    const data =
        await readWorkerResponse(response);

    if (!data.feedback) {
        throw new Error(
            "Speaking feedback is missing."
        );
    }

    return data.feedback;
}

/* =========================================
   PRONUNCIATION ANALYSIS
   ========================================= */

async function requestPronunciation(
    transcript
) {
    if (!recordedAudio) {
        throw new Error(
            "Recorded audio is unavailable."
        );
    }

    const data = await postAudio(
        PRONUNCIATION_URL,
        recordedAudio,
        transcript
    );

    if (
        !data.pronunciationEvaluated ||
        !data.pronunciation
    ) {
        throw new Error(
            "Pronunciation could not be evaluated."
        );
    }

    return data.pronunciation;
}

/* =========================================
   OPEN QUICK RESPONSE
   ========================================= */

function openQuickResponse() {
    if (!currentLevel) return;

    if (exerciseCompleted) {
        setStatus(
            "You have already completed Quick Response in this session."
        );

        return;
    }

    hide("exerciseList");
    show("quickWorkspace");

    hide("transcriptSection");
    hide("quickFeedback");
    hide("stopQuickBtn");
    hide("recordingIndicator");

    show("startQuickBtn");

    disable("startQuickBtn", false);
    disable("closeExercise", false);

    setText(
        "exerciseTimer",
        formatTimer(RECORDING_TIME)
    );

    setText(
        "timerLabel",
        "SPEAKING TIME"
    );

    setText(
        "questionText",
        currentQuestion
    );

    setMessage("");

    $("quickWorkspace")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* =========================================
   PREPARATION: 5 SECONDS
   ========================================= */

async function startQuickExercise() {
    if (
        isPreparing ||
        isRecording ||
        isTranscribing ||
        isAnalyzing
    ) {
        return;
    }

    if (
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined"
    ) {
        setMessage(
            "Audio recording is not supported in this browser.",
            "error"
        );

        return;
    }

    operationId++;

    const thisOperation = operationId;

    recordedAudio = null;
    audioChunks = [];

    latestTextFeedback = null;
    latestPronunciation = null;

    firstSpeechAt = null;
    measuredResponseDelay = null;

    hide("transcriptSection");
    hide("quickFeedback");

    disable("startQuickBtn");
    disable("closeExercise");

    setMessage(
        "Allow microphone access to continue."
    );

    try {
        currentStream =
            await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });

        if (thisOperation !== operationId) {
            await releaseAudio();
            return;
        }

        isPreparing = true;

        let remaining = PREPARATION_TIME;

        setText(
            "timerLabel",
            "PREPARE"
        );

        setText(
            "exerciseTimer",
            `00:0${remaining}`
        );

        setMessage(
            "Read the question and prepare your answer."
        );

        preparationInterval = setInterval(
            async () => {
                if (
                    thisOperation !== operationId
                ) {
                    clearAllTimers();
                    return;
                }

                remaining--;

                setText(
                    "exerciseTimer",
                    `00:0${Math.max(0, remaining)}`
                );

                if (remaining <= 0) {
                    clearInterval(
                        preparationInterval
                    );

                    preparationInterval = null;

                    isPreparing = false;

                    await beginRecording(
                        thisOperation
                    );
                }
            },
            1000
        );
    } catch (error) {
        console.error(
            "Microphone error:",
            error
        );

        isPreparing = false;

        await releaseAudio();

        disable("startQuickBtn", false);
        disable("closeExercise", false);

        setMessage(
            "Microphone access was not available. Check your browser permissions and try again.",
            "error"
        );
    }
}

/* =========================================
   RECORDING: 30 SECONDS
   ========================================= */

async function beginRecording(thisOperation) {
    if (
        !currentStream ||
        thisOperation !== operationId
    ) {
        return;
    }

    try {
        const mimeType =
            getSupportedMimeType();

        mediaRecorder = mimeType
            ? new MediaRecorder(
                currentStream,
                { mimeType }
            )
            : new MediaRecorder(
                currentStream
            );

        audioChunks = [];

        mediaRecorder.ondataavailable =
            event => {
                if (event.data?.size > 0) {
                    audioChunks.push(
                        event.data
                    );
                }
            };

        mediaRecorder.onerror = event => {
            console.error(
                "Recording error:",
                event
            );
        };

        mediaRecorder.start(250);

        isRecording = true;

        recordingStartedAt =
            performance.now();

        firstSpeechAt = null;
        measuredResponseDelay = null;

        hide("startQuickBtn");
        show("stopQuickBtn");
        show("recordingIndicator");

        disable("stopQuickBtn", false);

        setText(
            "timerLabel",
            "SPEAKING"
        );

        setText(
            "exerciseTimer",
            formatTimer(RECORDING_TIME)
        );

        setMessage(
            "Speak naturally. Give a reason or a short example."
        );

        startVoiceDetection(
            currentStream
        );

        timerInterval = setInterval(() => {
            if (!isRecording) return;

            const elapsed =
                (performance.now() -
                    recordingStartedAt) /
                1000;

            const remaining = Math.max(
                0,
                RECORDING_TIME - elapsed
            );

            setText(
                "exerciseTimer",
                formatTimer(remaining)
            );

            if (remaining <= 0) {
                stopQuickRecording();
            }
        }, 200);
    } catch (error) {
        console.error(
            "Could not start recording:",
            error
        );

        isRecording = false;

        await releaseAudio();

        hide("recordingIndicator");
        hide("stopQuickBtn");
        show("startQuickBtn");

        disable("startQuickBtn", false);
        disable("closeExercise", false);

        setMessage(
            "Could not start recording. Please try again.",
            "error"
        );
    }
}

/* =========================================
   WAIT FOR RECORDER TO FINISH
   ========================================= */

function finishMediaRecorder() {
    return new Promise((resolve, reject) => {
        if (
            !mediaRecorder ||
            mediaRecorder.state === "inactive"
        ) {
            resolve();
            return;
        }

        const recorder = mediaRecorder;

        recorder.onstop = () => {
            resolve();
        };

        recorder.onerror = event => {
            reject(
                event.error ||
                new Error("Recording failed.")
            );
        };

        try {
            recorder.stop();
        } catch (error) {
            reject(error);
        }
    });
}

/* =========================================
   STOP RECORDING + AUTOMATIC WHISPER
   ========================================= */

async function stopQuickRecording() {
    if (!isRecording) return;

    isRecording = false;
    isTranscribing = true;

    clearAllTimers();

    disable("stopQuickBtn");
    disable("closeExercise");

    hide("recordingIndicator");

    setText(
        "timerLabel",
        "PROCESSING"
    );

    setMessage(
        "Processing your recording..."
    );

    try {
        await stopVoiceDetection();

        await finishMediaRecorder();

        stopMicrophoneTracks();

        const mimeType =
            mediaRecorder?.mimeType ||
            audioChunks[0]?.type ||
            "audio/webm";

        const rawAudio = new Blob(
            audioChunks,
            { type: mimeType }
        );

        if (rawAudio.size === 0) {
            throw new Error(
                "The recording is empty."
            );
        }

        setMessage(
            "Converting your recording..."
        );

        recordedAudio =
            await convertToWav(rawAudio);

        console.log(
            "Quick Response WAV:",
            {
                type: recordedAudio.type,
                size: recordedAudio.size
            }
        );

        setMessage(
            "Transcribing your answer with Whisper..."
        );

        const transcript =
            await transcribeRecording();

        $("quickTranscript").value =
            transcript;

        show("transcriptSection");

        hide("stopQuickBtn");
        hide("startQuickBtn");

        setText(
            "timerLabel",
            "COMPLETE"
        );

        setMessage(
            "Your transcript is ready. Check it and correct any mistakes before analysis.",
            "success"
        );
    } catch (error) {
        console.error(
            "Quick Response transcription error:",
            error
        );

        await releaseAudio();

        $("quickTranscript").value = "";

        show("transcriptSection");
        show("startQuickBtn");

        hide("stopQuickBtn");

        disable("startQuickBtn", false);

        setMessage(
            `Transcription failed: ${error.message} You can type your answer manually, but pronunciation requires a valid recording.`,
            "error"
        );
    } finally {
        isTranscribing = false;

        disable("closeExercise", false);

        mediaRecorder = null;
    }
}

/* =========================================
   FEEDBACK HELPERS
   ========================================= */

function getCriteria(feedback) {
    if (
        feedback?.criteria &&
        typeof feedback.criteria === "object"
    ) {
        return feedback.criteria;
    }

    if (
        feedback?.scores &&
        typeof feedback.scores === "object"
    ) {
        return feedback.scores;
    }

    return feedback || {};
}

function getCriterion(
    criteria,
    names
) {
    for (const name of names) {
        if (criteria[name] !== undefined) {
            const value = criteria[name];

            if (
                typeof value === "object" &&
                value !== null
            ) {
                return (
                    value.score ??
                    value.value ??
                    null
                );
            }

            return value;
        }
    }

    return null;
}

function renderList(id, value) {
    const container = $(id);

    if (!container) return;

    container.replaceChildren();

    if (
        Array.isArray(value) &&
        value.length
    ) {
        const list =
            document.createElement("ul");

        value.forEach(item => {
            const li =
                document.createElement("li");

            if (typeof item === "string") {
                li.textContent = item;
            } else if (
                item &&
                typeof item === "object"
            ) {
                li.textContent =
                    item.message ||
                    item.feedback ||
                    item.description ||
                    JSON.stringify(item);
            }

            if (li.textContent) {
                list.appendChild(li);
            }
        });

        if (list.children.length) {
            container.appendChild(list);
            return;
        }
    }

    if (typeof value === "string" && value) {
        container.textContent = value;
        return;
    }

    container.textContent =
        "No specific feedback available.";
}

function renderBetterAnswer(feedback) {
    const container =
        $("quickBetterAnswer");

    if (!container) return;

    container.replaceChildren();

    const value =
        feedback.improved_answer ??
        feedback.better_answer ??
        feedback.model_answer ??
        feedback.improved_version ??
        feedback.example_answer ??
        feedback.example ??
        null;

    if (typeof value === "string") {
        container.textContent = value;
        return;
    }

    if (Array.isArray(value)) {
        renderList(
            "quickBetterAnswer",
            value
        );

        return;
    }

    container.textContent =
        "No alternative answer was returned.";
}

/* =========================================
   RENDER TEXT FEEDBACK
   ========================================= */

function renderTextFeedback(feedback) {
    const criteria =
        getCriteria(feedback);

    const fluency = getCriterion(
        criteria,
        [
            "fluency",
            "coherence",
            "coherence_fluency"
        ]
    );

    const grammar = getCriterion(
        criteria,
        [
            "grammar",
            "grammar_accuracy"
        ]
    );

    const vocabulary = getCriterion(
        criteria,
        [
            "vocabulary",
            "lexical_resource",
            "vocab"
        ]
    );

    const relevance = getCriterion(
        criteria,
        [
            "relevance",
            "task_response",
            "arguments"
        ]
    );

    const overall =
        feedback.overall_score ??
        feedback.score ??
        null;

    setText(
        "quickScore",
        formatTenScore(overall)
    );

    setText(
        "quickFluency",
        formatTenScore(fluency)
    );

    setText(
        "quickGrammar",
        formatTenScore(grammar)
    );

    setText(
        "quickVocabulary",
        formatTenScore(vocabulary)
    );

    setText(
        "quickRelevance",
        formatTenScore(relevance)
    );

    renderList(
        "quickStrengths",
        feedback.strengths ??
        feedback.what_you_did_well ??
        feedback.positive_feedback
    );

    renderList(
        "quickImprovements",
        feedback.improvements ??
        feedback.areas_for_improvement ??
        feedback.what_to_improve ??
        feedback.weaknesses
    );

    renderBetterAnswer(feedback);
}

/* =========================================
   RENDER PRONUNCIATION
   ========================================= */

function renderPronunciation(pronunciation) {
    const scores =
        pronunciation?.scores || {};

    const accuracy =
        getPronunciationPercent(
            scores.accuracy
        );

    setText(
        "quickPronunciation",
        accuracy === null
            ? "—"
            : formatPercent(accuracy)
    );

    const pronunciationMetric =
        $("quickPronunciation")?.parentElement;

    if (!pronunciationMetric) return;

    const oldDetails =
        $("quickPronunciationDetails");

    oldDetails?.remove();

    const details =
        document.createElement("small");

    details.id =
        "quickPronunciationDetails";

    details.style.fontSize = "11px";
    details.style.lineHeight = "1.5";
    details.style.color = "#6d756e";

    const overall =
        getPronunciationPercent(
            scores.total
        );

    const fluency =
        getPronunciationPercent(
            scores.fluency
        );

    const prosody =
        getPronunciationPercent(
            scores.prosodic
        );

    details.textContent =
        `Accuracy · Overall ${formatPercent(overall)} · ` +
        `Speech fluency ${formatPercent(fluency)} · ` +
        `Prosody ${formatPercent(prosody)}`;

    pronunciationMetric.appendChild(
        details
    );
}

/* =========================================
   RESPONSE DELAY

   Approximate microphone-energy measurement.
   Not a validated hesitation metric.
   ========================================= */

function renderResponseDelay() {
    if (
        measuredResponseDelay === null ||
        !Number.isFinite(
            measuredResponseDelay
        )
    ) {
        setText(
            "quickResponseDelay",
            "—"
        );

        return;
    }

    setText(
        "quickResponseDelay",
        `${measuredResponseDelay.toFixed(1)} s`
    );
}

/* =========================================
   AUTOMATIC ANALYSIS

   Text feedback and pronunciation
   run simultaneously.
   ========================================= */

async function analyzeQuickAnswer() {
    if (isAnalyzing) return;

    const transcript =
        $("quickTranscript")?.value.trim();

    if (!transcript) {
        setMessage(
            "Your transcript is empty.",
            "error"
        );

        return;
    }

    isAnalyzing = true;

    latestTextFeedback = null;
    latestPronunciation = null;

    disable("analyzeQuickBtn");
    disable("closeExercise");

    const transcriptInput =
        $("quickTranscript");

    if (transcriptInput) {
        transcriptInput.disabled = true;
    }

    setMessage(
        "Analyzing your speaking and pronunciation..."
    );

    try {
        const textPromise =
            requestSpeakingAnalysis(
                transcript
            );

        const pronunciationPromise =
            recordedAudio
                ? requestPronunciation(
                    transcript
                )
                : Promise.resolve(null);

        const [
            textResult,
            pronunciationResult
        ] = await Promise.allSettled([
            textPromise,
            pronunciationPromise
        ]);

        if (
            textResult.status === "fulfilled"
        ) {
            latestTextFeedback =
                textResult.value;
        } else {
            console.error(
                "Text feedback error:",
                textResult.reason
            );
        }

        if (
            pronunciationResult.status ===
            "fulfilled"
        ) {
            latestPronunciation =
                pronunciationResult.value;
        } else {
            console.error(
                "Pronunciation error:",
                pronunciationResult.reason
            );
        }

        if (!latestTextFeedback) {
            throw new Error(
                "Speaking feedback could not be generated."
            );
        }

        renderTextFeedback(
            latestTextFeedback
        );

        if (latestPronunciation) {
            renderPronunciation(
                latestPronunciation
            );
        } else {
            setText(
                "quickPronunciation",
                "—"
            );

            $("quickPronunciationDetails")
                ?.remove();
        }

        renderResponseDelay();

        show("quickFeedback");

        hide("transcriptSection");

        disable("finishQuickBtn", false);
        disable("retryQuickBtn", false);

        if (latestPronunciation) {
            setMessage(
                "Analysis complete.",
                "success"
            );
        } else {
            setMessage(
                "Text feedback is ready. Pronunciation could not be assessed for this attempt.",
                "normal"
            );
        }

        $("quickFeedback")?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    } catch (error) {
        console.error(
            "Quick Response analysis error:",
            error
        );

        setMessage(
            `${error.message} Please try analyzing again.`,
            "error"
        );

        show("transcriptSection");
    } finally {
        isAnalyzing = false;

        disable("analyzeQuickBtn", false);
        disable("closeExercise", false);

        if (transcriptInput) {
            transcriptInput.disabled = false;
        }
    }
}

/* =========================================
   RETRY EXERCISE
   ========================================= */

async function retryQuickExercise() {
    if (
        isRecording ||
        isPreparing ||
        isTranscribing ||
        isAnalyzing
    ) {
        return;
    }

    operationId++;

    clearAllTimers();

    await releaseAudio();

    recordedAudio = null;
    audioChunks = [];

    latestTextFeedback = null;
    latestPronunciation = null;

    firstSpeechAt = null;
    measuredResponseDelay = null;

    const transcript =
        $("quickTranscript");

    if (transcript) {
        transcript.value = "";
        transcript.disabled = false;
    }

    hide("quickFeedback");
    hide("transcriptSection");
    hide("stopQuickBtn");
    hide("recordingIndicator");

    show("startQuickBtn");

    disable("startQuickBtn", false);
    disable("analyzeQuickBtn", false);

    setText(
        "exerciseTimer",
        formatTimer(RECORDING_TIME)
    );

    setText(
        "timerLabel",
        "SPEAKING TIME"
    );

    setMessage(
        "Ready for another attempt."
    );
}

/* =========================================
   COMPLETE EXERCISE
   ========================================= */

function completeQuickExercise() {
    if (!latestTextFeedback) {
        setMessage(
            "Complete your speaking analysis first.",
            "error"
        );

        return;
    }

    exerciseCompleted = true;

    updateDailyProgress();

    hide("quickWorkspace");
    show("exerciseList");

    disable("exercise-quick", true);

    setStatus(
        "Quick Response completed. 1 of 5 exercises finished in this session."
    );

    $("exerciseList")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* =========================================
   CLOSE EXERCISE
   ========================================= */

function closeQuickExercise() {
    if (
        isPreparing ||
        isRecording ||
        isTranscribing ||
        isAnalyzing
    ) {
        return;
    }

    hide("quickWorkspace");
    show("exerciseList");

    setMessage("");
}

/* =========================================
   EVENT LISTENERS
   ========================================= */

function attachPracticeEvents() {
    $("exercise-quick")
        ?.addEventListener(
            "click",
            openQuickResponse
        );

    $("startQuickBtn")
        ?.addEventListener(
            "click",
            startQuickExercise
        );

    $("stopQuickBtn")
        ?.addEventListener(
            "click",
            stopQuickRecording
        );

    $("analyzeQuickBtn")
        ?.addEventListener(
            "click",
            analyzeQuickAnswer
        );

    $("retryQuickBtn")
        ?.addEventListener(
            "click",
            retryQuickExercise
        );

    $("finishQuickBtn")
        ?.addEventListener(
            "click",
            completeQuickExercise
        );

    $("closeExercise")
        ?.addEventListener(
            "click",
            closeQuickExercise
        );
}

/* =========================================
   PAGE INITIALIZATION
   ========================================= */

async function initializeDailyPractice() {
    attachPracticeEvents();

    renderPracticeDate();

    updateDailyProgress();

    disable("exercise-quick", true);

    try {
        setStatus(
            "Loading your personalised practice..."
        );

        await loadCurrentUser();

        await loadLearningLevel();

        chooseDailyQuestion();

        disable("exercise-quick", false);

        setStatus(
            `Today's Quick Response is ready for your ${currentLevel} level.`
        );

        console.log(
            "FluentTrack Daily Practice initialized:",
            {
                user: currentUser.id,
                level: currentLevel,
                date: getTodayKey(),
                question: currentQuestion
            }
        );
    } catch (error) {
        console.error(
            "Daily Practice initialization error:",
            error
        );

        setText(
            "currentLevel",
            "—"
        );

        setStatus(error.message);

        const status =
            $("practiceStatus");

        if (status) {
            status.style.color =
                "#b85e5e";
        }
    }
}

/* =========================================
   START
   ========================================= */

if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        initializeDailyPractice
    );
} else {
    initializeDailyPractice();
}
