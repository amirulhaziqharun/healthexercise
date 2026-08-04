/* ============================================================
   Grounding & Relaxation Therapy — script.js
   ============================================================ */

(function () {
  'use strict';

  /* ---------------- Data ---------------- */

  const groundingLevels = [
    {
      instruction: 'Find and observe patterns around you. Start easy — tap every leaf you can see.',
      label: 'leaves',
      findEmoji: '🍃',
      distractors: ['🌼', '🌸', '🌷', '🌻', '☁️', '⭐'],
      count: 4
    },
    {
      instruction: 'Notice details you did not see before. Gently find every moon hidden in the night sky.',
      label: 'moons',
      findEmoji: '🌙',
      distractors: ['⭐', '✨', '☁️', '🌟', '💫', '🌈'],
      count: 4
    },
    {
      instruction: 'Look for repeated shapes and patterns. Can you quietly find every star?',
      label: 'stars',
      findEmoji: '⭐',
      distractors: ['✨', '🌟', '💫', '☄️', '🌙', '🔭', '🔆'],
      count: 5
    },
    {
      instruction: 'Look for smaller patterns and subtle visual details. Find every pink blossom.',
      label: 'pink blossoms',
      findEmoji: '🌸',
      distractors: ['🌼', '🌹', '🌷', '🌻', '🌺', '🌞', '🍀', '🍂', '✨'],
      count: 3
    },
    {
      instruction: 'Observe even finer patterns. Quietly find every butterfly and let your attention rest.',
      label: 'butterflies',
      findEmoji: '🦋',
      distractors: ['🐝', '🐞', '🐛', '🦗', '🐌', '🦜', '🐢', '🐠', '🐦'],
      count: 3
    }
  ];

  const pmrExercises = [
    { title: 'Clench both hands tightly.', release: 'Release and relax your hands.' },
    { title: 'Raise both shoulders towards your ears.', release: 'Release and relax your shoulders.' },
    { title: 'Lift your right leg using your hands.', release: 'Release and relax your right leg.' },
    { title: 'Lift your left leg using your hands.', release: 'Release and relax your left leg.' }
  ];

  const emotions = [
    { emoji: '😊', label: 'Happy' },
    { emoji: '😌', label: 'Calm' },
    { emoji: '🙂', label: 'Relaxed' },
    { emoji: '😐', label: 'Neutral' },
    { emoji: '😔', label: 'Sad' },
    { emoji: '😢', label: 'Emotional' },
    { emoji: '😟', label: 'Anxious' },
    { emoji: '😣', label: 'Stressed' },
    { emoji: '😡', label: 'Angry' },
    { emoji: '😴', label: 'Tired' }
  ];

  const BREATH_PHASES = ['Inhale', 'Hold', 'Exhale'];
  const BREATH_PHASE_SECONDS = 4;
  const BREATH_CYCLES = 5;
  const PMR_HOLD_SECONDS = 5;

  /* ---------------- State ---------------- */

  let currentTimer = null;
  let currentBreathTimer = null;
  let currentOnComplete = null;
  let cancelFlag = false;
  let selectedEmotion = null;
  let currentModule = 'grounding';
  let currentGrounding = null;
  let locked = false;
  let foundCount = 0;

  /* ---------------- Helpers ---------------- */

  function $(id) {
    return document.getElementById(id);
  }

  function showScreen(id) {
    const screens = document.querySelectorAll('.screen');
    screens.forEach(function (s) {
      s.classList.remove('active');
      s.hidden = true;
    });
    const target = $(id);
    target.hidden = false;
    // Force reflow so the animation plays on every transition.
    void target.offsetWidth;
    target.classList.add('active');
  }

  function stopAllTimers() {
    cancelFlag = true;
    currentOnComplete = null;
    if (currentTimer) {
      clearInterval(currentTimer);
      currentTimer = null;
    }
    if (currentBreathTimer) {
      clearTimeout(currentBreathTimer);
      currentBreathTimer = null;
    }
  }

  function sleep(ms) {
    return new Promise(function (resolve) {
      currentBreathTimer = setTimeout(resolve, ms);
    });
  }

  function formatSeconds(total) {
    const m = String(Math.floor(total / 60)).padStart(2, '0');
    const s = String(total % 60).padStart(2, '0');
    return m + ':' + s;
  }

  /* ---------------- Sidebar ---------------- */

  function openSidebar() {
    $('sidebar').classList.add('open');
    $('sidebar-backdrop').classList.add('show');
  }

  function closeSidebar() {
    $('sidebar').classList.remove('open');
    $('sidebar-backdrop').classList.remove('show');
  }

  function toggleSidebar() {
    if ($('sidebar').classList.contains('open')) {
      closeSidebar();
    } else {
      openSidebar();
    }
  }

  /* ---------------- Countdown timer (timestamp based) ---------------- */

  function startCountdown(duration, onTick, onComplete) {
    cancelFlag = false;
    currentOnComplete = onComplete;
    if (currentTimer) {
      clearInterval(currentTimer);
      currentTimer = null;
    }

    const endTime = Date.now() + duration * 1000;

    function tick() {
      const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
      onTick(remaining, duration);
      if (remaining <= 0) {
        clearInterval(currentTimer);
        currentTimer = null;
        const cb = currentOnComplete;
        currentOnComplete = null;
        if (cb) cb();
      }
    }

    currentTimer = setInterval(tick, 250);
    tick();
  }

  function skipTimer() {
    if (currentTimer) {
      clearInterval(currentTimer);
      currentTimer = null;
    }
    const cb = currentOnComplete;
    currentOnComplete = null;
    if (cb) cb();
  }

  /* ---------------- Navigation ---------------- */

  function goHome() {
    stopAllTimers();
    closeSidebar();
    showScreen('screen-home');
  }

  function startSession() {
    goHome();
  }

  /* ---------------- Pattern Grounding ---------------- */

  function startGrounding(level) {
    stopAllTimers();
    cancelFlag = false;
    closeSidebar();
    currentModule = 'grounding';
    renderGroundingLevel(level);
  }

  function renderGroundingLevel(level) {
    currentGrounding = groundingLevels[level - 1];
    locked = false;
    foundCount = 0;

    $('grounding-progress-meta').textContent = 'Level ' + level + ' of ' + groundingLevels.length;
    $('grounding-title').textContent = 'Level ' + level;
    $('grounding-instruction').textContent = currentGrounding.instruction;
    $('grounding-progress-fill').style.width = ((level - 1) / groundingLevels.length) * 100 + '%';
    $('grounding-prompt').textContent = 'Tap all the ' + currentGrounding.findEmoji + ' ' + currentGrounding.label;
    $('grounding-found').textContent = 'Found 0 of ' + currentGrounding.count;
    $('grounding-message').textContent = '';
    $('grounding-message').classList.remove('show');

    const grid = $('grounding-grid');
    grid.innerHTML = '';

    const items = [];
    for (let i = 0; i < currentGrounding.count; i++) {
      items.push({ emoji: currentGrounding.findEmoji, target: true });
    }
    currentGrounding.distractors.forEach(function (d) {
      items.push({ emoji: d, target: false });
    });
    shuffle(items);

    items.forEach(function (item, i) {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'grounding-cell';
      cell.textContent = item.emoji;
      cell.style.animationDelay = (i * 45) + 'ms';
      cell.setAttribute('aria-label', item.emoji);
      cell.addEventListener('click', function () {
        onPatternTap(cell, item);
      });
      grid.appendChild(cell);
    });

    showScreen('screen-grounding');
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
  }

  function onPatternTap(cell, item) {
    if (locked || cell.classList.contains('found')) return;

    if (item.target) {
      cell.classList.add('found');
      foundCount++;
      $('grounding-found').textContent = 'Found ' + foundCount + ' of ' + currentGrounding.count;
      if (foundCount === currentGrounding.count) {
        locked = true;
        $('grounding-message').textContent = 'Beautiful. Take a slow breath.';
        $('grounding-message').classList.add('show');
        sleep(1400).then(function () {
          if (!cancelFlag) nextGroundingLevel();
        });
      }
    } else {
      cell.classList.add('miss');
      $('grounding-message').textContent = 'Not quite — breathe, then look again.';
      $('grounding-message').classList.add('show');
      setTimeout(function () {
        cell.classList.remove('miss');
      }, 600);
    }
  }

  function skipGrounding() {
    stopAllTimers();
    nextGroundingLevel();
  }

  function nextGroundingLevel() {
    const meta = $('grounding-progress-meta').textContent;
    const current = parseInt(meta.match(/\d+/)[0], 10);
    if (current < groundingLevels.length) {
      startGrounding(current + 1);
    } else {
      showEmotionSelection();
    }
  }

  /* ---------------- Box Breathing ---------------- */

  function startBoxBreathing() {
    stopAllTimers();
    cancelFlag = false;
    closeSidebar();
    currentModule = 'breathing';

    $('breathing-progress-meta').textContent = 'Cycle 1 of ' + BREATH_CYCLES;
    $('breathing-progress-fill').style.width = '0%';
    $('breath-square').style.transform = 'scale(1)';
    showScreen('screen-breathing');
    runBreathingCycle(1, 0);
  }

  function runBreathingCycle(cycle, phaseIndex) {
    if (cancelFlag) return;

    const square = $('breath-square');
    const stage = $('breath-stage');
    const timerEl = $('breath-timer');
    const phase = BREATH_PHASES[phaseIndex];

    stage.classList.add('swap');
    square.style.transition = phase === 'Hold' ? 'none' : 'transform 4s ease-in-out';

    const applyPhase = function () {
      if (cancelFlag) return;
      stage.textContent = phase;
      stage.classList.remove('swap');
      $('breathing-progress-meta').textContent = 'Cycle ' + cycle + ' of ' + BREATH_CYCLES;
      $('breathing-progress-fill').style.width = (((cycle - 1) / BREATH_CYCLES) * 100) + '%';

      if (phase === 'Inhale') {
        square.style.transform = 'scale(1.55)';
      } else if (phase === 'Exhale') {
        square.style.transform = 'scale(1)';
      }
      // Hold: keep current scale, no motion.

      startCountdown(BREATH_PHASE_SECONDS, function (remaining) {
        timerEl.textContent = remaining;
      }, function () {
        if (phaseIndex < BREATH_PHASES.length - 1) {
          runBreathingCycle(cycle, phaseIndex + 1);
        } else if (cycle < BREATH_CYCLES) {
          runBreathingCycle(cycle + 1, 0);
        } else {
          showEmotionSelection();
        }
      });
    };

    sleep(300).then(applyPhase);
  }

  /* ---------------- Progressive Muscle Relaxation ---------------- */

  function startPMR() {
    stopAllTimers();
    closeSidebar();
    currentModule = 'pmr';
    startPMRExercise(1, 'hold');
  }

  function startPMRExercise(index, stage) {
    const exercise = pmrExercises[index - 1];
    const isHold = stage === 'hold';

    $('pmr-progress-meta').textContent = 'Exercise ' + index + ' of ' + pmrExercises.length;
    $('pmr-progress-fill').style.width = ((index - 1) / pmrExercises.length) * 100 + '%';
    $('pmr-title').textContent = isHold ? exercise.title : exercise.release;
    $('pmr-subtitle').textContent = isHold ? 'Hold for 5 seconds.' : 'Relax for a moment.';
    $('pmr-phase').textContent = isHold ? 'Hold' : 'Release';
    $('pmr-countdown').textContent = String(PMR_HOLD_SECONDS);

    showScreen('screen-pmr');

    startCountdown(PMR_HOLD_SECONDS, function (remaining, total) {
      $('pmr-countdown').textContent = remaining;
      const base = ((index - 1) / pmrExercises.length) * 100;
      const frac = (total - remaining) / total;
      $('pmr-progress-fill').style.width = base + frac * (100 / pmrExercises.length) + '%';
    }, function () {
      if (isHold) {
        startPMRExercise(index, 'release');
      } else if (index < pmrExercises.length) {
        startPMRExercise(index + 1, 'hold');
      } else {
        showEmotionSelection();
      }
    });
  }

  /* ---------------- Emotion Check-in ---------------- */

  function showEmotionSelection() {
    stopAllTimers();
    selectedEmotion = null;
    $('emotion-progress-meta').textContent = 'Emotion Check-in';
    const grid = $('emotion-grid');
    grid.innerHTML = '';

    emotions.forEach(function (emotion) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'emotion-card';
      card.innerHTML = '<span class="emoji">' + emotion.emoji + '</span><span class="label">' + emotion.label + '</span>';
      card.setAttribute('aria-label', emotion.label);
      card.addEventListener('click', function () {
        selectEmotion(card);
      });
      grid.appendChild(card);
    });

    showScreen('screen-emotion');
  }

  function selectEmotion(card) {
    if (selectedEmotion) return;
    selectedEmotion = true;

    const cards = document.querySelectorAll('.emotion-card');
    cards.forEach(function (c) {
      c.classList.remove('selected');
    });
    card.classList.add('selected');

    sleep(900).then(showCompletion);
  }

  /* ---------------- Completion ---------------- */

  function showCompletion() {
    stopAllTimers();
    const messages = {
      grounding: "You have completed today's pattern grounding exercise.",
      breathing: "You have completed today's box breathing exercise.",
      pmr: "You have completed today's progressive muscle relaxation exercise."
    };
    $('completion-text').textContent = messages[currentModule] || messages.grounding;
    showScreen('screen-completion');
  }

  function finishSession() {
    goHome();
  }

  /* ---------------- Background music ---------------- */

  function initMusic() {
    const audio = $('bg-music');
    audio.volume = 0.5;
    audio.muted = false;

    const tryPlay = function () {
      const p = audio.play();
      if (p && p.catch) p.catch(function () { /* autoplay blocked */ });
    };

    tryPlay();

    // Browsers block audible autoplay until the user interacts.
    document.addEventListener('pointerdown', function () {
      tryPlay();
    }, { once: true });
    document.addEventListener('keydown', function () {
      tryPlay();
    }, { once: true });

    updateMusicUI();
  }

  function updateMusicUI() {
    const audio = $('bg-music');
    const muted = audio.muted;
    $('music-icon-on').hidden = muted;
    $('music-icon-off').hidden = !muted;
    $('panel-icon-on').hidden = muted;
    $('panel-icon-off').hidden = !muted;
    $('music-mute-label').textContent = muted ? 'Unmute' : 'Mute';
    if (!muted) $('volume-slider').value = audio.volume;
  }

  function setVolume(value) {
    const audio = $('bg-music');
    const v = Math.max(0, Math.min(1, parseFloat(value)));
    audio.muted = false;
    audio.volume = v;
    if (v <= 0) audio.muted = true;
    updateMusicUI();
  }

  function toggleMute() {
    const audio = $('bg-music');
    audio.muted = !audio.muted;
    updateMusicUI();
  }

  function toggleMusicPanel() {
    $('music-panel').classList.toggle('open');
  }

  initMusic();

  /* ---------------- Expose (spec functions) ---------------- */

  window.startSession = startSession;
  window.startGrounding = startGrounding;
  window.startCountdown = startCountdown;
  window.skipTimer = skipTimer;
  window.skipGrounding = skipGrounding;
  window.nextGroundingLevel = nextGroundingLevel;
  window.startBoxBreathing = startBoxBreathing;
  window.runBreathingCycle = runBreathingCycle;
  window.startPMR = startPMR;
  window.nextExercise = startPMRExercise;
  window.showEmotionSelection = showEmotionSelection;
  window.showCompletion = showCompletion;
  window.finishSession = finishSession;
  window.goHome = goHome;
  window.toggleSidebar = toggleSidebar;
  window.openSidebar = openSidebar;
  window.closeSidebar = closeSidebar;
  window.toggleMusicPanel = toggleMusicPanel;
  window.toggleMute = toggleMute;
  window.setVolume = setVolume;
})();
