(function () {
  const engine = window.KanunEngine;
  const audio = window.KanunAudio;
  const card = document.getElementById("card");
  const dock = document.getElementById("dock");
  const boot = document.getElementById("boot");
  const hint = document.getElementById("hint");
  const btnSound = document.getElementById("btn-sound");
  let lastWake = -1;
  const lineCursor = new Map();

  function crafts() {
    return window.KANUN.crafts.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  }

  function renderDock() {
    dock.innerHTML = "";
    crafts().forEach((craft, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pip";
      btn.dataset.id = craft.id;
      btn.textContent = String(i + 1);
      btn.title = craft.name;
      btn.setAttribute("aria-label", (i + 1) + ". " + craft.name);
      btn.addEventListener("click", () => select(craft));
      dock.appendChild(btn);
    });
  }

  function syncDock() {
    const list = crafts();
    [...dock.children].forEach((btn, i) => {
      const awake = engine.craftLevel(i, list.length) > 0.15;
      btn.classList.toggle("sleeping", !awake);
      btn.setAttribute("aria-pressed", engine.state.selected === btn.dataset.id ? "true" : "false");
    });
  }

  function select(craft) {
    if (!craft) return;
    engine.state.selected = craft.id;
    const lines = craft.lines && craft.lines.length ? craft.lines : ["Мастер молчит, но работа уже на небе."];
    const lineIndex = lineCursor.get(craft.id) || 0;
    lineCursor.set(craft.id, (lineIndex + 1) % lines.length);
    document.getElementById("card-craft").textContent = craft.craft || "";
    document.getElementById("card-name").textContent = craft.name || "";
    document.getElementById("card-line").textContent = lines[lineIndex];
    document.getElementById("card-whisper").textContent = craft.whisper || "";
    card.hidden = false;
    hint.hidden = true;
    document.getElementById("count").hidden = true;
    audio.wake(craft);
    syncDock();
  }

  function closeCard() {
    card.hidden = true;
    hint.hidden = false;
    document.getElementById("count").hidden = false;
    engine.state.selected = null;
    syncDock();
  }

  function watchWakes() {
    const list = crafts();
    let awake = 0;
    list.forEach((_, i) => {
      if (engine.craftLevel(i, list.length) > 0.5) awake++;
    });
    if (awake !== lastWake) {
      if (awake > lastWake && lastWake >= 0) {
        const craft = list[awake - 1];
        if (craft) audio.wake(craft);
        if (craft && craft.id === "bell") audio.bell();
      }
      lastWake = awake;
    }
    syncDock();
    document.getElementById("count").textContent = String(awake).padStart(2, "0") + " / 24";
    requestAnimationFrame(watchWakes);
  }

  document.getElementById("sky").addEventListener("pointermove", (e) => {
    engine.setPointer(e.clientX, e.clientY);
  });

  document.getElementById("sky").addEventListener("pointerdown", (e) => {
    engine.setPointer(e.clientX, e.clientY);
    const craft = engine.hitTest(e.clientX, e.clientY);
    if (craft) select(craft);
    else closeCard();
  });

  document.getElementById("card-close").addEventListener("click", closeCard);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeCard();
  });

  btnSound.addEventListener("click", async () => {
    if (audio.isEnabled()) {
      audio.disable();
      btnSound.setAttribute("aria-pressed", "false");
      btnSound.textContent = "Звук";
    } else {
      let ok = false;
      try {
        ok = await audio.enable();
      } catch (err) {
        ok = false;
      }
      btnSound.setAttribute("aria-pressed", ok ? "true" : "false");
      btnSound.textContent = ok ? "Тише" : "Звук";
    }
  });

  document.getElementById("btn-all").addEventListener("click", () => {
    engine.revealAll();
    lastWake = crafts().length;
  });

  document.getElementById("btn-again").addEventListener("click", () => {
    engine.newNight();
    lastWake = -1;
    closeCard();
  });

  function bootWhenReady() {
    const list = crafts();
    if (list.length < 24) {
      requestAnimationFrame(bootWhenReady);
      return;
    }
    // Keep registry order stable for the wake timeline.
    window.KANUN.crafts.sort((a, b) => (a.order || 0) - (b.order || 0));
    renderDock();
    engine.start();
    const params = new URLSearchParams(location.search);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (params.get("all") === "1" || reduce) {
      engine.revealAll();
      lastWake = crafts().length;
    }
    if (reduce) engine.state.running = true;
    watchWakes();
    setTimeout(() => boot.classList.add("gone"), 500);
  }

  bootWhenReady();
})();
