(() => {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  /* =========================================================================
     1. MOTOR DE SONIDO ANALÓGICO (SONAR DE PROXIMIDAD + EFECTOS)
     ========================================================================= */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.lastSonarTime = 0;
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    tone(freq, type, duration, gainVal) {
      if (!this.enabled) return;
      this.unlock();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    click() { this.tone(680, 'triangle', 0.04, 0.07); }

    lockSuccess() {
      this.tone(523.25, 'sine', 0.1, 0.12);
      setTimeout(() => this.tone(783.99, 'sine', 0.18, 0.14), 80);
    }

    purge() {
      if (!this.enabled) return;
      this.unlock();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.25);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    alarm() {
      this.tone(180, 'sawtooth', 0.16, 0.14);
      setTimeout(() => this.tone(135, 'sawtooth', 0.2, 0.14), 130);
    }

    // Pulso acústico que acelera cuanto más cerca estás de la frecuencia correcta
    updateSonar(now, closeness, inTune) {
      if (!this.enabled || closeness < 0.35) return;
      const interval = inTune ? 190 : Math.max(240, 950 - closeness * 650);
      if (now - this.lastSonarTime >= interval) {
        this.lastSonarTime = now;
        const pitch = inTune ? 880 : 380 + closeness * 320;
        this.tone(pitch, 'sine', 0.055, inTune ? 0.08 : 0.045);
      }
    }
  }

  const sfx = new SoundEngine();

  /* =========================================================================
     2. CAMPAÑA NARRATIVA (5 ACTOS COMPLETOS CON DECISIONES Y CINTAS)
     ========================================================================= */
  const CAMPAIGN = [
    {
      act: "ACTO I // ECO EN LA ESCARCHA",
      source: "CANAL 01 — PORTADORA FANTASMA",
      text: "03:14 AM. El receptor magnético de la sala norte acaba de despertar solo. Entre la estática surge una voz que repite tu número de placa, pero la marca temporal del paquete indica dentro de exactamente 72 horas.",
      targetFreq: 890,
      drift: 0.12,
      entityPeriod: 13000,
      tapeId: "TAPE_01",
      tapeTitle: "CINTA #01 — Dra. Elena Vance (Día +3)",
      tapeBody: "«Si escuchas esto en el turno de noche del jueves, no abras la escotilla del condensador. La grieta no emite radiación: está copiando las ondas cerebrales de quien opera la consola».",
      choices: [
        {
          label: "Grabar la voz completa en la cinta maestra (Riesgo térmico)",
          stability: -6,
          karma: 1,
          outcome: "Has volcado el audio íntegro a memoria. Los tubos de vacío chisporrotean, pero ahora tienes pruebas."
        },
        {
          label: "Atenuar la ganancia para proteger los relés del núcleo",
          stability: +8,
          karma: 0,
          outcome: "Circuito estabilizado. La grabación queda limpia y la temperatura del reactor desciende."
        }
      ]
    },
    {
      act: "ACTO II // LO QUE CAMINA EN EL PASILLO",
      source: "SENSOR SÍSMICO — PUERTA BLINDADA B",
      text: "Al otro lado del acero blindado algo arrastra pasos lentos. No tiene masa física en el radar, pero responde al sonido: cada pico acústico en esta sala hace vibrar los cerrojos.",
      targetFreq: 1110,
      drift: 0.28,
      entityPeriod: 9500,
      tapeId: "TAPE_02",
      tapeTitle: "CINTA #02 — Protocolo de Silencio Absoluto",
      tapeBody: "«Las entidades de fase son ciegas a la luz, pero perciben cualquier perturbación sonora o vibración en el metal. Cuando el indicador rojo parpadee, corta toda emisión hasta que pasen de largo».",
      choices: [
        {
          label: "Transmitir un mapa de salida hacia tu yo del futuro",
          stability: -8,
          karma: 1,
          outcome: "Paquete enviado a través de la brecha. Alguien al otro lado acaba de recibir las claves de evacuación."
        },
        {
          label: "Sellar el puerto de salida para evitar bucles temporales",
          stability: +7,
          karma: -1,
          outcome: "Puerto bloqueado. La presión en los mamparos cede, aunque perdiste contacto directo con la otra línea."
        }
      ]
    },
    {
      act: "ACTO III // TORMENTA DE FASE",
      source: "NÚCLEO MAGNÉTICO — INESTABILIDAD",
      text: "Dos calendarios distintos se superponen en los monitores. La portadora anómala empieza a desplazarse por el dial mientras la saturación ambiental amenaza con quemar el osciloscopio.",
      targetFreq: 935,
      drift: 0.48,
      entityPeriod: 8500,
      tapeId: "TAPE_03",
      tapeTitle: "CINTA #03 — Nota bajo el Dial Principal",
      tapeBody: "«Encontré esto escrito con lápiz detrás del panel frontal: 'Si la saturación sube demasiado, dispara el pulso inverso antes de que llegue al 90% o perderás el enlace'».",
      choices: [
        {
          label: "Desviar energía de calefacción al amplificador de señal",
          stability: -10,
          karma: 1,
          outcome: "La temperatura de la cabina cae bajo cero, pero la señal del futuro entra con nitidez cristalina."
        },
        {
          label: "Mantener el reparto estándar de energía",
          stability: +5,
          karma: 0,
          outcome: "El transceptor aguanta la tormenta sin sufrir sobrecargas."
        }
      ]
    },
    {
      act: "ACTO IV // LA VOZ AL OTRO LADO",
      source: "ENLACE DIRECTO — OPERADOR (+72 HORAS)",
      text: "La estática desaparece de golpe. Quien habla al otro lado eres tú mismo: «Solo nos quedan tres minutos antes de que el condensador colapse. Dime qué hacemos con el ancla magnética».",
      targetFreq: 1150,
      drift: 0.65,
      entityPeriod: 7800,
      tapeId: "TAPE_04",
      tapeTitle: "CINTA #04 — Última Transmisión del Sector 07",
      tapeBody: "«No estamos atrapados aquí por accidente. Este transceptor es el único puente que impide que ambas líneas temporales choquen entre sí».",
      choices: [
        {
          label: "Invertir la polaridad para rescatar a la dotación atrapada",
          stability: -12,
          karma: 2,
          outcome: "Polaridad invertida. Las bobinas rugen al límite mientras abres un corredor seguro."
        },
        {
          label: "Colapsar la brecha de forma controlada y definitiva",
          stability: +10,
          karma: -1,
          outcome: "Secuencia de cierre armada. Vas a sellar la falla para siempre."
        }
      ]
    },
    {
      act: "ACTO V // HORIZONTE CERO",
      source: "SINGULARIDAD — ÚLTIMA FRECUENCIA",
      text: "05:57 AM. La brecha está a punto de cerrarse. Completa la última sincronización armónica mientras resistes el último barrido acústico.",
      targetFreq: 1020,
      drift: 0.8,
      entityPeriod: 7000,
      tapeId: "TAPE_05",
      tapeTitle: "CINTA #05 — Epílogo: Amanecer en Oort",
      tapeBody: "«06:00 AM. El zumbido del subsuelo se ha detenido. En la bandeja de entrada solo queda un registro limpio y la certeza de que la noche ha terminado».",
      choices: []
    }
  ];

  /* =========================================================================
     3. ESTADO DEL JUEGO
     ========================================================================= */
  const state = {
    active: false,
    mode: 'story',
    actIndex: 0,
    wave: 1,
    karma: 0,
    stability: 100,
    sync: 0,
    noise: 0,
    userFreq: 1000,
    targetFreq: 890,
    driftDir: 1,
    driftSpeed: 0.12,
    phase: 'tuning', // 'tuning' | 'choice' | 'ended'
    entityActive: false,
    entityTimer: 0,
    entityPeriod: 12000,
    entityDuration: 0,
    holdingMute: false,
    gyroOn: false,
    micOn: false,
    micLevel: 0,
    tapes: JSON.parse(localStorage.getItem('chrono07_tapes') || '[]'),
    bestWave: parseInt(localStorage.getItem('chrono07_best') || '0', 10)
  };

  /* =========================================================================
     4. REFERENCIAS DOM
     ========================================================================= */
  const dom = {
    canvas: document.getElementById('scopeCanvas'),
    led: document.getElementById('statusLed'),
    hudAct: document.getElementById('hudAct'),
    hudDirection: document.getElementById('hudDirection'),
    hudFreq: document.getElementById('hudFreq'),
    valStability: document.getElementById('valStability'),
    barStability: document.getElementById('barStability'),
    valSync: document.getElementById('valSync'),
    barSync: document.getElementById('barSync'),
    valNoise: document.getElementById('valNoise'),
    barNoise: document.getElementById('barNoise'),
    stealthBanner: document.getElementById('stealthBanner'),
    logSource: document.getElementById('logSource'),
    logMode: document.getElementById('logMode'),
    logText: document.getElementById('logText'),
    choiceGroup: document.getElementById('choiceGroup'),
    signalQuality: document.getElementById('signalQuality'),
    freqSlider: document.getElementById('freqSlider'),
    btnLock: document.getElementById('btnLock'),
    btnSuppress: document.getElementById('btnSuppress'),
    btnPulse: document.getElementById('btnPulse'),
    btnGyro: document.getElementById('btnGyro'),
    btnMic: document.getElementById('btnMic'),
    btnAudio: document.getElementById('btnAudio'),
    btnTapes: document.getElementById('btnTapes'),
    startModal: document.getElementById('startModal'),
    tapesModal: document.getElementById('tapesModal'),
    tapesList: document.getElementById('tapesList'),
    bestEndless: document.getElementById('bestEndless')
  };

  const ctx = dom.canvas.getContext('2d');
  dom.bestEndless.textContent = state.bestWave;

  function fitCanvas() {
    const rect = dom.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    dom.canvas.width = rect.width * dpr;
    dom.canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  /* =========================================================================
     5. SENSORES DEL TELÉFONO (GIROSCOPIO Y MICRÓFONO)
     ========================================================================= */
  async function toggleGyro() {
    sfx.click();
    if (state.gyroOn) {
      state.gyroOn = false;
      dom.btnGyro.textContent = 'GIRO: OFF';
      dom.btnGyro.classList.remove('active');
      return;
    }
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') return;
      }
      window.addEventListener('deviceorientation', onDeviceTilt);
      state.gyroOn = true;
      dom.btnGyro.textContent = 'GIRO: ON';
      dom.btnGyro.classList.add('active');
    } catch (_) {
      dom.logText.textContent = "Este navegador no permite acceso al giroscopio. Usa el deslizador táctil.";
    }
  }

  function onDeviceTilt(e) {
    if (!state.gyroOn || !state.active || state.phase !== 'tuning' || e.gamma === null) return;
    const tilt = Math.max(-35, Math.min(35, e.gamma));
    const freq = Math.round(1000 + (tilt / 35) * 200);
    state.userFreq = freq;
    dom.freqSlider.value = freq;
  }

  let micStream = null;
  let analyser = null;
  let micBins = null;

  async function toggleMic() {
    sfx.click();
    if (state.micOn) {
      state.micOn = false;
      if (micStream) micStream.getTracks().forEach(t => t.stop());
      dom.btnMic.textContent = 'MIC: OFF';
      dom.btnMic.classList.remove('active');
      return;
    }
    try {
      sfx.unlock();
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const src = sfx.ctx.createMediaStreamSource(micStream);
      analyser = sfx.ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      micBins = new Uint8Array(analyser.frequencyBinCount);
      state.micOn = true;
      dom.btnMic.textContent = 'MIC: ON';
      dom.btnMic.classList.add('active');
    } catch (_) {
      dom.logText.textContent = "Permiso de micrófono denegado. Usa el botón táctil SILENCIAR.";
    }
  }

  function sampleMic() {
    if (!state.micOn || !analyser) {
      state.micLevel = 0;
      return;
    }
    analyser.getByteFrequencyData(micBins);
    let total = 0;
    for (let i = 0; i < micBins.length; i++) total += micBins[i];
    state.micLevel = total / micBins.length;
  }

  /* =========================================================================
     6. FLUJO DE JUEGO E HISTORIA
     ========================================================================= */
  function beginSession(mode) {
    sfx.unlock();
    sfx.lockSuccess();
    state.mode = mode;
    state.active = true;
    state.actIndex = 0;
    state.wave = 1;
    state.karma = 0;
    state.stability = 100;
    state.sync = 0;
    state.noise = 0;
    state.entityActive = false;
    state.entityTimer = 0;

    dom.startModal.classList.add('hidden');
    dom.logMode.textContent = mode === 'story' ? 'CAMPAÑA' : 'GUARDIA INFINITA';

    if (mode === 'story') {
      setupAct(0);
    } else {
      setupWave(1);
    }
  }

  function setupAct(index) {
    const act = CAMPAIGN[index];
    state.phase = 'tuning';
    state.sync = 0;
    state.targetFreq = act.targetFreq;
    state.driftSpeed = act.drift;
    state.entityPeriod = act.entityPeriod;
    state.entityTimer = 0;
    state.entityActive = false;

    dom.hudAct.textContent = act.act;
    dom.logSource.textContent = act.source;
    dom.logText.textContent = act.text;
    dom.choiceGroup.innerHTML = '';
    dom.stealthBanner.style.display = 'none';
    dom.led.classList.remove('danger');
  }

  function setupWave(waveNum) {
    state.phase = 'tuning';
    state.sync = 0;
    state.targetFreq = Math.floor(825 + Math.random() * 350);
    state.driftSpeed = Math.min(1.1, 0.18 + waveNum * 0.08);
    state.entityPeriod = Math.max(5500, 12000 - waveNum * 500);
    state.entityTimer = 0;
    state.entityActive = false;

    dom.hudAct.textContent = `GUARDIA INFINITA // OLEADA ${waveNum}`;
    dom.logSource.textContent = `ANOMALÍA #${200 + waveNum}`;
    dom.logText.textContent = "Nueva portadora detectada en el espectro. Sigue la guía direccional del visor para fijarla.";
    dom.choiceGroup.innerHTML = '';
    dom.stealthBanner.style.display = 'none';
    dom.led.classList.remove('danger');
  }

  function saveTape(id) {
    if (!state.tapes.includes(id)) {
      state.tapes.push(id);
      localStorage.setItem('chrono07_tapes', JSON.stringify(state.tapes));
    }
  }

  function onSignalDecoded() {
    sfx.lockSuccess();
    if (navigator.vibrate) navigator.vibrate([45, 30, 75]);
    state.entityActive = false;
    dom.stealthBanner.style.display = 'none';
    dom.led.classList.remove('danger');

    if (state.mode === 'endless') {
      if (state.wave > state.bestWave) {
        state.bestWave = state.wave;
        localStorage.setItem('chrono07_best', String(state.bestWave));
        dom.bestEndless.textContent = state.bestWave;
      }
      state.stability = Math.min(100, state.stability + 15);
      state.wave++;
      setupWave(state.wave);
      return;
    }

    const act = CAMPAIGN[state.actIndex];
    saveTape(act.tapeId);

    if (act.choices.length === 0) {
      state.phase = 'ended';
      dom.hudAct.textContent = "TRANSMISIÓN FINALIZADA";
      dom.logSource.textContent = "REGISTRO COMPLETADO";

      let endingText = "";
      if (state.stability >= 70 && state.karma >= 2) {
        endingText = "FINAL I — PUENTE ESTABLE: Has rescatado a la dotación del futuro sin comprometer el reactor. El continuo vuelve a fluir sin fracturas.";
      } else if (state.karma < 0) {
        endingText = "FINAL II — SELLADO ABSOLUTO: Cerraste la falla a tiempo. El Sector 07 está a salvo, aunque el canal con el mañana quedó mudo para siempre.";
      } else {
        endingText = "FINAL III — GUARDIA COMPLETADA: Sobreviviste hasta el relevo de las 06:00 AM. Todas las grabaciones quedan custodiadas en tu archivo local.";
      }

      dom.logText.textContent = endingText;
      dom.choiceGroup.innerHTML = `<button class="decision-btn" id="btnRestartWin">> REINICIAR TERMINAL</button>`;
      document.getElementById('btnRestartWin').onclick = () => location.reload();
      return;
    }

    state.phase = 'choice';
    dom.logSource.textContent = `CINTA ARCHIVADA: ${act.tapeTitle}`;
    dom.logText.textContent = "Portadora descodificada con éxito. Elige cómo proceder:";
    dom.choiceGroup.innerHTML = '';

    act.choices.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'decision-btn';
      btn.textContent = `> ${c.label}`;
      btn.onclick = () => {
        sfx.click();
        state.stability = Math.max(10, Math.min(100, state.stability + c.stability));
        state.karma += c.karma;
        state.actIndex++;
        setupAct(state.actIndex);
        dom.logText.textContent = `${c.outcome} — ${CAMPAIGN[state.actIndex].text}`;
      };
      dom.choiceGroup.appendChild(btn);
    });
  }

  function onCoreCollapse(msg) {
    state.phase = 'ended';
    state.entityActive = false;
    sfx.alarm();
    if (navigator.vibrate) navigator.vibrate([180, 90, 260]);
    dom.stealthBanner.style.display = 'none';
    dom.hudAct.textContent = "FALLO DE CONTENCIÓN";
    dom.logSource.textContent = "NÚCLEO COLAPSADO";
    dom.logText.textContent = msg;
    dom.choiceGroup.innerHTML = `<button class="decision-btn" id="btnRestartFail">> REINICIAR SISTEMA</button>`;
    document.getElementById('btnRestartFail').onclick = () => location.reload();
  }

  /* =========================================================================
     7. BUCLE DE SIMULACIÓN Y OSCILOSCOPIO (60 FPS)
     ========================================================================= */
  let prevTime = performance.now();
  let phaseShift = 0;

  function loop(now) {
    const dt = Math.min(80, now - prevTime);
    prevTime = now;

    sampleMic();

    if (state.active && state.phase === 'tuning') {
      // Movimiento suave de la frecuencia objetivo
      state.targetFreq += state.driftDir * state.driftSpeed * (dt * 0.045);
      if (state.targetFreq > 1175) { state.targetFreq = 1175; state.driftDir = -1; }
      if (state.targetFreq < 825) { state.targetFreq = 825; state.driftDir = 1; }

      const delta = state.targetFreq - state.userFreq;
      const absDiff = Math.abs(delta);
      const closeness = Math.max(0, 1 - absDiff / 160);
      const inTune = absDiff <= 22;

      sfx.updateSonar(now, closeness, inTune);

      // Guía direccional clara en el visor
      if (inTune) {
        dom.hudDirection.textContent = "EN FASE — MANTÉN SINTONÍA";
        dom.signalQuality.textContent = "ENLAZADO";
        dom.signalQuality.classList.add('locked');
      } else {
        dom.hudDirection.textContent = delta > 0 ? "SUBE FRECUENCIA >>>" : "<<< BAJA FRECUENCIA";
        dom.signalQuality.textContent = closeness > 0.55 ? "CERCA" : "RASTREANDO";
        dom.signalQuality.classList.remove('locked');
      }

      // Avance de descodificación rápido y gratificante
      if (inTune && !state.entityActive) {
        state.sync = Math.min(100, state.sync + dt * 0.026);
        state.noise = Math.max(0, state.noise - dt * 0.015);
        if (state.sync >= 100) {
          onSignalDecoded();
        }
      } else {
        state.sync = Math.max(0, state.sync - dt * 0.003);
        state.noise = Math.min(100, state.noise + dt * 0.0032);
      }

      // Aparición periódica de presencia acústica
      state.entityTimer += dt;
      if (!state.entityActive && state.entityTimer >= state.entityPeriod) {
        state.entityActive = true;
        state.entityDuration = 3800;
        state.entityTimer = 0;
        sfx.alarm();
        if (navigator.vibrate) navigator.vibrate(100);
        dom.stealthBanner.style.display = 'block';
        dom.led.classList.add('danger');
      }

      if (state.entityActive) {
        state.entityDuration -= dt;
        const detected = state.micOn ? (state.micLevel > 28) : !state.holdingMute;
        if (detected) {
          state.stability = Math.max(0, state.stability - dt * 0.012);
          state.noise = Math.min(100, state.noise + dt * 0.016);
        } else {
          state.stability = Math.min(100, state.stability + dt * 0.004);
        }

        if (state.entityDuration <= 0) {
          state.entityActive = false;
          dom.stealthBanner.style.display = 'none';
          dom.led.classList.remove('danger');
        }
      }

      if (state.noise >= 96) {
        state.stability = Math.max(0, state.stability - dt * 0.014);
      }

      if (state.stability <= 0) {
        onCoreCollapse("La saturación armónica destruyó los condensadores del Sector 07.");
      }
    }

    refreshMetrics();
    drawScope(dt);
    requestAnimationFrame(loop);
  }

  function refreshMetrics() {
    dom.hudFreq.textContent = `${(state.userFreq / 10).toFixed(1)} MHz`;
    dom.valStability.textContent = `${Math.ceil(state.stability)}%`;
    dom.barStability.style.width = `${state.stability}%`;
    dom.valSync.textContent = `${Math.floor(state.sync)}%`;
    dom.barSync.style.width = `${state.sync}%`;
    dom.valNoise.textContent = `${Math.floor(state.noise)}%`;
    dom.barNoise.style.width = `${state.noise}%`;
  }

  function drawScope(dt) {
    const w = dom.canvas.clientWidth;
    const h = dom.canvas.clientHeight;
    const midY = h / 2;

    ctx.fillStyle = '#06100c';
    ctx.fillRect(0, 0, w, h);

    // Retícula CRT
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.09)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 26) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    phaseShift += dt * 0.0065;
    const diff = Math.abs(state.userFreq - state.targetFreq);
    const inTune = diff <= 22;

    // Onda Objetivo (Verde o Roja si hay entidad)
    ctx.beginPath();
    ctx.strokeStyle = state.entityActive ? '#ef4444' : '#10b981';
    ctx.lineWidth = 2.6;
    const kTarget = (state.targetFreq - 740) * 0.00017;
    const amp = h * 0.28;

    for (let x = 0; x < w; x += 3) {
      const jitter = (state.noise / 100) * (Math.random() - 0.5) * 14;
      const y = midY + Math.sin(x * kTarget + phaseShift) * amp + jitter;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Onda del Operador (Ámbar o Verde brillante al encajar)
    ctx.beginPath();
    ctx.strokeStyle = inTune ? '#6ee7b7' : '#f59e0b';
    ctx.lineWidth = 2.2;
    const kUser = (state.userFreq - 740) * 0.00017;
    for (let x = 0; x < w; x += 3) {
      const y = midY + Math.sin(x * kUser + phaseShift) * amp;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  /* =========================================================================
     8. EVENTOS DE INTERFAZ
     ========================================================================= */
  dom.freqSlider.addEventListener('input', (e) => {
    state.userFreq = parseInt(e.target.value, 10);
  });

  dom.btnLock.addEventListener('click', () => {
    if (state.phase !== 'tuning') return;
    const diff = Math.abs(state.userFreq - state.targetFreq);
    if (diff <= 24) {
      state.sync = Math.min(100, state.sync + 35);
      sfx.lockSuccess();
      if (navigator.vibrate) navigator.vibrate(35);
      if (state.sync >= 100) onSignalDecoded();
    } else {
      state.noise = Math.min(100, state.noise + 10);
      sfx.alarm();
    }
  });

  const holdStart = (e) => {
    e.preventDefault();
    state.holdingMute = true;
    dom.btnSuppress.classList.add('holding');
  };
  const holdEnd = () => {
    state.holdingMute = false;
    dom.btnSuppress.classList.remove('holding');
  };

  dom.btnSuppress.addEventListener('mousedown', holdStart);
  dom.btnSuppress.addEventListener('touchstart', holdStart);
  window.addEventListener('mouseup', holdEnd);
  window.addEventListener('touchend', holdEnd);

  dom.btnPulse.addEventListener('click', () => {
    if (state.phase !== 'tuning') return;
    sfx.purge();
    if (navigator.vibrate) navigator.vibrate(45);
    state.noise = Math.max(0, state.noise - 45);
    state.stability = Math.max(5, state.stability - 2);
  });

  dom.btnGyro.addEventListener('click', toggleGyro);
  dom.btnMic.addEventListener('click', toggleMic);

  dom.btnAudio.addEventListener('click', () => {
    sfx.enabled = !sfx.enabled;
    dom.btnAudio.classList.toggle('active', sfx.enabled);
    dom.btnAudio.textContent = sfx.enabled ? 'AUDIO' : 'MUDO';
  });

  dom.btnTapes.addEventListener('click', () => {
    sfx.click();
    dom.tapesList.innerHTML = '';
    CAMPAIGN.forEach(act => {
      const unlocked = state.tapes.includes(act.tapeId);
      const card = document.createElement('div');
      card.className = 'tape-entry';
      card.innerHTML = `
        <h4>${unlocked ? act.tapeTitle : `[CIFRADA] ${act.tapeId}`}</h4>
        <p>${unlocked ? act.tapeBody : 'Completa este acto en la campaña para desbloquear la grabación.'}</p>
      `;
      dom.tapesList.appendChild(card);
    });
    dom.tapesModal.classList.remove('hidden');
  });

  dom.btnCloseTapes.addEventListener('click', () => {
    sfx.click();
    dom.tapesModal.classList.add('hidden');
  });

  document.getElementById('btnStartStory').addEventListener('click', () => beginSession('story'));
  document.getElementById('btnStartEndless').addEventListener('click', () => beginSession('endless'));

  requestAnimationFrame(loop);
})();
