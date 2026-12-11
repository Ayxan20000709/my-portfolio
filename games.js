(() => {
  const viewport = document.querySelector("#game-viewport");
  const map = document.querySelector("#universe-map");
  const ship = document.querySelector("#player-ship");
  const status = document.querySelector("#game-status");
  const coordinateLabel = document.querySelector("#game-coordinates");
  const prompt = document.querySelector("#proximity-prompt");
  const promptName = document.querySelector("#proximity-name");
  const exploreButton = document.querySelector("#explore-button");
  const dialog = document.querySelector("#planet-dialog");
  const dialogContent = document.querySelector("#dialog-content");
  const progressBar = document.querySelector(".game-progress");
  const progressFill = document.querySelector("#game-progress-fill");
  const exploredCount = document.querySelector("#explored-count");

  if (!viewport || !map || !ship || !status || !prompt || !promptName || !exploreButton || !dialog || !dialogContent || !progressBar || !progressFill || !exploredCount) {
    throw new Error("The space game is missing required interface elements.");
  }

  const dialogClose = dialog.querySelector(".dialog-close");
  const dialogReturn = dialog.querySelector(".dialog-return");
  if (!dialogClose || !dialogReturn) {
    throw new Error("The planet information dialog is missing its close controls.");
  }

  const heldDirections = new Set();
  const discoveredWorlds = new Set();
  const proximityRange = 128;
  const movementSpeed = 270;
  const directionKeys = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
    w: "up",
    W: "up",
    s: "down",
    S: "down",
    a: "left",
    A: "left",
    d: "right",
    D: "right"
  };
  const planets = [...document.querySelectorAll(".game-planet")].map((element) => {
    const x = Number(element.dataset.x);
    const y = Number(element.dataset.y);
    const panel = document.querySelector(`#${element.dataset.panel}`);

    if (!element.dataset.world || !element.dataset.name || !Number.isFinite(x) || !Number.isFinite(y) || !panel) {
      throw new Error("Every game planet must have a name, position, and information panel.");
    }

    element.style.setProperty("--planet-x", `${x}px`);
    element.style.setProperty("--planet-y", `${y}px`);
    return { id: element.dataset.world, name: element.dataset.name, x, y, element, panel };
  });

  if (planets.length !== 5 || new Set(planets.map((planet) => planet.id)).size !== 5) {
    throw new Error("The space game must have five uniquely identified planets.");
  }

  const player = { x: 150, y: 600 };
  let nearbyPlanet = null;
  let lastFrameTime = performance.now();

  function updateCamera() {
    const cameraX = Math.max(0, Math.min(player.x - viewport.clientWidth / 2, map.clientWidth - viewport.clientWidth));
    const cameraY = Math.max(0, Math.min(player.y - viewport.clientHeight / 2, map.clientHeight - viewport.clientHeight));
    map.style.transform = `translate3d(${-cameraX}px, ${-cameraY}px, 0)`;
  }

  function updateProgress() {
    const count = discoveredWorlds.size;
    exploredCount.textContent = String(count);
    progressBar.setAttribute("aria-valuenow", String(count));
    progressFill.style.width = `${(count / planets.length) * 100}%`;
  }

  function updateExploreButton() {
    if (!nearbyPlanet) return;
    const isDiscovered = discoveredWorlds.has(nearbyPlanet.id);
    exploreButton.innerHTML = `${isDiscovered ? "Revisit" : "Explore"} ${nearbyPlanet.name} <span aria-hidden="true">↗</span>`;
  }

  function updateProximity() {
    let closestPlanet = null;
    let closestDistance = Infinity;

    planets.forEach((planet) => {
      const distance = Math.hypot(player.x - planet.x, player.y - planet.y);
      if (distance < closestDistance) {
        closestPlanet = planet;
        closestDistance = distance;
      }
    });

    const nextNearbyPlanet = closestDistance <= proximityRange ? closestPlanet : null;
    if (nextNearbyPlanet === nearbyPlanet) return;

    nearbyPlanet = nextNearbyPlanet;
    prompt.hidden = !nearbyPlanet;
    if (nearbyPlanet) {
      promptName.textContent = `${nearbyPlanet.name} in range`;
      status.textContent = "Planet in range. Select Explore to open its portfolio panel.";
      updateExploreButton();
    } else {
      status.textContent = "Keep exploring — fly close to a planet to discover it.";
    }
  }

  function openPlanet(planet) {
    if (!planet) return;
    heldDirections.clear();
    if (!discoveredWorlds.has(planet.id)) {
      discoveredWorlds.add(planet.id);
      planet.element.classList.add("is-discovered");
      updateProgress();
    }

    dialogContent.replaceChildren(planet.panel.content.cloneNode(true));
    dialog.showModal();
    updateExploreButton();
  }

  function frame(currentTime) {
    const delta = Math.min((currentTime - lastFrameTime) / 1000, 0.05);
    lastFrameTime = currentTime;
    let horizontal = Number(heldDirections.has("right")) - Number(heldDirections.has("left"));
    let vertical = Number(heldDirections.has("down")) - Number(heldDirections.has("up"));

    if (horizontal || vertical) {
      const length = Math.hypot(horizontal, vertical);
      horizontal /= length;
      vertical /= length;
      player.x += horizontal * movementSpeed * delta;
      player.y += vertical * movementSpeed * delta;
      player.x = Math.max(24, Math.min(player.x, map.clientWidth - 24));
      player.y = Math.max(24, Math.min(player.y, map.clientHeight - 24));
      ship.style.setProperty("--ship-angle", `${Math.atan2(vertical, horizontal) * (180 / Math.PI)}deg`);
      ship.style.left = `${player.x}px`;
      ship.style.top = `${player.y}px`;
      updateCamera();
      updateProximity();
      coordinateLabel.textContent = `X ${String(Math.round(player.x)).padStart(4, "0")} / Y ${String(Math.round(player.y)).padStart(4, "0")}`;
    }

    window.requestAnimationFrame(frame);
  }

  document.addEventListener("keydown", (event) => {
    if (dialog.open) return;
    const direction = directionKeys[event.key];
    if (!direction || event.target.closest("button, a, input, textarea, select, [contenteditable='true']")) return;
    event.preventDefault();
    heldDirections.add(direction);
  });

  document.addEventListener("keyup", (event) => {
    const direction = directionKeys[event.key];
    if (direction) heldDirections.delete(direction);
  });

  document.querySelectorAll(".touch-pad button").forEach((button) => {
    const direction = button.dataset.direction;
    button.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      heldDirections.add(direction);
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("pointerup", () => heldDirections.delete(direction));
    button.addEventListener("pointercancel", () => heldDirections.delete(direction));
    button.addEventListener("lostpointercapture", () => heldDirections.delete(direction));
  });

  window.addEventListener("blur", () => heldDirections.clear());
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) heldDirections.clear();
  });
  window.addEventListener("resize", updateCamera);
  viewport.addEventListener("pointerdown", (event) => {
    if (!event.target.closest("button")) viewport.focus({ preventScroll: true });
  });
  exploreButton.addEventListener("click", () => openPlanet(nearbyPlanet));
  dialogClose.addEventListener("click", () => dialog.close());
  dialogReturn.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  updateProgress();
  updateCamera();
  window.requestAnimationFrame(frame);
})();
