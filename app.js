(() => {
  "use strict";

  const GROUP_URL = "https://warikoo.link/r-3f42a71657074811";
  const PAUSE_PERCENT = 42;
  const FREEZE_MARGIN_SEC = 0.09;

  const video1 = document.getElementById("video1");
  const video2 = document.getElementById("video2");
  const video3 = document.getElementById("video3");
  const video4 = document.getElementById("video4");
  const allVideos = [video1, video2, video3, video4];

  const hud = document.getElementById("hud");
  const spinner = document.getElementById("spinner");
  const loadPercentEl = document.getElementById("load-percent");
  const statusTextEl = document.getElementById("status-text");
  const readyIndicator = document.getElementById("ready-indicator");
  const joinBtn = document.getElementById("join-btn");
  const startBtn = document.getElementById("start-btn");
  const audioBtn = document.getElementById("audio-btn");

  const PHASE2_MESSAGES = [
    "Loading map data (.ymap)",
    "Downtown map placements (.ymap)",
    "Streaming Vice City terrain meshes (.ydr)",
    "Initializing Leonida weather shaders",
    "Mounting Vice Beach shoreline textures (.ytd)",
    "Loading vehicle handling & physics data",
    "Syncing pedestrian AI navigation grids",
    "Verifying Rockstar online session"
  ];

  const PHASE3_MESSAGES = [
    "Group verified — Resuming map data stream",
    "Loading Leonida Keys coastal assets (.rpf)",
    "Compiling RAGE 9 reflections & shadows",
    "Populating Vice City traffic & audio banks",
    "Loading character rigs & inventory data",
    "Syncing real-time world state",
    "Finalizing Vice City session"
  ];

  // States: INTRO -> LOAD_1 -> PAUSED_42 -> WAITING_RETURN -> LOAD_2 -> READY_100 -> FINAL
  let state = "INTRO";
  let audioUnlocked = false;
  let currentPercent = 0;
  let rafId = null;
  let statusIntervalId = null;
  let statusIndex = 0;
  let joinClickedAt = 0;
  let leftTabSinceJoin = false;
  let activeVideo = video1;

  function preloadVideo(videoEl) {
    if (!videoEl || videoEl.dataset.preloaded === "1") return;
    videoEl.dataset.preloaded = "1";
    videoEl.preload = "auto";
    videoEl.load();
  }

  function setStatusMessage(text, animate = true) {
    if (!statusTextEl || statusTextEl.textContent === text) return;
    if (!animate) {
      statusTextEl.textContent = text;
      statusTextEl.classList.remove("is-switching");
      return;
    }
    statusTextEl.classList.add("is-switching");
    window.setTimeout(() => {
      statusTextEl.textContent = text;
      statusTextEl.classList.remove("is-switching");
    }, 240);
  }

  function startStatusCycle(messages) {
    stopStatusCycle();
    statusIndex = 0;
    setStatusMessage(messages[0], true);
    statusIntervalId = window.setInterval(() => {
      statusIndex = (statusIndex + 1) % messages.length;
      setStatusMessage(messages[statusIndex], true);
    }, 2350);
  }

  function stopStatusCycle() {
    if (statusIntervalId !== null) {
      window.clearInterval(statusIntervalId);
      statusIntervalId = null;
    }
  }

  function setPercent(value) {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    if (clamped !== currentPercent) {
      currentPercent = clamped;
      if (loadPercentEl) {
        loadPercentEl.textContent = String(currentPercent);
      }
    }
  }

  function safePlay(videoEl) {
    if (!videoEl) return Promise.resolve();
    videoEl.muted = !audioUnlocked;
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === "function") {
      return playPromise.catch(() => {
        videoEl.muted = true;
        return videoEl.play().catch(() => {});
      });
    }
    return Promise.resolve();
  }

  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    if (audioBtn) {
      audioBtn.classList.add("is-hidden");
    }
    if (activeVideo && !activeVideo.paused) {
      activeVideo.muted = false;
      activeVideo.volume = 1;
    }
  }

  function switchToVideo(nextVideo) {
    const prevVideo = activeVideo;
    if (prevVideo === nextVideo) return;

    allVideos.forEach((v) => {
      if (v !== prevVideo && v !== nextVideo) {
        v.classList.remove("is-active", "is-under");
        v.pause();
      }
    });

    if (prevVideo) {
      prevVideo.classList.remove("is-active");
      prevVideo.classList.add("is-under");
    }

    activeVideo = nextVideo;
    try {
      nextVideo.currentTime = 0;
    } catch (_) {}

    let revealed = false;
    const reveal = () => {
      if (revealed || activeVideo !== nextVideo) return;
      revealed = true;
      nextVideo.classList.add("is-active");
      window.setTimeout(() => {
        if (prevVideo && prevVideo !== activeVideo) {
          prevVideo.pause();
          prevVideo.classList.remove("is-under");
        }
      }, 380);
    };

    nextVideo.addEventListener("playing", reveal, { once: true });
    safePlay(nextVideo).then(() => {
      if (nextVideo.readyState >= 2) {
        reveal();
      }
    });
    window.setTimeout(reveal, 280);
  }

  function cancelProgressLoop() {
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // Stage 1 -> Stage 2: Show GTA VI Loading HUD + play Video 2 (0% -> 42%)
  function enterPhase2() {
    if (state !== "INTRO") return;
    state = "LOAD_1";

    preloadVideo(video3);
    setPercent(0);
    hud.classList.add("is-visible");
    hud.setAttribute("aria-hidden", "false");
    spinner.classList.remove("is-paused", "is-done");
    startStatusCycle(PHASE2_MESSAGES);

    switchToVideo(video2);

    const tickPhase2 = () => {
      if (state !== "LOAD_1") return;
      const dur = Number.isFinite(video2.duration) && video2.duration > 0 ? video2.duration : 19;
      const ratio = Math.min(1, video2.currentTime / Math.max(0.1, dur - FREEZE_MARGIN_SEC));
      setPercent(Math.floor(ratio * PAUSE_PERCENT));

      if (video2.ended || (Number.isFinite(video2.duration) && video2.currentTime >= video2.duration - FREEZE_MARGIN_SEC)) {
        pauseAt42();
        return;
      }
      rafId = window.requestAnimationFrame(tickPhase2);
    };

    cancelProgressLoop();
    rafId = window.requestAnimationFrame(tickPhase2);
  }

  // End of Video 2: Freeze cleanly at 42% and show Join Group button
  function pauseAt42() {
    if (state !== "LOAD_1") return;
    state = "PAUSED_42";

    cancelProgressLoop();
    stopStatusCycle();
    video2.pause();

    setPercent(PAUSE_PERCENT);
    spinner.classList.add("is-paused");
    setStatusMessage("Loading paused — Join the group to continue", true);

    joinBtn.hidden = false;
  }

  // User clicked Join Group button (or pressed Enter at 42%)
  function handleJoinAction(triggeredByKeyboard = false) {
    if (state !== "PAUSED_42" && state !== "WAITING_RETURN") return;
    unlockAudio();
    state = "WAITING_RETURN";
    joinClickedAt = Date.now();
    leftTabSinceJoin = false;
    setStatusMessage("Waiting for group verification...", true);

    if (triggeredByKeyboard) {
      window.open(GROUP_URL, "_blank", "noopener,noreferrer");
    }
  }

  // User returned to this tab -> Resume loading with Video 3 (42% -> 100%)
  function resumePhase3() {
    if (state !== "WAITING_RETURN") return;
    state = "LOAD_2";

    preloadVideo(video4);
    joinBtn.hidden = true;
    spinner.classList.remove("is-paused", "is-done");
    startStatusCycle(PHASE3_MESSAGES);

    switchToVideo(video3);

    const tickPhase3 = () => {
      if (state !== "LOAD_2") return;
      const dur = Number.isFinite(video3.duration) && video3.duration > 0 ? video3.duration : 20;
      const ratio = Math.min(1, video3.currentTime / Math.max(0.1, dur - FREEZE_MARGIN_SEC));
      const pct = PAUSE_PERCENT + Math.floor(ratio * (100 - PAUSE_PERCENT));
      setPercent(pct);

      if (video3.ended || (Number.isFinite(video3.duration) && video3.currentTime >= video3.duration - FREEZE_MARGIN_SEC)) {
        reachReady100();
        return;
      }
      rafId = window.requestAnimationFrame(tickPhase3);
    };

    cancelProgressLoop();
    rafId = window.requestAnimationFrame(tickPhase3);
  }

  // End of Video 3: Freeze at 100%, show READY TO START + START [Enter] button
  function reachReady100() {
    if (state !== "LOAD_2") return;
    state = "READY_100";

    cancelProgressLoop();
    stopStatusCycle();
    video3.pause();

    setPercent(100);
    spinner.classList.add("is-done");
    setStatusMessage("All game assets loaded", true);

    readyIndicator.classList.add("is-visible");
    readyIndicator.setAttribute("aria-hidden", "false");
    startBtn.hidden = false;
  }

  // User clicks START or presses Enter -> Fade out HUD and play final Video 4
  function startFinalScene() {
    if (state !== "READY_100") return;
    state = "FINAL";
    unlockAudio();

    startBtn.hidden = true;
    readyIndicator.classList.remove("is-visible");
    hud.classList.remove("is-visible");
    hud.setAttribute("aria-hidden", "true");

    switchToVideo(video4);
  }

  // --- Event Listeners ---

  // Preload Video 2 once Video 1 is actively playing
  video1.addEventListener("playing", () => {
    preloadVideo(video2);
  }, { once: true });

  // Video 1 finishes -> seamlessly start Video 2 + Loading HUD
  video1.addEventListener("ended", enterPhase2);
  video1.addEventListener("timeupdate", () => {
    if (
      state === "INTRO" &&
      Number.isFinite(video1.duration) &&
      video1.duration > 0 &&
      video1.currentTime >= video1.duration - FREEZE_MARGIN_SEC
    ) {
      enterPhase2();
    }
  });

  // Fallback ended listeners for Video 2 & Video 3
  video2.addEventListener("ended", pauseAt42);
  video3.addEventListener("ended", reachReady100);

  // Video 4 holds smoothly on final frame at the end
  video4.addEventListener("timeupdate", () => {
    if (
      state === "FINAL" &&
      Number.isFinite(video4.duration) &&
      video4.duration > 0 &&
      video4.currentTime >= video4.duration - FREEZE_MARGIN_SEC
    ) {
      video4.pause();
    }
  });

  // Join Group & Start buttons
  joinBtn.addEventListener("click", () => {
    handleJoinAction(false);
  });

  startBtn.addEventListener("click", () => {
    startFinalScene();
  });

  // Detect tab switch away & return after clicking Join Group
  document.addEventListener("visibilitychange", () => {
    if (state !== "WAITING_RETURN") return;
    if (document.hidden) {
      leftTabSinceJoin = true;
    } else if (document.visibilityState === "visible") {
      if (leftTabSinceJoin || Date.now() - joinClickedAt > 700) {
        resumePhase3();
      }
    }
  });

  window.addEventListener("blur", () => {
    if (state === "WAITING_RETURN") {
      leftTabSinceJoin = true;
    }
  });

  window.addEventListener("focus", () => {
    if (state === "WAITING_RETURN" && (leftTabSinceJoin || Date.now() - joinClickedAt > 900)) {
      resumePhase3();
    }
  });

  window.addEventListener("pageshow", () => {
    if (state === "WAITING_RETURN" && (leftTabSinceJoin || Date.now() - joinClickedAt > 900)) {
      resumePhase3();
    }
  });

  // Keyboard Enter key support matching the reference "Enter ↵" keycap
  document.addEventListener("keydown", (event) => {
    unlockAudio();
    if (event.key === "Enter") {
      if (state === "PAUSED_42") {
        event.preventDefault();
        handleJoinAction(true);
      } else if (state === "READY_100") {
        event.preventDefault();
        startFinalScene();
      }
    }
  });

  // Unlock sound cleanly on first user interaction anywhere
  document.addEventListener("pointerdown", unlockAudio, { once: true });
  if (audioBtn) {
    audioBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      unlockAudio();
    });
  }

  // Prevent dragging or accidental selection
  document.addEventListener("dragstart", (e) => e.preventDefault());

  // Start Video 1 immediately on load
  safePlay(video1);
})();
