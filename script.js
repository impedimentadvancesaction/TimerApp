// Define the sequence of timers in seconds
const sequence = [
    { name: "2 Min Focus", duration: 120, type: "active" },
    { name: "Cooldown", duration: 30, type: "cooldown" },
    { name: "5 Min Focus", duration: 300, type: "active" },
    { name: "Cooldown", duration: 30, type: "cooldown" },
    { name: "8 Min Focus", duration: 480, type: "active" },
    { name: "Finished", duration: 0, type: "done" }
];

// State variables
let currentPhaseIndex = 0;
let timeLeft = sequence[0].duration;
let timerInterval = null;
let isRunning = false;
let hasStartedSequence = false;
let audioCtx = null;

// DOM Elements
const displayEl = document.getElementById('time-display');
const phaseNameEl = document.getElementById('phase-name');
const startBtn = document.getElementById('start-btn');
const resetBtn = document.getElementById('reset-btn');

function getAudioContext() {
    if (!audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        audioCtx = new AudioCtx();
    }

    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    return audioCtx;
}

function playTone(context, { frequency, startAt, duration, volume = 0.08 }) {
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(frequency, startAt);

    gainNode.gain.setValueAtTime(0.0001, startAt);
    gainNode.gain.exponentialRampToValueAtTime(volume, startAt + 0.01);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);

    oscillator.start(startAt);
    oscillator.stop(startAt + duration + 0.02);
}

function playPhaseStartSound(type) {
    const context = getAudioContext();
    if (!context) return;

    const now = context.currentTime + 0.01;

    if (type === 'active') {
        // Two quick ascending tones for focus phases.
        playTone(context, { frequency: 620, startAt: now, duration: 0.12, volume: 0.08 });
        playTone(context, { frequency: 830, startAt: now + 0.16, duration: 0.14, volume: 0.08 });
    } else if (type === 'cooldown') {
        // A lower, softer pair to distinguish rest phases.
        playTone(context, { frequency: 370, startAt: now, duration: 0.2, volume: 0.07 });
        playTone(context, { frequency: 310, startAt: now + 0.24, duration: 0.16, volume: 0.07 });
    }
}

// Helper to format seconds into MM:SS
function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

// Update the visual UI
function updateUI() {
    displayEl.textContent = formatTime(timeLeft);
    phaseNameEl.textContent = sequence[currentPhaseIndex].name;

    // Change background color based on phase type
    const type = sequence[currentPhaseIndex].type;
    if (type === "active") document.body.style.backgroundColor = "var(--bg-active)";
    else if (type === "cooldown") document.body.style.backgroundColor = "var(--bg-cooldown)";
    else if (type === "done") document.body.style.backgroundColor = "var(--bg-done)";
    else document.body.style.backgroundColor = "var(--bg-ready)";

    // Update Start/Pause button text
    if (currentPhaseIndex === sequence.length - 1) {
        startBtn.disabled = true;
        startBtn.textContent = "Done";
        startBtn.className = "";
    } else {
        startBtn.disabled = false;
        startBtn.textContent = isRunning ? "Pause" : "Start";
        startBtn.className = isRunning ? "pause" : "";
    }
}

// Timer logic
function tick() {
    if (timeLeft > 0) {
        timeLeft--;
        updateUI();
    } else {
        // Move to the next phase when current hits 0
        currentPhaseIndex++;

        if (currentPhaseIndex < sequence.length) {
            timeLeft = sequence[currentPhaseIndex].duration;
            playPhaseStartSound(sequence[currentPhaseIndex].type);
            updateUI();

            // If it's the final "Finished" state, stop the timer
            if (currentPhaseIndex === sequence.length - 1) {
                pauseTimer();
            }
        }
    }
}

function startTimer() {
    if (!isRunning && currentPhaseIndex < sequence.length - 1) {
        if (!hasStartedSequence) {
            playPhaseStartSound(sequence[currentPhaseIndex].type);
            hasStartedSequence = true;
        }

        isRunning = true;
        timerInterval = setInterval(tick, 1000);
        updateUI();
    }
}

function pauseTimer() {
    isRunning = false;
    clearInterval(timerInterval);
    updateUI();
}

function resetTimer() {
    pauseTimer();
    currentPhaseIndex = 0;
    timeLeft = sequence[0].duration;
    hasStartedSequence = false;
    document.body.style.backgroundColor = "var(--bg-ready)";
    updateUI();
    phaseNameEl.textContent = "Ready";
}

// Event Listeners
startBtn.addEventListener('click', () => {
    if (isRunning) pauseTimer();
    else startTimer();
});

resetBtn.addEventListener('click', resetTimer);

// Initialize UI on load
updateUI();
phaseNameEl.textContent = "Ready"; // Override first paint to say Ready
