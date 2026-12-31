/* ==========================================================================
   הסיכום שלנו ל-2026 — מנוע סטוריז אינטראקטיבי, פוסטר PNG ועריכה חיה (RTL)
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "us_wrapped_2026_he_v3";
  const SLIDE_NAMES = [
    "פתיחה",
    "2026 במספרים",
    "חידון קצר",
    "טופ 5 דייטים",
    "טיולים והרפתקאות",
    "טופ אוכל",
    "בדיחות פנימיות",
    "הפסקול שלנו",
    "פרסי הזוגיות",
    "הטיפוס הזוגי",
    "הצצה ל-2027",
    "פוסטר סיכום"
  ];

  const DEFAULT_DATA = JSON.parse(JSON.stringify(window.WRAPPED_DATA || {}));

  const state = {
    data: loadData(),
    currentSlide: 0,
    quizIndex: 0,
    quizAnswers: {},
    expandedDateIdx: 0,
    revealedAwards: {},
    autoplay: false,
    autoplayTimer: null,
    audioOn: false,
    audioCtx: null,
    audioInterval: null,
    editorOpen: false,
    editorTab: "basics",
    tocOpen: false
  };

  /* ---------- Persistence ---------- */
  function loadData() {
    const params = new URLSearchParams(window.location.search);
    if (params.get("gift") === "1" || (DEFAULT_DATA.meta && DEFAULT_DATA.meta.giftMode)) {
      const cloned = JSON.parse(JSON.stringify(DEFAULT_DATA));
      cloned.meta.giftMode = true;
      return cloned;
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return deepMerge(JSON.parse(JSON.stringify(DEFAULT_DATA)), JSON.parse(saved));
      }
    } catch (_) {}
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  function saveData() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
    } catch (_) {
      showToast("האחסון מלא — מומלץ לייצא את data.js כדי לשמור שינויים!");
    }
  }

  function deepMerge(target, source) {
    if (!source || typeof source !== "object") return target;
    for (const key of Object.keys(source)) {
      if (
        source[key] &&
        typeof source[key] === "object" &&
        !Array.isArray(source[key]) &&
        target[key] &&
        typeof target[key] === "object"
      ) {
        deepMerge(target[key], source[key]);
      } else {
        target[key] = source[key];
      }
    }
    return target;
  }

  /* ---------- Utilities ---------- */
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function coupleTitle() {
    const m = state.data.meta;
    return `${m.partnerA} ו${m.partnerB}`;
  }

  /* ---------- Confetti FX ---------- */
  const fxParticles = [];
  let fxAnimating = false;

  function burstConfetti(count = 44) {
    const canvas = document.getElementById("fx-canvas");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * window.devicePixelRatio;
    canvas.height = rect.height * window.devicePixelRatio;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);

    const colors = ["#1ED760", "#F5E942", "#FF4E33", "#FF5FA2", "#FFFFFF", "#60A5FA"];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 2.6 + Math.random() * 5.2;
      fxParticles.push({
        x: rect.width / 2,
        y: rect.height * 0.44,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        color: colors[i % colors.length],
        life: 1
      });
    }

    if (!fxAnimating) {
      fxAnimating = true;
      requestAnimationFrame(tickConfetti);
    }
  }

  function tickConfetti() {
    const canvas = document.getElementById("fx-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width / window.devicePixelRatio;
    const h = canvas.height / window.devicePixelRatio;
    ctx.clearRect(0, 0, w, h);

    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16;
      p.rot += p.vrot;
      p.life -= 0.018;
      if (p.life <= 0) {
        fxParticles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.65);
      ctx.restore();
    }

    if (fxParticles.length > 0) {
      requestAnimationFrame(tickConfetti);
    } else {
      fxAnimating = false;
      ctx.clearRect(0, 0, w, h);
    }
  }

  /* ---------- Gentle Offline Web Audio Synth ---------- */
  function toggleAudio() {
    state.audioOn = !state.audioOn;
    const btn = document.getElementById("btn-audio");
    const text = document.getElementById("audio-text");
    if (btn) btn.classList.toggle("active", state.audioOn);
    if (text) text.textContent = state.audioOn ? "סאונד פועל" : "סאונד כבוי";

    if (state.audioOn) startAmbientChords();
    else stopAmbientChords();
  }

  function startAmbientChords() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      if (!state.audioCtx) state.audioCtx = new AudioCtx();
      if (state.audioCtx.state === "suspended") state.audioCtx.resume();

      const chords = [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 392.0]
      ];
      let step = 0;

      const playChord = () => {
        if (!state.audioOn || !state.audioCtx) return;
        const now = state.audioCtx.currentTime;
        const notes = chords[step % chords.length];
        step++;
        notes.forEach((freq, idx) => {
          const osc = state.audioCtx.createOscillator();
          const gain = state.audioCtx.createGain();
          osc.type = "triangle";
          osc.frequency.value = freq;
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.exponentialRampToValueAtTime(0.025, now + 0.12 + idx * 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);
          osc.connect(gain);
          gain.connect(state.audioCtx.destination);
          osc.start(now + idx * 0.04);
          osc.stop(now + 2.4);
        });
      };

      playChord();
      clearInterval(state.audioInterval);
      state.audioInterval = setInterval(playChord, 2400);
    } catch (_) {
      showToast("סאונד לא זמין בדפדפן הזה.");
    }
  }

  function stopAmbientChords() {
    clearInterval(state.audioInterval);
    state.audioInterval = null;
  }

  /* ---------- Slide Rendering ---------- */
  function buildSlidesHTML() {
    const d = state.data;
    const names = coupleTitle();

    return [
      // 1. Cover
      `<article class="slide theme-cover" data-slide="0">
        <div class="geo-layer">
          <div class="blob-1"></div>
          <div class="blob-2"></div>
          <div class="blob-3"></div>
        </div>
        <div class="slide-content">
          <div class="cover-stack">
            <div class="eyebrow reveal d1">${esc(d.meta.coverSubtitle)}</div>
            ${d.meta.coverPhoto ? `<div class="cover-photo-frame zoomable-photo reveal d2" data-interactive="true" data-lightbox-src="${esc(d.meta.coverPhoto)}" data-lightbox-caption="${esc(names)}"><img src="${esc(d.meta.coverPhoto)}" alt="${esc(names)}" /></div>` : ""}
            <div class="cover-year reveal d2">${esc(d.meta.year)}</div>
            <h1 class="cover-names reveal d3">${esc(names)}</h1>
            <p class="subcopy reveal d4">${esc(d.meta.tagline)}</p>
            <button type="button" class="start-cta reveal d5" data-action="next" data-interactive="true">
              בואו נפתח את השנה <span>&#8592;</span>
            </button>
          </div>
        </div>
      </article>`,

      // 2. By the Numbers
      `<article class="slide theme-stats" data-slide="1">
        <div class="geo-layer">
          <div class="geo-ring"></div>
          <div class="geo-pill"></div>
        </div>
        <div class="slide-content">
          <div class="eyebrow reveal d1">${esc(d.stats.eyebrow)}</div>
          <h2 class="headline reveal d2">${esc(d.stats.headline)}</h2>
          <div class="stats-grid">
            ${d.stats.items
              .map(
                (item, i) => `
              <div class="stat-card reveal d${Math.min(i + 2, 6)}">
                <div class="stat-value" data-count="${esc(item.value)}">${esc(item.value)}</div>
                <div>
                  <div class="stat-label">${esc(item.label)}</div>
                  <div class="stat-detail">${esc(item.detail)}</div>
                </div>
              </div>`
              )
              .join("")}
          </div>
          <p class="stats-footnote reveal d6">${esc(d.stats.footnote)}</p>
        </div>
      </article>`,

      // 3. Interactive Mini-Quiz
      `<article class="slide theme-quiz" data-slide="2">
        <div class="geo-layer">
          <div class="geo-arc"></div>
          <div class="geo-star"></div>
        </div>
        <div class="slide-content">
          <div class="eyebrow reveal d1">${esc(d.quiz.eyebrow)}</div>
          <h2 class="headline reveal d2">${esc(d.quiz.headline)}</h2>
          <div id="quiz-slot" class="reveal d3" data-interactive="true"></div>
        </div>
      </article>`,

      // 4. Top 5 Dates
      `<article class="slide theme-dates" data-slide="3">
        <div class="geo-layer">
          <div class="geo-stripe"></div>
        </div>
        <div class="slide-content">
          <div class="eyebrow reveal d1">${esc(d.topDates.eyebrow)}</div>
          <h2 class="headline reveal d2">${esc(d.topDates.headline)}</h2>
          <div class="dates-list" id="dates-list" data-interactive="true"></div>
          <div class="tap-hint reveal d6">לחצי על כל דייט כדי לקרוא את הזיכרון</div>
        </div>
      </article>`,

      // 5. Trips & Adventures
      `<article class="slide theme-trips" data-slide="4">
        <div class="geo-layer">
          <div class="geo-arch"></div>
          <div class="geo-dot"></div>
        </div>
        <div class="slide-content">
          <div class="eyebrow reveal d1">${esc(d.trips.eyebrow)}</div>
          <h2 class="headline reveal d2">${esc(d.trips.headline)}</h2>
          <div class="trips-list">
            ${d.trips.items
              .map(
                (t, i) => `
              <div class="trip-ticket reveal d${Math.min(i + 2, 6)}">
                <div class="trip-top">
                  <span class="trip-code">${esc(t.code || "TRIP")}</span>
                  <span class="trip-tag">${esc(t.tag)}</span>
                </div>
                <div class="trip-row-body">
                  ${t.photo ? `<img class="trip-photo zoomable-photo" data-interactive="true" data-lightbox-src="${esc(t.photo)}" data-lightbox-caption="${esc(t.destination)} · ${esc(t.when)}" src="${esc(t.photo)}" alt="${esc(t.destination)}" />` : ""}
                  <div>
                    <div class="trip-dest">${esc(t.destination)}</div>
                    <div class="trip-when">${esc(t.when)}</div>
                  </div>
                </div>
                <p class="trip-highlight">${esc(t.highlight)}</p>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </article>`,

      // 6. Top Food Spots
      `<article class="slide theme-food" data-slide="5">
        <div class="geo-layer">
          <div class="geo-slice"></div>
        </div>
        <div class="slide-content">
          <div class="eyebrow reveal d1">${esc(d.food.eyebrow)}</div>
          <h2 class="headline reveal d2">${esc(d.food.headline)}</h2>
          <div class="food-list">
            ${d.food.items
              .map(
                (f, i) => `
              <div class="food-card reveal d${Math.min(i + 2, 6)}">
                <div>
                  <div class="food-name">${esc(f.name)}</div>
                  <div class="food-dish">${esc(f.dish)}</div>
                  <div class="food-verdict">${esc(f.verdict)}</div>
                </div>
                <div class="food-visits">${esc(f.visits)}</div>
              </div>`
              )
              .join("")}
          </div>
          <div class="food-banner reveal d6">${esc(d.food.signatureStat)}</div>
        </div>
      </article>`,

      // 7. Inside Jokes
      `<article class="slide theme-jokes" data-slide="6">
        <div class="geo-layer">
          <div class="geo-wave"></div>
        </div>
        <div class="slide-content">
          <div class="eyebrow reveal d1">${esc(d.insideJokes.eyebrow)}</div>
          <h2 class="headline reveal d2">${esc(d.insideJokes.headline)}</h2>
          <div class="jokes-stack">
            ${d.insideJokes.items
              .map(
                (j, i) => `
              <div class="joke-card reveal d${Math.min(i + 2, 6)}">
                <span class="joke-badge">${esc(j.rating)}</span>
                <div class="joke-phrase">${esc(j.phrase)}</div>
                <div class="joke-origin">${esc(j.origin)}</div>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </article>`,

      // 8. 2026 Soundtrack
      `<article class="slide theme-soundtrack" data-slide="7">
        <div class="geo-layer">
          <div class="geo-disc"></div>
        </div>
        <div class="slide-content">
          <div class="eyebrow reveal d1">
            <span class="eq-bars" aria-hidden="true"><span></span><span></span><span></span></span>
            ${esc(d.soundtrack.eyebrow)}
          </div>
          <h2 class="headline reveal d2">${esc(d.soundtrack.headline)}</h2>
          <div class="track-list" data-interactive="true">
            ${d.soundtrack.tracks
              .map(
                (tr, i) => `
              <a class="track-row reveal d${Math.min(i + 2, 6)}" href="${esc(tr.spotifyUrl || "#")}" target="_blank" rel="noopener noreferrer">
                <span class="track-num">${i + 1}</span>
                <div class="track-info">
                  <div class="track-title">${esc(tr.title)}</div>
                  <div class="track-artist">${esc(tr.artist)}${tr.duration ? ` · ${esc(tr.duration)}` : ""}</div>
                  ${tr.memory ? `<div class="track-memory">${esc(tr.memory)}</div>` : ""}
                </div>
                <span class="track-link-pill">Spotify ↖</span>
              </a>`
              )
              .join("")}
          </div>
          ${d.soundtrack.concertHighlight ? `<div class="concert-chip reveal d6">★ ${esc(d.soundtrack.concertHighlight)}</div>` : ""}
        </div>
      </article>`,

      // 9. Couple Awards
      `<article class="slide theme-awards" data-slide="8">
        <div class="geo-layer">
          <div class="geo-ribbon"></div>
        </div>
        <div class="slide-content">
          <div class="eyebrow reveal d1">${esc(d.awards.eyebrow)}</div>
          <h2 class="headline reveal d2">${esc(d.awards.headline)}</h2>
          <div class="awards-grid" id="awards-grid" data-interactive="true"></div>
        </div>
      </article>`,

      // 10. Couple Archetype
      `<article class="slide theme-archetype" data-slide="9">
        <div class="geo-layer">
          <div class="geo-aura"></div>
        </div>
        <div class="slide-content">
          <div class="eyebrow reveal d1">${esc(d.archetype.eyebrow)}</div>
          <h2 class="archetype-title reveal d2">${esc(d.archetype.title)}</h2>
          <p class="subcopy reveal d3">${esc(d.archetype.subtitle)}</p>
          <blockquote class="archetype-motto reveal d4">${esc(d.archetype.motto)}</blockquote>
          <div class="dna-list reveal d5">
            ${d.archetype.dna
              .map(
                (item) => `
              <div>
                <div class="dna-row-head">
                  <span>${esc(item.label)}</span>
                  <span>${Number(item.pct) || 0}%</span>
                </div>
                <div class="dna-track">
                  <div class="dna-fill" style="width:${Math.min(100, Math.max(0, Number(item.pct) || 0))}%; background:${esc(item.color || "#1ED760")};"></div>
                </div>
              </div>`
              )
              .join("")}
          </div>
        </div>
      </article>`,

      // 11. 2027 Bucket List
      `<article class="slide theme-future" data-slide="10">
        <div class="geo-layer">
          <div class="geo-sun"></div>
        </div>
        <div class="slide-content">
          <div class="eyebrow reveal d1">${esc(d.bucketList2027.eyebrow)}</div>
          <h2 class="headline reveal d2">${esc(d.bucketList2027.headline)}</h2>
          <p class="subcopy reveal d3">${esc(d.bucketList2027.subtitle)}</p>
          <div class="bucket-list" id="bucket-list" data-interactive="true"></div>
        </div>
      </article>`,

      // 12. Summary Poster
      `<article class="slide theme-summary" data-slide="11">
        <div class="slide-content">
          <div class="eyebrow reveal d1">${esc(d.summary.eyebrow)}</div>
          <div class="poster-card reveal d2">
            <div class="poster-header">
              <div>
                <div class="poster-kicker">מהדורת סיכום השנה</div>
                <div class="poster-names">${esc(names)}</div>
              </div>
              <span class="poster-year-pill">${esc(d.meta.year)}</span>
            </div>
            <div class="poster-grid">
              <div class="poster-cell">
                <div class="poster-kicker">הדייט הכי טוב</div>
                <div class="poster-val">${esc((d.topDates.items[0] && d.topDates.items[0].title) || "—")}</div>
              </div>
              <div class="poster-cell">
                <div class="poster-kicker">טיול השנה</div>
                <div class="poster-val">${esc((d.trips.items[0] && d.trips.items[0].destination) || "—")}</div>
              </div>
              <div class="poster-cell">
                <div class="poster-kicker">שיר השנה</div>
                <div class="poster-val">${esc((d.soundtrack.tracks[0] && d.soundtrack.tracks[0].title) || "—")}</div>
              </div>
              <div class="poster-cell">
                <div class="poster-kicker">מקום האוכל שלנו</div>
                <div class="poster-val">${esc((d.food.items[0] && d.food.items[0].name) || "—")}</div>
              </div>
              <div class="poster-cell wide">
                <div class="poster-kicker">הטיפוס הזוגי שלנו</div>
                <div class="poster-val">${esc(d.archetype.title)}</div>
              </div>
            </div>
            <p class="poster-closing">${esc(d.summary.closingNote)}</p>
          </div>

          <div class="summary-actions reveal d4" data-interactive="true">
            <button type="button" class="summary-btn" id="btn-download-poster">⬇ הורדת פוסטר PNG</button>
            <button type="button" class="summary-btn secondary" id="btn-replay">↺ מהתחלה</button>
            ${!d.meta.giftMode ? `<button type="button" class="summary-btn secondary" id="btn-summary-edit">✎ עריכה</button>` : ""}
          </div>
        </div>
      </article>`
    ].join("");
  }

  function renderAll() {
    const container = document.getElementById("slides-container");
    container.innerHTML = buildSlidesHTML();

    const brandLabel = document.getElementById("brand-label");
    if (brandLabel) brandLabel.textContent = `${coupleTitle()} · סיכום ${state.data.meta.year}`;
    document.title = `${coupleTitle()} — סיכום ${state.data.meta.year}`;

    const customizeBtn = document.getElementById("btn-customize");
    if (customizeBtn) {
      customizeBtn.style.display = state.data.meta.giftMode ? "none" : "inline-flex";
    }

    renderProgressBars();
    renderTOC();
    renderQuiz();
    renderDatesList();
    renderAwards();
    renderBucketList();
    wireSlideSpecificButtons();
    showSlide(state.currentSlide, { skipConfetti: true });
  }

  function renderProgressBars() {
    const bar = document.getElementById("progress-bars");
    bar.innerHTML = SLIDE_NAMES.map(
      (name, i) => `
      <div class="progress-seg" data-jump="${i}" role="tab" aria-label="שקופית ${i + 1}: ${esc(name)}" title="${esc(name)}">
        <div class="progress-seg-track"><div class="progress-seg-fill"></div></div>
      </div>`
    ).join("");

    bar.querySelectorAll(".progress-seg").forEach((seg) => {
      seg.addEventListener("click", (e) => {
        e.stopPropagation();
        showSlide(Number(seg.dataset.jump));
      });
    });
  }

  function renderTOC() {
    const toc = document.getElementById("toc-popover");
    toc.innerHTML = SLIDE_NAMES.map(
      (name, i) => `
      <button type="button" class="toc-item ${i === state.currentSlide ? "current" : ""}" data-jump="${i}">
        <span class="toc-num">${String(i + 1).padStart(2, "0")}</span>
        <span>${esc(name)}</span>
      </button>`
    ).join("");

    toc.querySelectorAll(".toc-item").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleTOC(false);
        showSlide(Number(btn.dataset.jump));
      });
    });
  }

  /* ---------- Interactive Sub-Widgets ---------- */
  function renderQuiz() {
    const slot = document.getElementById("quiz-slot");
    if (!slot) return;
    const qs = state.data.quiz.questions || [];
    if (!qs.length) {
      slot.innerHTML = `<div class="quiz-card">הוסיפו שאלות חידון בתפריט העריכה!</div>`;
      return;
    }
    const idx = Math.min(state.quizIndex, qs.length - 1);
    const q = qs[idx];
    const picked = state.quizAnswers[idx];
    const answered = picked !== undefined;
    const score = Object.keys(state.quizAnswers).reduce(
      (acc, k) => acc + (state.quizAnswers[k] === qs[k]?.correctIndex ? 1 : 0),
      0
    );
    const letters = ["א", "ב", "ג", "ד"];

    slot.innerHTML = `
      <div class="quiz-card">
        <div class="quiz-step-row">
          <span>שאלה ${idx + 1} מתוך ${qs.length}</span>
          <span>ניקוד: ${score}/${qs.length}</span>
        </div>
        <div class="quiz-question">${esc(q.question)}</div>
        <div class="quiz-options">
          ${q.options
            .map((opt, oi) => {
              let cls = "quiz-opt";
              if (answered) {
                if (oi === q.correctIndex) cls += " correct";
                else if (oi === picked) cls += " wrong";
                else cls += " dimmed";
              }
              return `
                <button type="button" class="${cls}" data-opt="${oi}" ${answered ? "disabled" : ""}>
                  <span class="quiz-opt-letter">${letters[oi] || oi + 1}</span>
                  <span>${esc(opt)}</span>
                </button>`;
            })
            .join("")}
        </div>
        ${
          answered
            ? `
          <div class="quiz-feedback">
            ${picked === q.correctIndex ? "בול! " : "קרוב! "}${esc(q.reveal)}
          </div>
          <button type="button" class="quiz-next-btn" id="quiz-advance-btn">
            ${idx < qs.length - 1 ? "לשאלה הבאה ←" : "לטופ 5 דייטים ←"}
          </button>`
            : ""
        }
      </div>`;

    slot.querySelectorAll(".quiz-opt").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const choice = Number(btn.dataset.opt);
        state.quizAnswers[idx] = choice;
        if (choice === q.correctIndex) burstConfetti(36);
        renderQuiz();
      });
    });

    const adv = document.getElementById("quiz-advance-btn");
    if (adv) {
      adv.addEventListener("click", (e) => {
        e.stopPropagation();
        if (idx < qs.length - 1) {
          state.quizIndex = idx + 1;
          renderQuiz();
        } else {
          showSlide(state.currentSlide + 1);
        }
      });
    }
  }

  function renderDatesList() {
    const list = document.getElementById("dates-list");
    if (!list) return;
    list.innerHTML = (state.data.topDates.items || [])
      .map((item, i) => {
        const expanded = state.expandedDateIdx === i;
        return `
        <button type="button" class="date-row ${i === 0 ? "is-top" : ""} ${expanded ? "expanded" : ""}" data-date-idx="${i}">
          <div class="date-row-main">
            <span class="date-rank">${i + 1}</span>
            <div class="date-thumb">
              ${item.photo ? `<img src="${esc(item.photo)}" alt="${esc(item.title)}" />` : `#${i + 1}`}
            </div>
            <div class="date-info">
              <div class="date-title">${esc(item.title)}</div>
              <div class="date-meta">${esc(item.date)} · ${esc(item.location)}</div>
            </div>
            <span class="date-chevron">▾</span>
          </div>
          <div class="date-note">
            <div>${esc(item.note)}</div>
            ${item.photo ? `<img class="date-photo-full zoomable-photo" data-lightbox-src="${esc(item.photo)}" data-lightbox-caption="${esc(item.title)} · ${esc(item.date)}" src="${esc(item.photo)}" alt="${esc(item.title)}" />` : ""}
          </div>
        </button>`;
      })
      .join("");

    list.querySelectorAll(".date-row").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const photoEl = e.target.closest("[data-lightbox-src]");
        if (photoEl) {
          openLightbox(photoEl.dataset.lightboxSrc, photoEl.dataset.lightboxCaption);
          return;
        }
        const idx = Number(btn.dataset.dateIdx);
        state.expandedDateIdx = state.expandedDateIdx === idx ? -1 : idx;
        renderDatesList();
      });
    });
  }

  function renderAwards() {
    const grid = document.getElementById("awards-grid");
    if (!grid) return;
    grid.innerHTML = (state.data.awards.items || [])
      .map((aw, i) => {
        const open = Boolean(state.revealedAwards[i]);
        return `
        <button type="button" class="award-card ${open ? "revealed" : ""}" data-award-idx="${i}">
          <div class="award-cat">
            <span>★ ${esc(aw.category)}</span>
            <span>${open ? "הזוכה" : "לחצי לפתיחה"}</span>
          </div>
          <div class="award-body">
            ${
              open
                ? `<div class="award-winner">${esc(aw.winner)}</div>
                   <div class="award-note">${esc(aw.note)}</div>`
                : `<div class="award-sealed">מעטפה חתומה · 2026</div>`
            }
          </div>
        </button>`;
      })
      .join("");

    grid.querySelectorAll(".award-card").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.awardIdx);
        const wasOpen = Boolean(state.revealedAwards[idx]);
        state.revealedAwards[idx] = !wasOpen;
        if (!wasOpen) burstConfetti(28);
        renderAwards();
      });
    });
  }

  function renderBucketList() {
    const list = document.getElementById("bucket-list");
    if (!list) return;
    list.innerHTML = (state.data.bucketList2027.items || [])
      .map(
        (item, i) => `
      <button type="button" class="bucket-item ${item.locked ? "locked" : ""}" data-bucket-idx="${i}">
        <span class="bucket-check">${item.locked ? "✓" : ""}</span>
        <div>
          <div class="bucket-title">${esc(item.title)}</div>
          <div class="bucket-detail">${esc(item.detail)}</div>
        </div>
      </button>`
      )
      .join("");

    list.querySelectorAll(".bucket-item").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.bucketIdx);
        const target = state.data.bucketList2027.items[idx];
        if (!target) return;
        if (target.surprise) {
          target.locked = true;
          burstConfetti(70);
          saveData();
          renderBucketList();
          openSurpriseModal(target.surprise);
          return;
        }
        target.locked = !target.locked;
        if (target.locked) burstConfetti(20);
        saveData();
        renderBucketList();
      });
    });
  }

  function openSurpriseModal(s) {
    const bd = document.getElementById("surprise-backdrop");
    const card = document.getElementById("surprise-card");
    if (!bd || !card) return;
    toggleAutoplay(false);
    const stepsHtml = (s.howTo || []).map((step) => `<li>${esc(step)}</li>`).join("");
    card.innerHTML = `
      <button type="button" class="surprise-close-x" id="surprise-close-x" aria-label="סגירה">✕</button>
      <span class="surprise-badge">${esc(s.badge || "🎁 הפתעה!")}</span>
      <div class="surprise-header-names">${esc(s.forWho || "")}${s.fromWho ? ` · ${esc(s.fromWho)}` : ""}</div>
      <h3 class="surprise-title">${esc(s.title || "")}</h3>
      ${s.dedication ? `<div class="surprise-dedication">${esc(s.dedication)}</div>` : ""}
      <div class="surprise-grid">
        ${s.tickets ? `<div class="surprise-cell"><div class="surprise-cell-k">כרטיסים</div><div class="surprise-cell-v">${esc(s.tickets)}</div></div>` : ""}
        ${s.location ? `<div class="surprise-cell"><div class="surprise-cell-k">מיקום</div><div class="surprise-cell-v">${esc(s.location)}</div></div>` : ""}
        ${s.schedule ? `<div class="surprise-cell"><div class="surprise-cell-k">מועד</div><div class="surprise-cell-v">${esc(s.schedule)}</div></div>` : ""}
        ${s.validity ? `<div class="surprise-cell"><div class="surprise-cell-k">תוקף</div><div class="surprise-cell-v">${esc(s.validity)}</div></div>` : ""}
      </div>
      ${s.contact ? `<div class="surprise-contact">לתיאום המועד: ${esc(s.contact)}</div>` : ""}
      ${stepsHtml ? `<div class="surprise-howto"><div class="surprise-howto-title">איך מממשים?</div><ol>${stepsHtml}</ol></div>` : ""}
      ${s.footerNote ? `<div class="surprise-footnote">${esc(s.footerNote)}</div>` : ""}
      <button type="button" class="surprise-cta" id="surprise-cta">${esc(s.cta || "יששש! סגור")}</button>
    `;
    const closeX = document.getElementById("surprise-close-x");
    const cta = document.getElementById("surprise-cta");
    if (closeX) closeX.addEventListener("click", closeSurpriseModal);
    if (cta) cta.addEventListener("click", closeSurpriseModal);
    bd.classList.add("open");
    bd.setAttribute("aria-hidden", "false");
  }

  function closeSurpriseModal() {
    const bd = document.getElementById("surprise-backdrop");
    if (!bd) return;
    bd.classList.remove("open");
    bd.setAttribute("aria-hidden", "true");
  }

  function wireSlideSpecificButtons() {
    const startBtn = document.querySelector('[data-action="next"]');
    if (startBtn) {
      startBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        showSlide(1);
      });
    }

    const replayBtn = document.getElementById("btn-replay");
    if (replayBtn) {
      replayBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.quizIndex = 0;
        state.quizAnswers = {};
        state.revealedAwards = {};
        renderQuiz();
        renderAwards();
        showSlide(0);
      });
    }

    const posterBtn = document.getElementById("btn-download-poster");
    if (posterBtn) {
      posterBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        downloadSummaryPoster();
      });
    }

    const editBtn = document.getElementById("btn-summary-edit");
    if (editBtn) {
      editBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openEditor();
      });
    }

    document.querySelectorAll("#slides-container [data-lightbox-src]").forEach((el) => {
      if (el.closest("#dates-list")) return;
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        openLightbox(el.dataset.lightboxSrc, el.dataset.lightboxCaption);
      });
    });
  }

  function openLightbox(src, caption) {
    const lb = document.getElementById("lightbox");
    const img = document.getElementById("lightbox-img");
    const cap = document.getElementById("lightbox-caption");
    if (!lb || !img) return;
    img.src = src;
    img.alt = caption || "";
    if (cap) cap.textContent = caption || "";
    lb.classList.add("open");
    lb.setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    const lb = document.getElementById("lightbox");
    if (!lb) return;
    lb.classList.remove("open");
    lb.setAttribute("aria-hidden", "true");
  }

  /* ---------- Slide Navigation & Count-up ---------- */
  function showSlide(index, opts = {}) {
    const total = SLIDE_NAMES.length;
    const next = Math.max(0, Math.min(total - 1, index));
    state.currentSlide = next;

    document.querySelectorAll(".slide").forEach((el, i) => {
      el.classList.toggle("is-active", i === next);
      if (i === next) el.scrollTop = 0;
    });

    document.querySelectorAll(".progress-seg").forEach((seg, i) => {
      seg.classList.toggle("done", i < next);
      seg.classList.toggle("active", i === next);
    });

    document.querySelectorAll(".toc-item").forEach((item, i) => {
      item.classList.toggle("current", i === next);
    });

    const counter = document.getElementById("slide-counter");
    if (counter) {
      counter.textContent = `${String(next + 1).padStart(2, "0")} / ${total} · ${SLIDE_NAMES[next]}`;
    }

    const prevBtn = document.getElementById("btn-prev");
    const nextBtn = document.getElementById("btn-next");
    if (prevBtn) prevBtn.disabled = next === 0;
    if (nextBtn) nextBtn.disabled = next === total - 1;

    if (next === 1) animateCountUps();
    if (next === total - 1 && !opts.skipConfetti) burstConfetti(55);

    scheduleAutoplay();
  }

  function animateCountUps() {
    document.querySelectorAll(".stat-value[data-count]").forEach((el) => {
      const raw = el.getAttribute("data-count") || "";
      const num = parseInt(raw.replace(/[^0-9]/g, ""), 10);
      if (isNaN(num) || num <= 1) return;
      const suffix = raw.replace(/[0-9,]/g, "");
      const hasComma = raw.includes(",");
      const duration = 700;
      const start = performance.now();

      function step(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(num * eased);
        el.textContent = (hasComma ? current.toLocaleString() : String(current)) + suffix;
        if (progress < 1) requestAnimationFrame(step);
        else el.textContent = raw;
      }
      requestAnimationFrame(step);
    });
  }

  function scheduleAutoplay() {
    clearTimeout(state.autoplayTimer);
    if (!state.autoplay) return;
    if (state.currentSlide >= SLIDE_NAMES.length - 1) {
      toggleAutoplay(false);
      return;
    }
    state.autoplayTimer = setTimeout(() => {
      showSlide(state.currentSlide + 1);
    }, 6800);
  }

  function toggleAutoplay(force) {
    state.autoplay = typeof force === "boolean" ? force : !state.autoplay;
    const btn = document.getElementById("btn-autoplay");
    if (btn) {
      btn.classList.toggle("active", state.autoplay);
      btn.textContent = state.autoplay ? "❚❚ אוטומטי" : "▶ אוטומטי";
    }
    scheduleAutoplay();
  }

  function toggleTOC(force) {
    state.tocOpen = typeof force === "boolean" ? force : !state.tocOpen;
    const toc = document.getElementById("toc-popover");
    if (toc) toc.classList.toggle("open", state.tocOpen);
  }

  /* ---------- High-Res 1080x1920 RTL Hebrew Poster PNG Generator ---------- */
  function downloadSummaryPoster() {
    const d = state.data;
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext("2d");

    // Background
    ctx.fillStyle = "#111111";
    ctx.fillRect(0, 0, 1080, 1920);

    // Decorative Wrapped Blobs (mirrored for RTL balance)
    ctx.fillStyle = "#1ED760";
    ctx.beginPath();
    ctx.arc(120, 180, 290, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FF4E33";
    ctx.beginPath();
    ctx.arc(970, 1790, 310, 0, Math.PI * 2);
    ctx.fill();

    // Main Yellow Poster Card
    roundRect(ctx, 76, 130, 928, 1660, 48, "#F5E942");

    // Enable native RTL text layout on canvas
    ctx.direction = "rtl";
    ctx.textAlign = "right";

    // Header (right side in RTL)
    ctx.fillStyle = "#111111";
    ctx.font = "800 32px 'Heebo', 'Rubik', 'Arial Hebrew', sans-serif";
    ctx.fillText("מהדורת סיכום השנה שלנו", 944, 232);

    ctx.font = "900 84px 'Heebo', 'Rubik', 'Arial Hebrew', sans-serif";
    ctx.fillText(coupleTitle(), 944, 330);

    // Year pill on the LEFT side
    roundRect(ctx, 136, 210, 175, 76, 38, "#111111");
    ctx.save();
    ctx.direction = "ltr";
    ctx.textAlign = "center";
    ctx.fillStyle = "#1ED760";
    ctx.font = "900 40px 'Heebo', 'Rubik', sans-serif";
    ctx.fillText(d.meta.year, 223, 262);
    ctx.restore();

    // Divider
    ctx.fillStyle = "#111111";
    ctx.fillRect(136, 376, 808, 6);

    const blocks = [
      { k: "הדייט הכי טוב של השנה", v: (d.topDates.items[0] && d.topDates.items[0].title) || "—" },
      { k: "טיול השנה", v: (d.trips.items[0] && d.trips.items[0].destination) || "—" },
      { k: "שיר השנה שלנו", v: (d.soundtrack.tracks[0] && `${d.soundtrack.tracks[0].title} — ${d.soundtrack.tracks[0].artist}`) || "—" },
      { k: "מקום האוכל שלנו", v: (d.food.items[0] && d.food.items[0].name) || "—" },
      { k: "בדיחה פנימית בהיכל התהילה", v: (d.insideJokes.items[0] && d.insideJokes.items[0].phrase) || "—" }
    ];

    let y = 430;
    blocks.forEach((b) => {
      roundRect(ctx, 136, y, 808, 162, 26, "rgba(17,17,17,0.08)");
      ctx.fillStyle = "rgba(17,17,17,0.68)";
      ctx.font = "800 25px 'Heebo', 'Rubik', 'Arial Hebrew', sans-serif";
      ctx.fillText(b.k, 908, y + 52);

      ctx.fillStyle = "#111111";
      ctx.font = "900 42px 'Heebo', 'Rubik', 'Arial Hebrew', sans-serif";
      drawWrappedTextRTL(ctx, b.v, 908, y + 112, 736, 48, 2);
      y += 186;
    });

    // Dark Archetype Box
    roundRect(ctx, 136, y + 10, 808, 210, 30, "#111111");
    ctx.fillStyle = "#1ED760";
    ctx.font = "800 26px 'Heebo', 'Rubik', 'Arial Hebrew', sans-serif";
    ctx.fillText("הטיפוס הזוגי שלנו", 906, y + 66);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 54px 'Heebo', 'Rubik', 'Arial Hebrew', sans-serif";
    drawWrappedTextRTL(ctx, d.archetype.title, 906, y + 136, 730, 58, 2);

    // Closing note
    ctx.fillStyle = "#111111";
    ctx.font = "700 32px 'Heebo', 'Rubik', 'Arial Hebrew', sans-serif";
    drawWrappedTextRTL(ctx, d.summary.closingNote, 944, y + 286, 808, 46, 3);

    const link = document.createElement("a");
    link.download = `our-${d.meta.year}-wrapped-poster.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
    showToast("פוסטר הסיכום ירד כתמונת PNG!");
  }

  function roundRect(ctx, x, y, w, h, r, fill) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function drawWrappedTextRTL(ctx, text, xRight, y, maxW, lineH, maxLines) {
    const words = String(text || "").split(" ");
    let line = "";
    let lines = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, xRight, y + lines * lineH);
        line = words[i];
        lines++;
        if (lines >= maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, xRight, y + lines * lineH);
  }

  /* ---------- Live Customize Drawer (Hebrew) ---------- */
  const EDITOR_TABS = [
    { id: "basics", label: "כללי", slide: 0 },
    { id: "stats", label: "מספרים", slide: 1 },
    { id: "quiz", label: "חידון", slide: 2 },
    { id: "dates", label: "טופ 5 דייטים", slide: 3 },
    { id: "trips", label: "טיולים", slide: 4 },
    { id: "food", label: "אוכל", slide: 5 },
    { id: "jokes", label: "בדיחות", slide: 6 },
    { id: "music", label: "פסקול", slide: 7 },
    { id: "awards", label: "פרסים", slide: 8 },
    { id: "vibe", label: "טיפוס זוגי", slide: 9 },
    { id: "future", label: "2027", slide: 10 }
  ];

  function openEditor() {
    state.editorOpen = true;
    toggleAutoplay(false);
    const bd = document.getElementById("editor-backdrop");
    bd.classList.add("open");
    bd.setAttribute("aria-hidden", "false");
    renderEditor();
  }

  function closeEditor() {
    state.editorOpen = false;
    const bd = document.getElementById("editor-backdrop");
    bd.classList.remove("open");
    bd.setAttribute("aria-hidden", "true");
  }

  function renderEditor() {
    const tabsEl = document.getElementById("editor-tabs");
    tabsEl.innerHTML = EDITOR_TABS.map(
      (t) => `<button type="button" class="ed-tab ${t.id === state.editorTab ? "active" : ""}" data-tab="${t.id}">${t.label}</button>`
    ).join("");

    tabsEl.querySelectorAll(".ed-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.editorTab = btn.dataset.tab;
        const found = EDITOR_TABS.find((t) => t.id === state.editorTab);
        if (found) showSlide(found.slide, { skipConfetti: true });
        renderEditor();
      });
    });

    const body = document.getElementById("editor-body");
    body.innerHTML = "";
    const d = state.data;

    if (state.editorTab === "basics") {
      body.appendChild(
        makeGroup("שמות ושער", [
          makeRow([
            makeInput("השם שלך", d.meta.partnerA, (v) => { d.meta.partnerA = v; sync(); }),
            makeInput("השם שלה", d.meta.partnerB, (v) => { d.meta.partnerB = v; sync(); })
          ]),
          makeInput("שנה", d.meta.year, (v) => { d.meta.year = v; sync(); }),
          makeInput("כותרת עליונה", d.meta.coverSubtitle, (v) => { d.meta.coverSubtitle = v; sync(); }),
          makeTextarea("משפט פתיחה", d.meta.tagline, (v) => { d.meta.tagline = v; sync(); }),
          makePhotoPicker("תמונת שער (אופציונלי)", d.meta.coverPhoto, (v) => { d.meta.coverPhoto = v; sync(); renderEditor(); }),
          makeTextarea("הקדשה בסוף הפוסטר", d.summary.closingNote, (v) => { d.summary.closingNote = v; sync(); })
        ])
      );
    } else if (state.editorTab === "stats") {
      body.appendChild(
        makeGroup("כותרת השקופית", [
          makeInput("כותרת", d.stats.headline, (v) => { d.stats.headline = v; sync(); }),
          makeInput("שורה תחתונה", d.stats.footnote, (v) => { d.stats.footnote = v; sync(); })
        ])
      );
      d.stats.items.forEach((item, idx) => {
        body.appendChild(
          makeGroup(`נתון #${idx + 1}`, [
            makeRow([
              makeInput("מספר גדול", item.value, (v) => { item.value = v; sync(); }),
              makeInput("כותרת", item.label, (v) => { item.label = v; sync(); })
            ]),
            makeInput("פירוט קצר", item.detail, (v) => { item.detail = v; sync(); })
          ])
        );
      });
    } else if (state.editorTab === "quiz") {
      d.quiz.questions.forEach((q, idx) => {
        body.appendChild(
          makeGroup(
            `שאלה #${idx + 1}`,
            [
              makeTextarea("שאלה", q.question, (v) => { q.question = v; sync(); }),
              ...q.options.map((opt, oi) =>
                makeInput(`אפשרות ${oi + 1}${oi === q.correctIndex ? " (נכונה)" : ""}`, opt, (v) => {
                  q.options[oi] = v;
                  sync();
                })
              ),
              makeInput("מספר התשובה הנכונה (1-4)", String(q.correctIndex + 1), (v) => {
                const n = Math.max(1, Math.min(4, parseInt(v, 10) || 1));
                q.correctIndex = n - 1;
                sync();
              }),
              makeTextarea("הודעת חשיפה", q.reveal, (v) => { q.reveal = v; sync(); })
            ],
            () => { d.quiz.questions.splice(idx, 1); sync(); renderEditor(); }
          )
        );
      });
      body.appendChild(
        makeAddBtn("+ הוספת שאלה לחידון", () => {
          d.quiz.questions.push({
            question: "שאלת זיכרון חדשה?",
            options: ["אפשרות א׳", "אפשרות ב׳", "אפשרות ג׳", "אפשרות ד׳"],
            correctIndex: 0,
            reveal: "הסיפור שמאחורי התשובה..."
          });
          sync();
          renderEditor();
        })
      );
    } else if (state.editorTab === "dates") {
      body.appendChild(makeGroup("כותרת", [makeInput("כותרת", d.topDates.headline, (v) => { d.topDates.headline = v; sync(); })]));
      d.topDates.items.forEach((item, idx) => {
        body.appendChild(
          makeGroup(`דייט #${idx + 1}`, [
            makeInput("שם הדייט", item.title, (v) => { item.title = v; sync(); }),
            makeRow([
              makeInput("חודש / תאריך", item.date, (v) => { item.date = v; sync(); }),
              makeInput("מיקום", item.location, (v) => { item.location = v; sync(); })
            ]),
            makeTextarea("זיכרון מהדייט", item.note, (v) => { item.note = v; sync(); }),
            makePhotoPicker("תמונה מהדייט", item.photo, (v) => { item.photo = v; sync(); renderEditor(); })
          ])
        );
      });
    } else if (state.editorTab === "trips") {
      body.appendChild(makeGroup("כותרת", [makeInput("כותרת", d.trips.headline, (v) => { d.trips.headline = v; sync(); })]));
      d.trips.items.forEach((t, idx) => {
        body.appendChild(
          makeGroup(
            `טיול #${idx + 1}`,
            [
              makeRow([
                makeInput("יעד", t.destination, (v) => { t.destination = v; sync(); }),
                makeInput("קוד חותמת", t.code, (v) => { t.code = v; sync(); })
              ]),
              makeRow([
                makeInput("מתי", t.when, (v) => { t.when = v; sync(); }),
                makeInput("תגית", t.tag, (v) => { t.tag = v; sync(); })
              ]),
              makeTextarea("הרגע הכי טוב", t.highlight, (v) => { t.highlight = v; sync(); }),
              makePhotoPicker("תמונה מהטיול", t.photo, (v) => { t.photo = v; sync(); renderEditor(); })
            ],
            () => { d.trips.items.splice(idx, 1); sync(); renderEditor(); }
          )
        );
      });
      body.appendChild(
        makeAddBtn("+ הוספת טיול", () => {
          d.trips.items.push({ destination: "יעד חדש", when: "2026", code: "TRIP", tag: "טיול שווה", highlight: "הרגע הכי טוב...", photo: "" });
          sync();
          renderEditor();
        })
      );
    } else if (state.editorTab === "food") {
      body.appendChild(
        makeGroup("כותרת", [
          makeInput("כותרת", d.food.headline, (v) => { d.food.headline = v; sync(); }),
          makeInput("משפט מצחיק למטה", d.food.signatureStat, (v) => { d.food.signatureStat = v; sync(); })
        ])
      );
      d.food.items.forEach((f, idx) => {
        body.appendChild(
          makeGroup(
            `מקום #${idx + 1}`,
            [
              makeRow([
                makeInput("שם המקום / מנה", f.name, (v) => { f.name = v; sync(); }),
                makeInput("תגית ביקורים", f.visits, (v) => { f.visits = v; sync(); })
              ]),
              makeInput("ההזמנה הקבועה", f.dish, (v) => { f.dish = v; sync(); }),
              makeInput("פסק דין", f.verdict, (v) => { f.verdict = v; sync(); })
            ],
            () => { d.food.items.splice(idx, 1); sync(); renderEditor(); }
          )
        );
      });
      body.appendChild(
        makeAddBtn("+ הוספת מקום אוכל", () => {
          d.food.items.push({ name: "מסעדה אהובה", dish: "המנה הקבועה", visits: "5x", verdict: "שווה כל ביס." });
          sync();
          renderEditor();
        })
      );
    } else if (state.editorTab === "jokes") {
      body.appendChild(makeGroup("כותרת", [makeInput("כותרת", d.insideJokes.headline, (v) => { d.insideJokes.headline = v; sync(); })]));
      d.insideJokes.items.forEach((j, idx) => {
        body.appendChild(
          makeGroup(
            `בדיחה #${idx + 1}`,
            [
              makeInput("המשפט / הכינוי", j.phrase, (v) => { j.phrase = v; sync(); }),
              makeInput("תגית", j.rating, (v) => { j.rating = v; sync(); }),
              makeTextarea("הסיפור מאחורי זה", j.origin, (v) => { j.origin = v; sync(); })
            ],
            () => { d.insideJokes.items.splice(idx, 1); sync(); renderEditor(); }
          )
        );
      });
      body.appendChild(
        makeAddBtn("+ הוספת בדיחה פנימית", () => {
          d.insideJokes.items.push({ phrase: "״בדיחה פנימית חדשה״", rating: "קלאסיקה", origin: "איך זה התחיל..." });
          sync();
          renderEditor();
        })
      );
    } else if (state.editorTab === "music") {
      body.appendChild(
        makeGroup("כותרת והופעה", [
          makeInput("כותרת", d.soundtrack.headline, (v) => { d.soundtrack.headline = v; sync(); }),
          makeInput("הופעת השנה / רגע חי", d.soundtrack.concertHighlight, (v) => { d.soundtrack.concertHighlight = v; sync(); })
        ])
      );
      d.soundtrack.tracks.forEach((tr, idx) => {
        body.appendChild(
          makeGroup(
            `שיר #${idx + 1}`,
            [
              makeRow([
                makeInput("שם השיר", tr.title, (v) => { tr.title = v; sync(); }),
                makeInput("אמן", tr.artist, (v) => { tr.artist = v; sync(); })
              ]),
              makeInput("למה זה השיר שלנו", tr.memory, (v) => { tr.memory = v; sync(); }),
              makeInput("קישור לספוטיפיי", tr.spotifyUrl, (v) => { tr.spotifyUrl = v; sync(); })
            ],
            () => { d.soundtrack.tracks.splice(idx, 1); sync(); renderEditor(); }
          )
        );
      });
      body.appendChild(
        makeAddBtn("+ הוספת שיר", () => {
          d.soundtrack.tracks.push({ title: "שם השיר", artist: "אמן", memory: "השיר שלנו ל...", duration: "3:30", spotifyUrl: "https://open.spotify.com" });
          sync();
          renderEditor();
        })
      );
    } else if (state.editorTab === "awards") {
      d.awards.items.forEach((aw, idx) => {
        body.appendChild(
          makeGroup(
            `פרס #${idx + 1}`,
            [
              makeInput("קטגוריה", aw.category, (v) => { aw.category = v; sync(); }),
              makeInput("הזוכה", aw.winner, (v) => { aw.winner = v; sync(); }),
              makeTextarea("הסיפור", aw.note, (v) => { aw.note = v; sync(); })
            ],
            () => { d.awards.items.splice(idx, 1); sync(); renderEditor(); }
          )
        );
      });
      body.appendChild(
        makeAddBtn("+ הוספת פרס", () => {
          d.awards.items.push({ category: "הפרס הכי שווה", winner: "הרגע הזוכה", note: "למה זה זכה..." });
          sync();
          renderEditor();
        })
      );
    } else if (state.editorTab === "vibe") {
      body.appendChild(
        makeGroup("הטיפוס הזוגי", [
          makeInput("שם הטיפוס", d.archetype.title, (v) => { d.archetype.title = v; sync(); }),
          makeTextarea("תיאור", d.archetype.subtitle, (v) => { d.archetype.subtitle = v; sync(); }),
          makeInput("המוטו שלנו", d.archetype.motto, (v) => { d.archetype.motto = v; sync(); })
        ])
      );
      d.archetype.dna.forEach((row, idx) => {
        body.appendChild(
          makeGroup(`מרכיב #${idx + 1}`, [
            makeRow([
              makeInput("תכונה", row.label, (v) => { row.label = v; sync(); }),
              makeInput("אחוז (0-100)", String(row.pct), (v) => { row.pct = parseInt(v, 10) || 0; sync(); })
            ])
          ])
        );
      });
    } else if (state.editorTab === "future") {
      body.appendChild(
        makeGroup("כותרת", [
          makeInput("כותרת", d.bucketList2027.headline, (v) => { d.bucketList2027.headline = v; sync(); }),
          makeInput("תת-כותרת", d.bucketList2027.subtitle, (v) => { d.bucketList2027.subtitle = v; sync(); })
        ])
      );
      d.bucketList2027.items.forEach((item, idx) => {
        body.appendChild(
          makeGroup(
            `חלום ל-2027 #${idx + 1}`,
            [
              makeInput("כותרת", item.title, (v) => { item.title = v; sync(); }),
              makeInput("פירוט", item.detail, (v) => { item.detail = v; sync(); })
            ],
            () => { d.bucketList2027.items.splice(idx, 1); sync(); renderEditor(); }
          )
        );
      });
      body.appendChild(
        makeAddBtn("+ הוספת רעיון ל-2027", () => {
          d.bucketList2027.items.push({ title: "תכנית חדשה ל-2027", detail: "פרטים...", locked: false });
          sync();
          renderEditor();
        })
      );
    }
  }

  function sync() {
    saveData();
    renderAll();
  }

  function makeGroup(title, children, onDelete) {
    const g = document.createElement("div");
    g.className = "ed-group";
    const h = document.createElement("div");
    h.className = "ed-group-head";
    const span = document.createElement("span");
    span.textContent = title;
    h.appendChild(span);
    if (onDelete) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "ed-mini-btn danger";
      del.textContent = "הסר";
      del.addEventListener("click", onDelete);
      h.appendChild(del);
    }
    g.appendChild(h);
    children.forEach((c) => g.appendChild(c));
    return g;
  }

  function makeRow(children) {
    const r = document.createElement("div");
    r.className = "ed-row";
    children.forEach((c) => r.appendChild(c));
    return r;
  }

  function makeInput(labelText, val, onChange) {
    const wrap = document.createElement("div");
    wrap.className = "ed-field";
    const l = document.createElement("label");
    l.textContent = labelText;
    const inp = document.createElement("input");
    inp.className = "ed-input";
    inp.value = val == null ? "" : val;
    inp.addEventListener("input", () => onChange(inp.value));
    wrap.append(l, inp);
    return wrap;
  }

  function makeTextarea(labelText, val, onChange) {
    const wrap = document.createElement("div");
    wrap.className = "ed-field";
    const l = document.createElement("label");
    l.textContent = labelText;
    const ta = document.createElement("textarea");
    ta.className = "ed-textarea";
    ta.value = val == null ? "" : val;
    ta.addEventListener("input", () => onChange(ta.value));
    wrap.append(l, ta);
    return wrap;
  }

  function makePhotoPicker(labelText, currentVal, onChange) {
    const wrap = document.createElement("div");
    wrap.className = "ed-field";
    const l = document.createElement("label");
    l.textContent = labelText;
    const row = document.createElement("div");
    row.className = "ed-photo-row";

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "image/*";
    fileInput.style.display = "none";
    fileInput.addEventListener("change", () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      compressImageFile(file, 720, (dataUrl) => {
        onChange(dataUrl);
        showToast("התמונה נוספה!");
      });
    });

    const uploadBtn = document.createElement("button");
    uploadBtn.type = "button";
    uploadBtn.className = "ed-mini-btn";
    uploadBtn.textContent = currentVal ? "החלפת תמונה" : "העלאת תמונה";
    uploadBtn.addEventListener("click", () => fileInput.click());

    row.append(uploadBtn, fileInput);
    if (currentVal) {
      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "ed-mini-btn danger";
      clearBtn.textContent = "מחיקה";
      clearBtn.addEventListener("click", () => onChange(""));
      row.appendChild(clearBtn);
    }
    wrap.append(l, row);
    return wrap;
  }

  function makeAddBtn(label, onClick) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ed-add-btn";
    btn.textContent = label;
    btn.addEventListener("click", onClick);
    return btn;
  }

  function compressImageFile(file, maxDim, cb) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL("image/jpeg", 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /* ---------- Export data.js & Standalone Gift HTML ---------- */
  function exportDataJS() {
    const content = `window.WRAPPED_DATA = ${JSON.stringify(state.data, null, 2)};\n`;
    downloadTextFile("data.js", content, "application/javascript");
    showToast("קובץ data.js ירד בהצלחה!");
  }

  async function exportGiftHTML() {
    try {
      const giftData = JSON.parse(JSON.stringify(state.data));
      giftData.meta.giftMode = true;

      let cssText = "";
      let jsText = "";

      const inlineStyle = document.getElementById("inline-styles");
      const inlineApp = document.getElementById("inline-app");
      if (inlineStyle && inlineApp) {
        cssText = inlineStyle.textContent;
        jsText = inlineApp.textContent;
      } else {
        const [cssRes, jsRes] = await Promise.all([fetch("./styles.css"), fetch("./app.js")]);
        cssText = await cssRes.text();
        jsText = await jsRes.text();
      }

      const safeJson = JSON.stringify(giftData).replace(/<\/script>/gi, "<\\/script>");
      const html = `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(coupleTitle())} — סיכום ${esc(giftData.meta.year)}</title>
  <style id="inline-styles">${cssText}</style>
</head>
<body>
  <main class="app-shell">
    <header class="top-toolbar" id="top-toolbar">
      <div class="brand-chip"><span class="brand-dot"></span><span id="brand-label"></span></div>
      <div class="toolbar-actions">
        <button type="button" class="tool-btn" id="btn-audio"><span id="audio-icon">♪</span> <span id="audio-text">סאונד כבוי</span></button>
        <button type="button" class="tool-btn" id="btn-autoplay">▶ אוטומטי</button>
        <button type="button" class="tool-btn primary" id="btn-customize" style="display:none">✎ עריכה</button>
      </div>
    </header>
    <section class="stage-wrapper">
      <button type="button" class="nav-arrow" id="btn-prev">&#8594;</button>
      <div class="story-stage" id="story-stage">
        <div class="story-chrome">
          <div class="progress-bars" id="progress-bars"></div>
          <div class="chrome-meta">
            <span id="slide-counter"></span>
            <div class="chrome-controls">
              <button type="button" class="chrome-icon-btn" id="btn-toc">☰</button>
            </div>
          </div>
        </div>
        <nav class="toc-popover" id="toc-popover"></nav>
        <div class="slides-container" id="slides-container"></div>
        <canvas class="fx-canvas" id="fx-canvas"></canvas>
      </div>
      <button type="button" class="nav-arrow" id="btn-next">&#8592;</button>
    </section>
  </main>
  <div class="editor-backdrop" id="editor-backdrop"><aside class="editor-drawer"><div class="editor-header"><h2>עריכה</h2><button id="btn-close-editor">✕</button></div><div class="editor-tabs" id="editor-tabs"></div><div class="editor-body" id="editor-body"></div><div class="editor-footer"><button id="btn-export-data"></button><button id="btn-export-html"></button><button id="btn-reset-data"></button></div></aside></div>
  <div class="toast" id="toast"></div>
  <script>window.WRAPPED_DATA = ${safeJson};<\/script>
  <script id="inline-app">${jsText}<\/script>
</body>
</html>`;

      downloadTextFile(`our-${giftData.meta.year}-wrapped-gift.html`, html, "text/html");
      showToast("קובץ המתנה HTML מוכן לשליחה!");
    } catch (_) {
      showToast("הפעילו דרך שרת מקומי או דרך התצוגה המקדימה כדי לייצא HTML.");
    }
  }

  function downloadTextFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ---------- Global Event Listeners (RTL-aware) ---------- */
  function bindEvents() {
    document.getElementById("btn-prev").addEventListener("click", () => showSlide(state.currentSlide - 1));
    document.getElementById("btn-next").addEventListener("click", () => showSlide(state.currentSlide + 1));
    document.getElementById("btn-audio").addEventListener("click", toggleAudio);
    document.getElementById("btn-autoplay").addEventListener("click", () => toggleAutoplay());
    document.getElementById("btn-customize").addEventListener("click", openEditor);
    document.getElementById("btn-close-editor").addEventListener("click", closeEditor);
    document.getElementById("btn-export-data").addEventListener("click", exportDataJS);
    document.getElementById("btn-export-html").addEventListener("click", exportGiftHTML);
    document.getElementById("btn-reset-data").addEventListener("click", () => {
      state.data = JSON.parse(JSON.stringify(DEFAULT_DATA));
      localStorage.removeItem(STORAGE_KEY);
      renderAll();
      renderEditor();
      showToast("הנתונים אופסו לדוגמה!");
    });

    document.getElementById("btn-toc").addEventListener("click", (e) => {
      e.stopPropagation();
      toggleTOC();
    });

    document.getElementById("editor-backdrop").addEventListener("click", (e) => {
      if (e.target.id === "editor-backdrop") closeEditor();
    });

    // RTL Story tap & swipe navigation:
    // Tap right 30% -> previous slide; Tap left 70% -> next slide
    // Swipe right (dx > 48) -> next slide; Swipe left (dx < -48) -> previous slide
    const stage = document.getElementById("story-stage");
    let touchStartX = 0;
    let touchStartY = 0;

    stage.addEventListener("click", (e) => {
      if (state.tocOpen) {
        toggleTOC(false);
        return;
      }
      if (e.target.closest("button, a, input, textarea, [data-interactive='true'], .story-chrome, .toc-popover")) {
        return;
      }
      const rect = stage.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      if (relX > 0.7) showSlide(state.currentSlide - 1);
      else showSlide(state.currentSlide + 1);
    });

    stage.addEventListener("touchstart", (e) => {
      if (!e.touches.length) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    stage.addEventListener("touchend", (e) => {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        if (dx > 0) showSlide(state.currentSlide + 1);
        else showSlide(state.currentSlide - 1);
      }
    }, { passive: true });

    // RTL keyboard arrows: ArrowLeft = Next, ArrowRight = Previous
    const lb = document.getElementById("lightbox");
    const lbClose = document.getElementById("lightbox-close");
    const surpriseBd = document.getElementById("surprise-backdrop");
    if (lb) {
      lb.addEventListener("click", (e) => {
        if (e.target === lb || e.target === lbClose) closeLightbox();
      });
    }
    if (lbClose) lbClose.addEventListener("click", closeLightbox);
    if (surpriseBd) {
      surpriseBd.addEventListener("click", (e) => {
        if (e.target === surpriseBd) closeSurpriseModal();
      });
    }

    window.addEventListener("keydown", (e) => {
      if (surpriseBd && surpriseBd.classList.contains("open")) {
        if (e.key === "Escape") closeSurpriseModal();
        return;
      }
      if (lb && lb.classList.contains("open")) {
        if (e.key === "Escape") closeLightbox();
        return;
      }
      if (state.editorOpen) {
        if (e.key === "Escape") closeEditor();
        return;
      }
      if (e.key === "ArrowLeft" || e.key === " ") {
        if (document.activeElement && document.activeElement.tagName === "BUTTON") return;
        e.preventDefault();
        showSlide(state.currentSlide + 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        showSlide(state.currentSlide - 1);
      } else if (e.key === "Escape" && state.tocOpen) {
        toggleTOC(false);
      }
    });
  }

  /* ---------- Init ---------- */
  bindEvents();
  renderAll();
})();
