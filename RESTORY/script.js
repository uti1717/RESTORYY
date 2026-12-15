const screens = ["home", "settings", "timerPage", "completed"];
const $ = (id) => document.getElementById(id);

const state = {
  studyMinutes: 25,
  breakMinutes: 5,
  totalSessions: 4,
  completedSessions: 0,
  studySeconds: 25 * 60,
  breakSeconds: 5 * 60,
  remainingSeconds: 25 * 60,
  currentMode: "study",
  isRunning: false,
  intervalId: null,
  reminderShown: false,
  studySecondsCompleted: 0,
  reflectionSaved: false
};

const CIRCLE_LENGTH = 2 * Math.PI * 116;

function showScreen(screenId) {
  screens.forEach((id) => $(id).classList.toggle("active", id === screenId));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function stopTimer() {
  if (state.intervalId !== null) {
    clearInterval(state.intervalId);
    state.intervalId = null;
  }
  state.isRunning = false;
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function currentDurationSeconds() {
  return (state.currentMode === "study" ? state.studyMinutes : state.breakMinutes) * 60;
}

function updateTimerDisplay() {
  $("timeDisplay").textContent = formatTime(state.remainingSeconds);
  const duration = currentDurationSeconds();
  const progress = duration > 0 ? state.remainingSeconds / duration : 0;
  $("timerCircle").style.strokeDasharray = CIRCLE_LENGTH;
  $("timerCircle").style.strokeDashoffset = CIRCLE_LENGTH * (1 - progress);
  $("timerCaption").textContent = state.currentMode === "study" ? "WAKTU FOKUS" : "WAKTU ISTIRAHAT";
  $("timerSymbol").textContent = state.currentMode === "study" ? "✦" : "☾";
  $("modeTitle").textContent = state.currentMode === "study" ? "Waktu Fokus" : "Waktu Istirahat";
  $("modeEyebrow").textContent = `SESI ${Math.min(state.completedSessions + 1, state.totalSessions)} DARI ${state.totalSessions}`;
  $("modeDescription").textContent = state.currentMode === "study"
    ? "Satu hal dalam satu waktu. Kamu bisa melakukannya."
    : "Ambil jeda sejenak. Kamu bebas melakukan hal yang membuatmu nyaman.";
  $("progressText").textContent = `Sesi fokus ${Math.min(state.completedSessions + 1, state.totalSessions)} / ${state.totalSessions}`;
  $("breakReminder").classList.toggle("show",
    state.currentMode === "break" && state.remainingSeconds <= 60 && state.remainingSeconds > 0);
}

function setTimerStatus(message) {
  $("timerStatus").textContent = message;
}

function updatePauseButton() {
  $("pauseBtn").textContent = state.isRunning ? "Jeda" : "Mulai";
}

function startProgram() {
  const study = Number($("studyMinutes").value);
  const rest = Number($("breakMinutes").value);
  const sessions = Number($("sessionCount").value);

  if (!Number.isInteger(study) || study < 5 || study > 120 ||
      !Number.isInteger(rest) || rest < 1 || rest > 30 ||
      !Number.isInteger(sessions) || sessions < 1 || sessions > 12) {
    $("settingsError").textContent =
      "Periksa kembali pengaturan: fokus 5–120 menit, istirahat 1–30 menit, dan sesi 1–12.";
    return;
  }

  $("settingsError").textContent = "";
  state.studyMinutes = study;
  state.breakMinutes = rest;
  state.totalSessions = sessions;
  state.completedSessions = 0;
  state.studySecondsCompleted = 0;
  state.currentMode = "study";
  state.remainingSeconds = study * 60;
  state.reminderShown = false;
  state.reflectionSaved = false;
  $("personalNote").value = "";
  document.querySelectorAll('input[name="reflection"]').forEach((radio) => radio.checked = false);
  $("saveStatus").textContent = "";
  stopTimer();
  updateTimerDisplay();
  updatePauseButton();
  setTimerStatus("Tekan mulai saat kamu siap.");
  showScreen("timerPage");
}

function startClock() {
  if (state.isRunning) return;
  state.isRunning = true;
  updatePauseButton();
  setTimerStatus(state.currentMode === "study" ? "Waktunya fokus. Semangat!" : "Nikmati waktu istirahatmu.");
  state.intervalId = setInterval(tick, 1000);
}

function pauseClock() {
  if (!state.isRunning) return;
  stopTimer();
  updatePauseButton();
  setTimerStatus("Waktu dijeda. Lanjutkan saat kamu siap.");
}

function tick() {
  if (state.remainingSeconds > 0) {
    state.remainingSeconds -= 1;
    if (state.currentMode === "study") state.studySecondsCompleted += 1;

    if (state.currentMode === "break" && state.remainingSeconds === 60 && !state.reminderShown) {
      state.reminderShown = true;
      setTimerStatus("Istirahatmu hampir selesai.");
    }
    updateTimerDisplay();
  }

  if (state.remainingSeconds <= 0) {
    stopTimer();
    updatePauseButton();
    if (state.currentMode === "study") {
      state.completedSessions += 1;
      if (state.completedSessions >= state.totalSessions) {
        finishProgram();
      } else {
        beginBreak();
      }
    } else {
      beginNextStudy();
    }
  }
}

function beginBreak() {
  state.currentMode = "break";
  state.remainingSeconds = state.breakMinutes * 60;
  state.reminderShown = false;
  updateTimerDisplay();
  updatePauseButton();
  setTimerStatus("Sesi fokus selesai. Sekarang waktunya beristirahat.");
  startClock();
}

function beginNextStudy() {
  state.currentMode = "study";
  state.remainingSeconds = state.studyMinutes * 60;
  state.reminderShown = false;
  updateTimerDisplay();
  updatePauseButton();
  setTimerStatus("Waktu istirahat selesai. Siap untuk fokus kembali?");
  startClock();
}

function resetCurrentTimer() {
  stopTimer();
  state.remainingSeconds = currentDurationSeconds();
  state.reminderShown = false;
  updateTimerDisplay();
  updatePauseButton();
  setTimerStatus("Waktu diulang. Tekan mulai saat kamu siap.");
}

function finishProgram() {
  stopTimer();
  updatePauseButton();
  $("summarySessions").textContent = state.completedSessions;
  $("summaryMinutes").textContent = Math.floor(state.studySecondsCompleted / 60);
  $("saveStatus").textContent = "";
  showScreen("completed");
}

function endProgramEarly() {
  const shouldEnd = window.confirm("Akhiri sesi sekarang? Ringkasan akan menampilkan sesi fokus yang sudah selesai.");
  if (!shouldEnd) return;
  stopTimer();
  $("summarySessions").textContent = state.completedSessions;
  $("summaryMinutes").textContent = Math.floor(state.studySecondsCompleted / 60);
  $("saveStatus").textContent = "Kamu mengakhiri sesi lebih awal. Refleksi tetap bisa kamu isi.";
  showScreen("completed");
}

function saveReflection() {
  const selected = document.querySelector('input[name="reflection"]:checked');
  const note = $("personalNote").value.trim();

  // Pilihan refleksi dan catatan sama-sama opsional; tetap izinkan pengguna menyimpan salah satunya.
  if (!selected && !note) {
    $("saveStatus").textContent = "Pilih refleksi atau tulis catatan singkat sebelum menyimpan.";
    return;
  }

  const reflectionData = {
    date: new Date().toISOString(),
    reflection: selected ? selected.value : "",
    note,
    completedSessions: state.completedSessions,
    studyMinutes: Math.floor(state.studySecondsCompleted / 60)
  };

  try {
    let history = [];
    const stored = localStorage.getItem("restoryReflections");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        history = Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        history = [];
      }
    }
    history.push(reflectionData);
    localStorage.setItem("restoryReflections", JSON.stringify(history.slice(-30)));
    state.reflectionSaved = true;
    $("saveStatus").textContent = "✓ Refleksimu berhasil disimpan di browser pada perangkat ini.";
  } catch (error) {
    try {
      sessionStorage.setItem("restoryLastReflection", JSON.stringify(reflectionData));
      state.reflectionSaved = true;
      $("saveStatus").textContent = "✓ Refleksi tersimpan sementara selama tab ini terbuka. Browser membatasi penyimpanan permanen.";
    } catch (_) {
      $("saveStatus").textContent = "Browser menolak penyimpanan. Salin catatanmu terlebih dahulu agar tidak hilang.";
    }
  }
}

function returnHome() {
  stopTimer();
  showScreen("home");
}

$("goSettings").addEventListener("click", () => showScreen("settings"));
$("logoHome").addEventListener("click", returnHome);
$("backHome").addEventListener("click", returnHome);
$("startProgram").addEventListener("click", startProgram);
$("pauseBtn").addEventListener("click", () => {
  if (state.isRunning) pauseClock();
  else startClock();
});
$("resetBtn").addEventListener("click", resetCurrentTimer);
$("endSession").addEventListener("click", endProgramEarly);
$("homeFromComplete").addEventListener("click", returnHome);
$("saveReflection").addEventListener("click", saveReflection);

// Enter pada input pengaturan tidak mengirim form; validasi tetap lewat tombol Mulai Fokus.
["studyMinutes", "breakMinutes", "sessionCount"].forEach((id) => {
  $(id).addEventListener("input", () => $("settingsError").textContent = "");
});

updateTimerDisplay();
