const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");
const navigationLinks = [...document.querySelectorAll(".primary-navigation a")];
const planetSections = [...document.querySelectorAll("[data-planet]")];
const planetLinks = [...document.querySelectorAll("[data-planet-select]")];
const mapCards = [...document.querySelectorAll("[data-map-card]")];
const visitCounter = document.querySelector(".visit-counter");
const progressTrack = document.querySelector(".progress-track");
const progressFill = document.querySelector(".progress-fill");
const xpScore = document.querySelector("#xp-score");
const completionXp = document.querySelector("#completion-xp");
const returnButton = document.querySelector(".return-universe");
const completionDialog = document.querySelector(".completion-dialog");
const soundToggle = document.querySelector(".sound-toggle");
const soundLabel = document.querySelector(".sound-label");
const discoveredPlanets = new Set();
const discoveryXp = 100;
let soundEnabled = false;
let audioContext;
let completionShown = false;

function closeMenu() {
  if (!menuToggle || !navigation) return;
  menuToggle.setAttribute("aria-expanded", "false");
  navigation.classList.remove("is-open");
}

if (menuToggle && navigation) {
  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    navigation.classList.toggle("is-open", !isExpanded);
  });

  navigationLinks.forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
      closeMenu();
      menuToggle.focus();
    }
  });
}

function updateExplorationProgress() {
  const totalPlanets = planetSections.length;
  const discoveredCount = discoveredPlanets.size;
  if (visitCounter) visitCounter.textContent = `${discoveredCount} / ${totalPlanets}`;
  if (progressTrack) progressTrack.setAttribute("aria-valuenow", String(discoveredCount));
  if (progressFill) {
    progressFill.style.width = totalPlanets ? `${(discoveredCount / totalPlanets) * 100}%` : "0%";
  }
  if (xpScore) xpScore.textContent = String(discoveredCount * discoveryXp);
  if (completionXp) completionXp.textContent = String(discoveredCount * discoveryXp);

  mapCards.forEach((card) => {
    const isDiscovered = discoveredPlanets.has(card.dataset.mapCard);
    card.classList.toggle("is-visited", isDiscovered);
    const status = card.querySelector(".map-status");
    if (status) status.textContent = isDiscovered ? "DESTINATION LOGGED" : "READY TO EXPLORE";
  });
}

function showCompletionScreen() {
  if (completionShown || discoveredPlanets.size !== planetSections.length) return;

  completionShown = true;
  window.setTimeout(() => {
    if (completionDialog && !completionDialog.open) completionDialog.showModal();
  }, 650);
}

function playDiscoveryTone() {
  if (!soundEnabled || !audioContext) return;

  const oscillator = audioContext.createOscillator();
  const volume = audioContext.createGain();
  const now = audioContext.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(560, now);
  oscillator.frequency.exponentialRampToValueAtTime(840, now + 0.16);
  volume.gain.setValueAtTime(0.0001, now);
  volume.gain.exponentialRampToValueAtTime(0.035, now + 0.025);
  volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
  oscillator.connect(volume);
  volume.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.31);
}

function discoverPlanet(planetId) {
  const section = document.getElementById(planetId);
  if (!section) return;

  section.classList.remove("is-arriving");
  window.requestAnimationFrame(() => section.classList.add("is-arriving"));
  window.setTimeout(() => section.classList.remove("is-arriving"), 750);
  if (returnButton) returnButton.classList.add("is-visible");

  if (discoveredPlanets.has(planetId)) return;
  discoveredPlanets.add(planetId);
  updateExplorationProgress();
  playDiscoveryTone();

  if (discoveredPlanets.size === planetSections.length) showCompletionScreen();
}

planetLinks.forEach((link) => {
  link.addEventListener("click", () => {
    discoverPlanet(link.dataset.planetSelect);
    closeMenu();
  });
});

if (soundToggle) {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) {
    soundToggle.disabled = true;
    soundToggle.setAttribute("aria-label", "Sound effects are not supported in this browser");
    if (soundLabel) soundLabel.textContent = "NO AUDIO";
  } else {
    soundToggle.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      soundToggle.setAttribute("aria-pressed", String(soundEnabled));
      soundToggle.setAttribute("aria-label", `Sound effects ${soundEnabled ? "on" : "off"}`);
      if (soundLabel) soundLabel.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
      if (soundEnabled && !audioContext) audioContext = new AudioContextConstructor();
      playDiscoveryTone();
    });
  }
}

if ("IntersectionObserver" in window) {
  const visibleSections = new Set();
  const planetObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) visibleSections.add(entry.target.id);
      else visibleSections.delete(entry.target.id);
    });

    const activeEntry = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (activeEntry) {
      navigationLinks.forEach((link) => {
        if (link.hash === `#${activeEntry.target.id}`) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    }
    if (returnButton) returnButton.classList.toggle("is-visible", visibleSections.size > 0);
  }, { rootMargin: "-18% 0px -52% 0px", threshold: [0, 0.15, 0.4] });

  planetSections.forEach((section) => planetObserver.observe(section));
}

if (returnButton) {
  returnButton.addEventListener("click", () => {
    returnButton.classList.remove("is-visible");
  });
}

if (completionDialog) {
  const returnFromCompletion = completionDialog.querySelector(".completion-return");
  const replayButton = completionDialog.querySelector(".completion-replay");
  const destinations = document.querySelector("#destinations");

  if (returnFromCompletion) {
    returnFromCompletion.addEventListener("click", () => {
      completionDialog.close();
      if (destinations) destinations.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  if (replayButton) {
    replayButton.addEventListener("click", () => {
      completionDialog.close();
      discoveredPlanets.clear();
      completionShown = false;
      updateExplorationProgress();
      if (destinations) destinations.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }
}

const loadingScreen = document.querySelector(".loading-screen");
if (loadingScreen) {
  loadingScreen.removeAttribute("hidden");
  window.setTimeout(() => {
    loadingScreen.classList.add("is-leaving");
    window.setTimeout(() => loadingScreen.setAttribute("hidden", ""), 450);
  }, 350);
}

const year = document.querySelector("#current-year");
if (year) year.textContent = String(new Date().getFullYear());