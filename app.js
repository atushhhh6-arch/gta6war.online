(() => {
  "use strict";

  const GROUP_URL = "https://warikoo.link/r-3f42a71657074811";
  const SITE_URL = "https://gta6war.online";
  const PHASE2_MAX_PERCENT = 48;
  const FREEZE_MARGIN_SEC = 0.09;

  const stage = document.getElementById("stage");
  const gateScreen = document.getElementById("gate-screen");
  const gateKicker = document.getElementById("gate-kicker");
  const gateHeading = document.getElementById("gate-heading");
  const gateSub = document.getElementById("gate-sub");
  const gateJoinBtn = document.getElementById("gate-join-btn");
  const gateEnterBtn = document.getElementById("gate-enter-btn");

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
  const startBtn = document.getElementById("start-btn");

  const prankOverlay = document.getElementById("prank-overlay");
  const confettiCanvas = document.getElementById("confetti-canvas");
  const copyLinkBtn = document.getElementById("copy-link-btn");
  const copyLinkLabel = document.getElementById("copy-link-label");

  const LOADING_MESSAGES = [
    "Loading map data (.ymap)",
    "Downtown map placements (.ymap)",
    "Streaming Vice City terrain meshes (.ydr)",
    "Initializing Leonida weather shaders",
    "Mounting Vice Beach shoreline textures (.ytd)",
    "Loading vehicle handling & physics data",
    "Syncing pedestrian AI navigation grids",
    "Loading Leonida Keys coastal assets (.rpf)",
    "Compiling RAGE 9 reflections & shadows",
    "Populating Vice City traffic & audio banks",
    "Loading character rigs & inventory data",
    "Syncing real-time world state",
    "Finalizing Vice City session"
  ];

  const READY_MESSAGES = [
    "Session ready — Press Enter to launch Vice City",
    "Streaming live Leonida world state",
    "All game assets synced — Ready to start"
  ];

  // States: GATE_LOCKED -> GATE_WAITING -> GATE_UNLOCKED -> INTRO -> LOAD_1 -> LOAD_2 -> READY_100 -> FINAL -> FINAL_ENDED -> PRANKED
  let state = "GATE_LOCKED";
  let currentPercent = 0;
  let rafId = null;
  let statusIntervalId = null;
  let statusIndex = 0;
  let joinClickedAt = 0;
  let leftTabSinceJoin = false;
  let finalEndedAt = 0;
  let activeVideo = null;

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

  function startStatusCycle(messages, intervalMs = 2350) {
    stopStatusCycle();
    statusIndex = 0;
    setStatusMessage(messages[0], true);
    statusIntervalId = window.setInterval(() => {
      statusIndex = (statusIndex + 1) % messages.length;
      setStatusMessage(messages[statusIndex], true);
    }, intervalMs);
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
    videoEl.muted = false;
    videoEl.volume = 1;
    const playPromise = videoEl.play();
    if (playPromise && typeof playPromise.catch === "function") {
      return playPromise.catch(() => {
        videoEl.muted = true;
        return videoEl.play().catch(() => {});
      });
    }
    return Promise.resolve();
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

  // --- Gate Flow ---

  function handleGateJoinClick(triggeredByKeyboard = false) {
    if (state !== "GATE_LOCKED" && state !== "GATE_WAITING") return;
    state = "GATE_WAITING";
    joinClickedAt = Date.now();
    leftTabSinceJoin = false;
    preloadVideo(video1);

    if (gateSub) {
      gateSub.textContent = "Join the group in the opened tab, then come back here to start GTA VI...";
    }

    if (triggeredByKeyboard) {
      window.open(GROUP_URL, "_blank", "noopener,noreferrer");
    }
  }

  function unlockGateOnReturn() {
    if (state !== "GATE_WAITING") return;
    state = "GATE_UNLOCKED";

    if (gateKicker) {
      gateKicker.textContent = "✓ GROUP VERIFIED · READY TO LAUNCH";
      gateKicker.classList.add("is-verified");
    }
    if (gateHeading) {
      gateHeading.textContent = "YOU'RE IN — PRESS ENTER TO START GTA VI";
    }
    if (gateSub) {
      gateSub.textContent = "Vice City browser session is unlocked. Hit Enter to launch.";
    }

    gateJoinBtn.hidden = true;
    gateEnterBtn.hidden = false;
    preloadVideo(video1);
    preloadVideo(video2);
  }

  // User clicks ENTER (or presses Enter) on Gate -> Hide gate & start Video 1 with full audio
  function launchFromGate() {
    if (state !== "GATE_UNLOCKED") return;
    state = "INTRO";

    gateScreen.classList.remove("is-visible");
    window.setTimeout(() => {
      gateScreen.hidden = true;
    }, 560);

    preloadVideo(video2);
    switchToVideo(video1);
  }

  // --- Seamless Uninterrupted Video & Loading Flow ---

  // Video 1 ends -> Video 2 + GTA VI Loading HUD (0% -> 48%)
  function enterPhase2() {
    if (state !== "INTRO") return;
    state = "LOAD_1";

    preloadVideo(video3);
    setPercent(0);
    hud.classList.add("is-visible");
    hud.setAttribute("aria-hidden", "false");
    startStatusCycle(LOADING_MESSAGES, 2350);

    switchToVideo(video2);

    const tickPhase2 = () => {
      if (state !== "LOAD_1") return;
      const dur = Number.isFinite(video2.duration) && video2.duration > 0 ? video2.duration : 19;
      const ratio = Math.min(1, video2.currentTime / Math.max(0.1, dur - FREEZE_MARGIN_SEC));
      setPercent(Math.floor(ratio * PHASE2_MAX_PERCENT));

      if (video2.ended || (Number.isFinite(video2.duration) && video2.currentTime >= video2.duration - FREEZE_MARGIN_SEC)) {
        enterPhase3();
        return;
      }
      rafId = window.requestAnimationFrame(tickPhase2);
    };

    cancelProgressLoop();
    rafId = window.requestAnimationFrame(tickPhase2);
  }

  // Video 2 ends -> seamlessly continue into Video 3 (48% -> 100%, no pause!)
  function enterPhase3() {
    if (state !== "LOAD_1") return;
    state = "LOAD_2";

    preloadVideo(video4);
    video3.loop = false;
    switchToVideo(video3);

    const tickPhase3 = () => {
      if (state !== "LOAD_2") return;
      const dur = Number.isFinite(video3.duration) && video3.duration > 0 ? video3.duration : 20;
      const ratio = Math.min(1, video3.currentTime / Math.max(0.1, dur - FREEZE_MARGIN_SEC));
      const pct = PHASE2_MAX_PERCENT + Math.floor(ratio * (100 - PHASE2_MAX_PERCENT));
      setPercent(pct);

      if (pct >= 100 || video3.ended || (Number.isFinite(video3.duration) && video3.currentTime >= video3.duration - 0.18)) {
        reachReady100();
        return;
      }
      rafId = window.requestAnimationFrame(tickPhase3);
    };

    cancelProgressLoop();
    rafId = window.requestAnimationFrame(tickPhase3);
  }

  // Reached 100%: Keep Video 3 looping in background + spinner alive + show START [Enter] button
  function reachReady100() {
    if (state !== "LOAD_2") return;
    state = "READY_100";

    cancelProgressLoop();
    setPercent(100);
    startStatusCycle(READY_MESSAGES, 3200);

    video3.loop = true;
    if (video3.paused || video3.ended) {
      safePlay(video3);
    }

    readyIndicator.classList.add("is-visible");
    readyIndicator.setAttribute("aria-hidden", "false");
    startBtn.hidden = false;
  }

  // User clicks START or presses Enter -> Fade out HUD and play final Video 4
  function startFinalScene() {
    if (state !== "READY_100") return;
    state = "FINAL";

    stopStatusCycle();
    video3.loop = false;
    startBtn.hidden = true;
    readyIndicator.classList.remove("is-visible");
    hud.classList.remove("is-visible");
    hud.setAttribute("aria-hidden", "true");

    switchToVideo(video4);
  }

  // Video 4 ended -> Hold final in-game frame and arm instant prank reveal on any input
  function handleFinalVideoEnded() {
    if (state !== "FINAL") return;
    state = "FINAL_ENDED";
    finalEndedAt = Date.now();
    video4.pause();
  }

  // Trigger Gen-Z Rickroll / Prank Reveal screen + confetti burst
  function showPrankReveal() {
    if (state !== "FINAL_ENDED") return;
    state = "PRANKED";

    stage.classList.add("is-pranked");
    prankOverlay.hidden = false;
    prankOverlay.setAttribute("aria-hidden", "false");

    window.requestAnimationFrame(() => {
      prankOverlay.classList.add("is-visible");
      launchConfetti();
    });
  }

  function launchConfetti() {
    if (!confettiCanvas) return;
    const ctx = confettiCanvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    confettiCanvas.width = Math.floor(width * dpr);
    confettiCanvas.height = Math.floor(height * dpr);
    ctx.scale(dpr, dpr);

    const colors = ["#ff5ca8", "#ffaa55", "#5865f2", "#a855f7", "#38bdf8", "#ffffff"];
    const pieces = Array.from({ length: 95 }, () => ({
      x: width * 0.5 + (Math.random() - 0.5) * width * 0.45,
      y: height * 0.35 + (Math.random() - 0.5) * 120,
      vx: (Math.random() - 0.5) * 11,
      vy: -Math.random() * 10 - 3,
      w: Math.random() * 8 + 5,
      h: Math.random() * 5 + 3,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.24,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1
    }));

    let frame = 0;
    const render = () => {
      frame += 1;
      ctx.clearRect(0, 0, width, height);
      let alive = false;

      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.24;
        p.vx *= 0.99;
        p.rot += p.vrot;
        if (frame > 85) p.alpha -= 0.015;

        if (p.alpha > 0 && p.y < height + 40) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.restore();
        }
      }

      if (alive && frame < 190) {
        window.requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, width, height);
      }
    };

    window.requestAnimationFrame(render);
  }

  // --- Event Listeners ---

  gateJoinBtn.addEventListener("click", () => {
    handleGateJoinClick(false);
  });

  gateEnterBtn.addEventListener("click", () => {
    launchFromGate();
  });

  // Detect tab switch away & return after clicking Join Group on Gate
  document.addEventListener("visibilitychange", () => {
    if (state !== "GATE_WAITING") return;
    if (document.hidden) {
      leftTabSinceJoin = true;
    } else if (document.visibilityState === "visible") {
      if (leftTabSinceJoin || Date.now() - joinClickedAt > 700) {
        unlockGateOnReturn();
      }
    }
  });

  window.addEventListener("blur", () => {
    if (state === "GATE_WAITING") {
      leftTabSinceJoin = true;
    }
  });

  window.addEventListener("focus", () => {
    if (state === "GATE_WAITING" && (leftTabSinceJoin || Date.now() - joinClickedAt > 900)) {
      unlockGateOnReturn();
    }
  });

  window.addEventListener("pageshow", () => {
    if (state === "GATE_WAITING" && (leftTabSinceJoin || Date.now() - joinClickedAt > 900)) {
      unlockGateOnReturn();
    }
  });

  // Video transitions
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

  video2.addEventListener("ended", enterPhase3);

  video3.addEventListener("ended", () => {
    if (state === "LOAD_2") {
      reachReady100();
    } else if (state === "READY_100") {
      video3.currentTime = 0;
      safePlay(video3);
    }
  });

  video4.addEventListener("ended", handleFinalVideoEnded);
  video4.addEventListener("timeupdate", () => {
    if (
      state === "FINAL" &&
      Number.isFinite(video4.duration) &&
      video4.duration > 0 &&
      video4.currentTime >= video4.duration - FREEZE_MARGIN_SEC
    ) {
      handleFinalVideoEnded();
    }
  });

  startBtn.addEventListener("click", () => {
    startFinalScene();
  });

  if (copyLinkBtn && copyLinkLabel) {
    copyLinkBtn.addEventListener("click", () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(SITE_URL).then(() => {
          copyLinkLabel.textContent = "Copied! Go prank 'em 🔥";
          window.setTimeout(() => {
            copyLinkLabel.textContent = "Copy Bait Link";
          }, 2200);
        }).catch(() => {});
      }
    });
  }

  // Keyboard interactions
  document.addEventListener("keydown", (event) => {
    if (state === "FINAL_ENDED") {
      event.preventDefault();
      showPrankReveal();
      return;
    }
    if (event.key === "Enter") {
      if (state === "GATE_LOCKED") {
        event.preventDefault();
        handleGateJoinClick(true);
      } else if (state === "GATE_UNLOCKED") {
        event.preventDefault();
        launchFromGate();
      } else if (state === "READY_100") {
        event.preventDefault();
        startFinalScene();
      }
    }
  });

  // Any mouse click / touch / mouse move after Video 4 ends -> Prank reveal
  document.addEventListener("pointerdown", () => {
    if (state === "FINAL_ENDED") {
      showPrankReveal();
    }
  });

  document.addEventListener("mousemove", () => {
    if (state === "FINAL_ENDED" && Date.now() - finalEndedAt > 250) {
      showPrankReveal();
    }
  });

  document.addEventListener("dragstart", (e) => e.preventDefault());
})();
