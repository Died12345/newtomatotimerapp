// Application State
const state = {
    mode: 'pomodoro', // 'pomodoro', 'short-break', 'long-break'
    isRunning: false,
    timeLeft: 25 * 60, // in seconds
    sessionsCompleted: 0,
    totalDuration: 25 * 60, // to calculate progress ring
};

// Durations for modes (in seconds)
const DURATIONS = {
    'pomodoro': 25 * 60,
    'short-break': 5 * 60,
    'long-break': 15 * 60
};

// Colors for CSS Variables
const COLORS = {
    'pomodoro': '#ff5e7e',
    'short-break': '#00d2ff',
    'long-break': '#9d4edd'
};

// DOM Elements
const elements = {
    minutesSpan: document.getElementById('minutes'),
    secondsSpan: document.getElementById('seconds'),
    mainBtn: document.getElementById('btn-main'),
    btnText: document.querySelector('.btn-text'),
    resetBtn: document.getElementById('btn-reset'),
    modeBtns: document.querySelectorAll('.mode-btn'),
    modeIndicator: document.getElementById('mode-indicator'),
    progressCircle: document.querySelector('.progress-ring__circle'),
    timeWrapper: document.querySelector('.time-wrapper'),
    sessionCountSpan: document.getElementById('session-count'),
    root: document.documentElement
};

// Timer logic variables
let timerInterval;
const circleCircumference = elements.progressCircle.getAttribute('r') * 2 * Math.PI;

// Initialization
function init() {
    // Set up initial UI
    elements.progressCircle.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
    updateDisplay();
    updateModeIndicator();
    
    // Event Listeners
    elements.mainBtn.addEventListener('click', toggleTimer);
    elements.resetBtn.addEventListener('click', resetTimer);
    
    elements.modeBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const mode = e.target.getAttribute('data-mode');
            if (state.mode !== mode && !state.isRunning) {
                switchMode(mode);
            } else if (state.isRunning) {
                // Confirm switch if running
                if (confirm('Timer is running. Switch mode and reset?')) {
                    pauseTimer();
                    switchMode(mode);
                }
            }
        });
    });
}

// Timer Functions
function toggleTimer() {
    if (state.isRunning) {
        pauseTimer();
    } else {
        startTimer();
    }
}

function startTimer() {
    state.isRunning = true;
    elements.btnText.textContent = 'PAUSE';
    elements.timeWrapper.classList.remove('paused');
    
    timerInterval = setInterval(() => {
        state.timeLeft--;
        updateDisplay();
        
        if (state.timeLeft <= 0) {
            handleTimerComplete();
        }
    }, 1000);
}

function pauseTimer() {
    state.isRunning = false;
    elements.btnText.textContent = 'START';
    elements.timeWrapper.classList.add('paused');
    clearInterval(timerInterval);
}

function resetTimer() {
    pauseTimer();
    state.timeLeft = DURATIONS[state.mode];
    updateDisplay();
}

function handleTimerComplete() {
    pauseTimer();
    
    // Play sound (optional)
    playChime();
    
    if (state.mode === 'pomodoro') {
        state.sessionsCompleted++;
        elements.sessionCountSpan.textContent = state.sessionsCompleted;
        
        // Auto switch to break based on sessions
        if (state.sessionsCompleted % 4 === 0) {
            switchMode('long-break');
        } else {
            switchMode('short-break');
        }
    } else {
        // Break finished, back to work
        switchMode('pomodoro');
    }
}

// UI Update Functions
function updateDisplay() {
    const minutes = Math.floor(state.timeLeft / 60);
    const seconds = state.timeLeft % 60;
    
    const minStr = minutes.toString().padStart(2, '0');
    const secStr = seconds.toString().padStart(2, '0');
    
    elements.minutesSpan.textContent = minStr;
    elements.secondsSpan.textContent = secStr;
    
    // Update Document Title
    const modeLabels = {
        'pomodoro': 'Focus',
        'short-break': 'Break',
        'long-break': 'Long Break'
    };
    document.title = `${minStr}:${secStr} - ${modeLabels[state.mode]}`;
    
    setProgressRing();
}

function setProgressRing() {
    // Calculate offset
    const progress = state.timeLeft / state.totalDuration;
    const offset = circleCircumference - (progress * circleCircumference);
    elements.progressCircle.style.strokeDashoffset = offset;
}

function switchMode(newMode) {
    // Update state
    state.mode = newMode;
    state.timeLeft = DURATIONS[newMode];
    state.totalDuration = DURATIONS[newMode];
    
    // Update active button classes
    elements.modeBtns.forEach(btn => {
        if (btn.getAttribute('data-mode') === newMode) {
            btn.classList.add('active');
        } else {
            btn.classList.remove('active');
        }
    });
    
    // Update CSS Variables & UI Elements
    elements.root.style.setProperty('--accent-color', COLORS[newMode]);
    updateModeIndicator();
    updateDisplay();
}

function updateModeIndicator() {
    // Find active button to position indicator behind it
    const activeBtn = document.querySelector(`.mode-btn[data-mode="${state.mode}"]`);
    if (!activeBtn) return;
    
    const selectorRect = document.querySelector('.mode-selector').getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    
    elements.modeIndicator.style.width = `${btnRect.width}px`;
    elements.modeIndicator.style.left = `${btnRect.left - selectorRect.left}px`;
}

// Audio feedback (simple beep using Web Audio API)
function playChime() {
    try {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.type = 'sine';
        
        // Different frequency based on mode that just finished
        if (state.mode === 'pomodoro') {
            oscillator.frequency.setValueAtTime(800, audioCtx.currentTime); 
            oscillator.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.1);
        } else {
            oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(400, audioCtx.currentTime + 0.1);
        }
        
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 1);
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 1);
    } catch (e) {
        console.log('Audio not supported or auto-play blocked');
    }
}

// Handle window resize to recalculate indicator position
window.addEventListener('resize', () => {
    // Debounce resize
    clearTimeout(window.resizeTimer);
    window.resizeTimer = setTimeout(() => {
        updateModeIndicator();
    }, 100);
});

// Run app
init();
