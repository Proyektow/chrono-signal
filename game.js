document.addEventListener('DOMContentLoaded', () => {
  /* =========================================================================
     0. UTILIDADES SEGURAS (STORAGE Y SERVICE WORKER)
     ========================================================================= */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  function safeRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }

  /* =========================================================================
     1. MOTOR DE AUDIO ANALÓGICO (BLINDADO CONTRA ERRORES DE NAVEGADOR)
     ========================================================================= */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.lastSonar = 0;
    }

    unlock() {
      try {
        if (!this.ctx) {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return;
          this.ctx = new Ctx();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
      } catch (_) {}
    }

    tone(freq, type, duration, vol) {
      if (!this.enabled) return;
      try {
        this.unlock();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration);
      } catch (_) {}
    }

    click() { this.tone(660, 'triangle', 0.04, 0.06); }
    lock() {
      this.tone(523.25, 'sine', 0.1, 0.11);
      setTimeout(() => this.tone(783.99, 'sine', 0.18, 0.12), 80);
    }
    purge() {
      if (!this.enabled) return;
      try {
        this.unlock();
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.24);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.24);
      } catch (_) {}
    }
    alarm() {
      this.tone(180, 'sawtooth', 0.15, 0.12);
      setTimeout(() => this.tone(135, 'sawtooth', 0.19, 0.12), 125);
    }
    sonar(now, closeness, inTune) {
      if (!this.enabled || closeness < 0.35) return;
      const interval = inTune ? 185 : Math.max(240, 920 - closeness * 620);
      if (now - this.lastSonar >= interval) {
        this.lastSonar = now;
        this.tone(inTune ? 880 : 380 + closeness * 320, 'sine', 0.05, inTune ? 0.07 : 0.04);
      }
    }
  }

  const sfx = new SoundEngine();

  /* =========================================================================
     2. CAMPAÑA EXTENDIDA: 12 ACTOS EN 3 NOCHES + 12 CINTAS
     ========================================================================= */
  const CAMPAIGN = [
    // --- NOCHE 1: LA FALLA DE OORT ---
    {
      act: "NOCHE 1 · ACTO 01",
      source: "CANAL A — PORTADORA FANTASMA",
      text: "03:14 AM. El receptor norte despierta solo. Entre la escarcha magnética aparece tu propio indicativo de operador, pero con fecha de dentro de 72 horas.",
      band: 0, targetFreq: 890, drift: 0.10, entityPeriod: 15000, reward: 25,
      tapeId: "T01", tapeTitle: "CINTA #01 — Registro de Turno (Día +3)",
      tapeBody: "«Si escuchas esto la noche del jueves, no bajes al condensador. La grieta está replicando las firmas acústicas de la sala de control».",
      choices: [
        { label: "Volcar audio completo a la cinta maestra (-5% Núcleo, +15 CR)", stability: -5, karma: 1, cr: 15, outcome: "Grabación íntegra archivada. Los relés chisporrotean." },
        { label: "Atenuar ganancia para cuidar los circuitos (+8% Núcleo)", stability: 8, karma: 0, cr: 0, outcome: "Osciladores fríos y estables." }
      ]
    },
    {
      act: "NOCHE 1 · ACTO 02",
      source: "SENSOR SÍSMICO — PUERTA B",
      text: "Algo se desplaza por el pasillo exterior. Los sensores ópticos no muestran nada, pero cualquier vibración en la consola hace temblar los cerrojos.",
      band: 0, targetFreq: 1105, drift: 0.22, entityPeriod: 11000, reward: 30,
      tapeId: "T02", tapeTitle: "CINTA #02 — Protocolo de Silencio",
      tapeBody: "«Las presencias de fase son ciegas, pero oyen cada pulso eléctrico. Cuando salte la alarma roja, corta toda emisión hasta que se alejen».",
      choices: [
        { label: "Enviar plano de evacuación hacia el futuro (-6% Núcleo)", stability: -6, karma: 1, cr: 10, outcome: "Plano transmitido al otro lado de la brecha." },
        { label: "Cerrar compuerta de salida de datos (+6% Núcleo)", stability: 6, karma: -1, cr: 0, outcome: "Compuerta sellada. La presión exterior remite." }
      ]
    },
    {
      act: "NOCHE 1 · ACTO 03",
      source: "BANDA B — INTERFERENCIA SOLAR",
      text: "La portadora acaba de saltar de banda. Pulsa BANDA B en el panel para localizar la onda antes de que el ruido sature el visor.",
      band: 1, targetFreq: 950, drift: 0.30, entityPeriod: 10500, reward: 35,
      tapeId: "T03", tapeTitle: "CINTA #03 — Nota bajo el Chasis",
      tapeBody: "«El operador anterior dejó esto pegado con cinta aislante: 'Si la señal desaparece del osciloscopio, cambia de banda A/B/C de inmediato'».",
      choices: [
        { label: "Calibrar los filtros de banda (+20 CR, -5% Núcleo)", stability: -5, karma: 0, cr: 20, outcome: "Filtros calibrados. Obtienes piezas de calibración extra." },
        { label: "Purgar condensadores en frío (+10% Núcleo)", stability: 10, karma: 0, cr: 0, outcome: "Núcleo refrigerado." }
      ]
    },
    {
      act: "NOCHE 1 · ACTO 04",
      source: "RELEVO FALLIDO — 05:50 AM",
      text: "El ascensor de relevo no responde. Una voz metálica pide permiso para enlazar desde la Estación Gemela 08, clausurada hace cuatro años.",
      band: 1, targetFreq: 1140, drift: 0.38, entityPeriod: 9500, reward: 40,
      tapeId: "T04", tapeTitle: "CINTA #04 — Fin de la Primera Noche",
      tapeBody: "«06:00 AM. Nadie vino al relevo. La radio local solo repite el parte meteorológico del martes pasado en bucle».",
      choices: [
        { label: "Aceptar el enlace con la Estación 08 (-8% Núcleo, +1 Karma)", stability: -8, karma: 1, cr: 15, outcome: "Puente con Estación 08 abierto. Comienza la Noche 2." },
        { label: "Aislar la antena exterior (+12% Núcleo)", stability: 12, karma: -1, cr: 5, outcome: "Antena aislada. Recibes la segunda noche con energía de sobra." }
      ]
    },

    // --- NOCHE 2: ECOS DE LA ESTACIÓN GEMELA ---
    {
      act: "NOCHE 2 · ACTO 05",
      source: "BANDA C — ESTACIÓN 08",
      text: "Segunda noche. La temperatura de la sala ha bajado a 6 °C. Un técnico llamado Marcos emite en BANDA C pidiendo sincronización urgente.",
      band: 2, targetFreq: 865, drift: 0.44, entityPeriod: 9200, reward: 45,
      tapeId: "T05", tapeTitle: "CINTA #05 — Marcos (Estación 08)",
      tapeBody: "«Aquí no hay nieve, hay ceniza estática. Si logras mantener la portadora estable, podemos cruzar los registros de ambos reactores».",
      choices: [
        { label: "Compartir energía auxiliar con Estación 08 (-10% Núcleo, +25 CR)", stability: -10, karma: 1, cr: 25, outcome: "Marcos recibe la carga y te envía módulos de calibración." },
        { label: "Solo recibir datos sin emitir carga (+5% Núcleo)", stability: 5, karma: 0, cr: 10, outcome: "Datos descargados con consumo mínimo." }
      ]
    },
    {
      act: "NOCHE 2 · ACTO 06",
      source: "ANOMALÍA DE FASE — BANDA A",
      text: "Las agujas del tablero giran al revés. La señal ha regresado a BANDA A y oscila más rápido que ayer.",
      band: 0, targetFreq: 1040, drift: 0.52, entityPeriod: 8600, reward: 50,
      tapeId: "T06", tapeTitle: "CINTA #06 — Expediente Oort-1998",
      tapeBody: "«El proyecto nunca fue un observatorio astronómico. Excavaron 400 metros bajo el basalto porque aquí el tiempo fluye un 0,4% más lento».",
      choices: [
        { label: "Descifrar el expediente clasificado (+20 CR)", stability: -5, karma: 1, cr: 20, outcome: "Expediente copiado a memoria local." },
        { label: "Borrar el rastro para evitar la alarma interna (+10% Núcleo)", stability: 10, karma: -1, cr: 0, outcome: "Registros purgados. El sistema se calma." }
      ]
    },
    {
      act: "NOCHE 2 · ACTO 07",
      source: "ALERTA ACÚSTICA — BANDA C",
      text: "Dos presencias recorren simultáneamente el túnel de ventilación. Sintoniza en BANDA C sin descuidar el botón de silencio.",
      band: 2, targetFreq: 1160, drift: 0.58, entityPeriod: 7800, reward: 55,
      tapeId: "T07", tapeTitle: "CINTA #07 — Grabación Ambiental #19",
      tapeBody: "«(Tres minutos de estática. En el minuto 02:11 se oyen pasos metálicos y una voz idéntica a la tuya susurrando: 'No apagues el visor')».",
      choices: [
        { label: "Sobrealimentar el blindaje acústico (-8% Núcleo, +15 CR)", stability: -8, karma: 0, cr: 15, outcome: "Blindaje reforzado temporalmente." },
        { label: "Pasar a modo de bajo consumo (+10% Núcleo)", stability: 10, karma: 0, cr: 0, outcome: "Consumo reducido al mínimo." }
      ]
    },
    {
      act: "NOCHE 2 · ACTO 08",
      source: "COLAPSO PARCIAL — BANDA B",
      text: "El generador diésel tose y se apaga durante dos segundos. Al volver la luz, el reloj marca las 03:14 AM por tercera vez.",
      band: 1, targetFreq: 840, drift: 0.65, entityPeriod: 7500, reward: 60,
      tapeId: "T08", tapeTitle: "CINTA #08 — Cierre de la Segunda Noche",
      tapeBody: "«El bucle se está cerrando. Mañana por la noche ambas estaciones ocuparán exactamente la misma coordenada temporal».",
      choices: [
        { label: "Preparar puente de rescate para mañana (-10% Núcleo, +1 Karma)", stability: -10, karma: 1, cr: 25, outcome: "Condensadores cargados para la Noche 3." },
        { label: "Armar secuencia de desconexión total (+15% Núcleo)", stability: 15, karma: -1, cr: 10, outcome: "Protocolo de sellado listo para la noche final." }
      ]
    },

    // --- NOCHE 3: HORIZONTE CERO ---
    {
      act: "NOCHE 3 · ACTO 09",
      source: "BANDA A — CONVERGENCIA",
      text: "Tercera y última noche. Las paredes zumban en una nota grave constante. Tu consola muestra ecos de todas las decisiones tomadas.",
      band: 0, targetFreq: 1125, drift: 0.72, entityPeriod: 7200, reward: 65,
      tapeId: "T09", tapeTitle: "CINTA #09 — Telemetría del Núcleo",
      tapeBody: "«La saturación ya no viene de fuera: la estamos generando nosotros al intentar recordar dos presentes a la vez».",
      choices: [
        { label: "Estabilizar el canal de voz con Marcos (-8% Núcleo, +1 Karma)", stability: -8, karma: 1, cr: 20, outcome: "Marcos confirma que puede ver la salida." },
        { label: "Desviar todo a los escudos térmicos (+12% Núcleo)", stability: 12, karma: 0, cr: 5, outcome: "Escudos al máximo." }
      ]
    },
    {
      act: "NOCHE 3 · ACTO 10",
      source: "BANDA C — TU PROPIA VOZ (+72H)",
      text: "La voz al otro lado es nítida: «Ya estamos en el punto de cruce. Si aguantas dos frecuencias más, podemos romper el bucle».",
      band: 2, targetFreq: 910, drift: 0.78, entityPeriod: 6800, reward: 70,
      tapeId: "T10", tapeTitle: "CINTA #10 — Conversación Cruzada",
      tapeBody: "«No tengas miedo de soltar el dial cuando termine. Al amanecer, el ascensor volverá a funcionar».",
      choices: [
        { label: "Invertir polaridad para sacar a ambos equipos (-12% Núcleo, +2 Karma)", stability: -12, karma: 2, cr: 30, outcome: "Polaridad invertida. El núcleo ruge." },
        { label: "Priorizar la supervivencia del Sector 07 (+12% Núcleo, -1 Karma)", stability: 12, karma: -1, cr: 10, outcome: "Sector 07 asegurado." }
      ]
    },
    {
      act: "NOCHE 3 · ACTO 11",
      source: "BANDA B — TORMENTA FINAL",
      text: "Penúltima portadora. La frecuencia barre el espectro a gran velocidad mientras las presencias golpean el mamparo.",
      band: 1, targetFreq: 1075, drift: 0.85, entityPeriod: 6400, reward: 80,
      tapeId: "T11", tapeTitle: "CINTA #11 — Minuto 05:56 AM",
      tapeBody: "«Solo queda una armónica. Mantén el pulso firme y usa el taller antes de abrir el último canal si lo necesitas».",
      choices: [
        { label: "Reparación de emergencia antes del cierre (+15% Núcleo)", stability: 15, karma: 0, cr: 0, outcome: "Sistemas parcheados para el acto final." },
        { label: "Sobrecargar amplificador final (-5% Núcleo, +35 CR)", stability: -5, karma: 1, cr: 35, outcome: "Potencia máxima lista." }
      ]
    },
    {
      act: "NOCHE 3 · ACTO 12",
      source: "HORIZONTE CERO — BANDA C",
      text: "05:59 AM. Última señal de la falla de Oort. Sincroniza la onda final en BANDA C para cerrar las tres noches de guardia.",
      band: 2, targetFreq: 1005, drift: 0.92, entityPeriod: 6000, reward: 100,
      tapeId: "T12", tapeTitle: "CINTA #12 — Epílogo: 06:00 AM",
      tapeBody: "«La luz verde del ascensor se ha encendido. En el visor del CHRONO-07 solo queda una línea recta y silenciosa».",
      choices: []
    }
  ];

  /* =========================================================================
     3. MÓDULOS DE HARDWARE MEJORABLES (TALLER)
     ========================================================================= */
  const SHOP_ITEMS = [
    { id: 'phase', name: 'Amplificador de Fase', desc: 'Amplía la zona de sintonía y acelera la decodificación.', baseCost: 40, maxLvl: 5 },
    { id: 'cooler', name: 'Disipador Criogénico', desc: 'Reduce la subida de ruido y mejora el botón PURGAR.', baseCost: 45, maxLvl: 5 },
    { id: 'stealth', name: 'Aislamiento Acústico', desc: 'Reduce el daño de presencias y acorta sus visitas.', baseCost: 50, maxLvl: 5 },
    { id: 'hull', name: 'Blindaje del Núcleo', desc: 'Repara +25% de Núcleo al instante y reduce desgaste.', baseCost: 55, maxLvl: 5 }
  ];

  /* =========================================================================
     4. ESTADO PERSISTENTE Y DE SESIÓN
     ========================================================================= */
  const savedProfile = safeRead('chrono07_profile_v2', {
    credits: 0,
    upgrades: { phase: 0, cooler: 0, stealth: 0, hull: 0 },
    tapes: [],
    bestWave: 0,
    campaignSave: null // { actIndex, stability, karma }
  });

  const state = {
    active: false,
    mode: 'story',
    actIndex: 0,
    wave: 1,
    karma: 0,
    stability: 100,
    sync: 0,
    noise: 0,
    userBand: 0,
    targetBand: 0,
    userFreq: 1000,
    targetFreq: 890,
    driftDir: 1,
    driftSpeed: 0.12,
    phase: 'tuning',
    entityActive: false,
    entityTimer: 0,
    entityPeriod: 12000,
    entityDuration: 0,
    holdingMute: false,
    gyroOn: false,
    micOn: false,
    micLevel: 0,
    profile: savedProfile
  };

  function persistProfile() {
    safeWrite('chrono07_profile_v2', state.profile);
  }

  /* =========================================================================
     5. REFERENCIAS DOM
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
    bandBtns: Array.from(document.querySelectorAll('.band-btn')),
    btnLock: document.getElementById('btnLock'),
    btnSuppress: document.getElementById('btnSuppress'),
    btnPulse: document.getElementById('btnPulse'),
    btnGyro: document.getElementById('btnGyro'),
    btnMic: document.getElementById('btnMic'),
    btnAudio: document.getElementById('btnAudio'),
    btnShop: document.getElementById('btnShop'),
    btnTapes: document.getElementById('btnTapes'),
    startModal: document.getElementById('startModal'),
    btnContinueStory: document.getElementById('btnContinueStory'),
    btnStartStory: document.getElementById('btnStartStory'),
    btnStartEndless: document.getElementById('btnStartEndless'),
    bestEndless: document.getElementById('bestEndless'),
    shopModal: document.getElementById('shopModal'),
    shopCredits: document.getElementById('shopCredits'),
    shopList: document.getElementById('shopList'),
    btnCloseShop: document.getElementById('btnCloseShop'),
    tapesModal: document.getElementById('tapesModal'),
    tapesList: document.getElementById('tapesList'),
    btnCloseTapes: document.getElementById('btnCloseTapes')
  };

  const ctx = dom.canvas.getContext('2d');
  dom.bestEndless.textContent = state.profile.bestWave;

  // Mostrar botón de continuar si hay partida guardada
  if (state.profile.campaignSave && state.profile.campaignSave.actIndex > 0) {
    dom.btnContinueStory.classList.remove('hidden');
    dom.btnContinueStory.textContent = `CONTINUAR GUARDIA (ACTO ${state.profile.campaignSave.actIndex + 1}/12)`;
  }

  function fitCanvas() {
    const rect = dom.canvas.parentElement.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    dom.canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    dom.canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', fitCanvas);
  fitCanvas();

  /* =========================================================================
     6. SENSORES DEL MÓVIL
     ========================================================================= */
  async function toggleGyro() {
    sfx.click();
    if (state.gyroOn) {
      state.gyroOn = false;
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
      dom.btnGyro.classList.add('active');
    } catch (_) {
      dom.logText.textContent = "Giroscopio no disponible en este navegador. Usa el dial táctil.";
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
      dom.btnMic.classList.add('active');
    } catch (_) {
      dom.logText.textContent = "Micrófono no disponible. Mantén pulsado el botón SILENCIAR.";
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
     7. FLUJO DE CAMPAÑA, GUARDADO Y TALLER
     ========================================================================= */
  function setBand(b) {
    state.userBand = b;
    dom.bandBtns.forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.band, 10) === b);
    });
  }

  function beginSession(mode, resume = false) {
    // Ocultar modal ANTES de cualquier llamada de audio
    dom.startModal.classList.add('hidden');
    state.mode = mode;
    state.active = true;
    state.sync = 0;
    state.noise = 0;
    state.entityActive = false;
    state.entityTimer = 0;

    if (mode === 'story') {
      if (resume && state.profile.campaignSave) {
        state.actIndex = state.profile.campaignSave.actIndex;
        state.stability = state.profile.campaignSave.stability;
        state.karma = state.profile.campaignSave.karma;
      } else {
        state.actIndex = 0;
        state.stability = 100;
        state.karma = 0;
        state.profile.campaignSave = { actIndex: 0, stability: 100, karma: 0 };
        persistProfile();
      }
      setupAct(state.actIndex);
    } else {
      state.wave = 1;
      state.stability = 100;
      setupWave(1);
    }

    fitCanvas();
    sfx.unlock();
    sfx.lock();
  }

  function setupAct(index) {
    const act = CAMPAIGN[index];
    state.phase = 'tuning';
    state.sync = 0;
    state.targetBand = act.band;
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

    state.profile.campaignSave = { actIndex: index, stability: state.stability, karma: state.karma };
    persistProfile();
  }

  function setupWave(waveNum) {
    state.phase = 'tuning';
    state.sync = 0;
    state.targetBand = Math.floor(Math.random() * 3);
    state.targetFreq = Math.floor(825 + Math.random() * 350);
    state.driftSpeed = Math.min(1.15, 0.16 + waveNum * 0.07);
    state.entityPeriod = Math.max(5200, 12500 - waveNum * 450);
    state.entityTimer = 0;
    state.entityActive = false;

    dom.hudAct.textContent = `INFINITA · OLEADA ${waveNum}`;
    dom.logSource.textContent = `ANOMALÍA #${300 + waveNum}`;
    dom.logText.textContent = `Señal anómala en BANDA ${['A', 'B', 'C'][state.targetBand]}. Encuentra la fase antes de que el ruido sature la sala.`;
    dom.choiceGroup.innerHTML = '';
    dom.stealthBanner.style.display = 'none';
    dom.led.classList.remove('danger');
  }

  function unlockTape(id) {
    if (!state.profile.tapes.includes(id)) {
      state.profile.tapes.push(id);
      persistProfile();
    }
  }

  function onSignalDecoded() {
    sfx.lock();
    vibrate([40, 30, 75]);
    state.entityActive = false;
    dom.stealthBanner.style.display = 'none';
    dom.led.classList.remove('danger');

    if (state.mode === 'endless') {
      state.profile.credits += 15 + state.wave * 3;
      if (state.wave > state.profile.bestWave) {
        state.profile.bestWave = state.wave;
        dom.bestEndless.textContent = state.profile.bestWave;
      }
      persistProfile();
      state.stability = Math.min(100, state.stability + 12 + state.profile.upgrades.hull * 2);
      state.wave++;
      setupWave(state.wave);
      return;
    }

    const act = CAMPAIGN[state.actIndex];
    state.profile.credits += act.reward;
    unlockTape(act.tapeId);
    persistProfile();

    if (act.choices.length === 0) {
      state.phase = 'ended';
      state.profile.campaignSave = null;
      persistProfile();
      dom.hudAct.textContent = "GUARDIA COMPLETADA";
      dom.logSource.textContent = "06:00 AM · EPÍLOGO";

      let ending = "";
      if (state.stability >= 70 && state.karma >= 4) {
        ending = "FINAL I — RESCATE EN OORT: Ambos equipos salen a la superficie al amanecer. Has dominado las tres noches sin romper el continuo.";
      } else if (state.karma < 0) {
        ending = "FINAL II — SELLADO HERMÉTICO: La grieta ha desaparecido para siempre. El Sector 07 sobrevive, aunque la Estación 08 queda en silencio eterno.";
      } else {
        ending = "FINAL III — ÚLTIMO OPERADOR: El relevo llega con la primera luz. Tus 12 cintas guardan la única prueba de lo ocurrido bajo el basalto.";
      }

      dom.logText.textContent = ending;
      dom.choiceGroup.innerHTML = `<button class="decision-btn" id="btnEndMenu">> VOLVER AL MENÚ PRINCIPAL</button>`;
      document.getElementById('btnEndMenu').onclick = () => location.reload();
      return;
    }

    state.phase = 'choice';
    dom.logSource.textContent = `CINTA ARCHIVADA (+${act.reward} CR)`;
    dom.logText.textContent = `Has recuperado «${act.tapeTitle}». Elige protocolo:`;
    dom.choiceGroup.innerHTML = '';

    act.choices.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'decision-btn';
      btn.textContent = `> ${c.label}`;
      btn.onclick = () => {
        sfx.click();
        state.stability = Math.max(10, Math.min(100, state.stability + c.stability));
        state.karma += c.karma;
        if (c.cr) {
          state.profile.credits += c.cr;
          persistProfile();
        }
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
    vibrate([180, 90, 260]);
    dom.stealthBanner.style.display = 'none';
    dom.hudAct.textContent = "COLAPSO DEL NÚCLEO";
    dom.logSource.textContent = "FALLO CRÍTICO";
    dom.logText.textContent = msg;
    dom.choiceGroup.innerHTML = `<button class="decision-btn" id="btnRetryAct">> REINTENTAR ACTO ACTUAL</button>`;
    document.getElementById('btnRetryAct').onclick = () => {
      state.stability = 80;
      state.noise = 0;
      if (state.mode === 'story') setupAct(state.actIndex);
      else setupWave(state.wave);
    };
  }

  function renderShop() {
    dom.shopCredits.textContent = state.profile.credits;
    dom.shopList.innerHTML = '';
    SHOP_ITEMS.forEach(item => {
      const lvl = state.profile.upgrades[item.id] || 0;
      const cost = item.baseCost + lvl * 35;
      const maxed = lvl >= item.maxLvl;
      const card = document.createElement('div');
      card.className = 'tape-entry';
      card.innerHTML = `
        <div class="shop-row">
          <h4>${item.name} [NV.${lvl}/${item.maxLvl}]</h4>
          <button class="toggle-chip ${!maxed && state.profile.credits >= cost ? 'active' : ''}" type="button">
            ${maxed ? 'MÁX' : `${cost} CR`}
          </button>
        </div>
        <p>${item.desc}</p>
      `;
      const btn = card.querySelector('button');
      btn.onclick = () => {
        if (maxed || state.profile.credits < cost) return;
        sfx.lock();
        state.profile.credits -= cost;
        state.profile.upgrades[item.id] = lvl + 1;
        if (item.id === 'hull') {
          state.stability = Math.min(100, state.stability + 25);
        }
        persistProfile();
        renderShop();
      };
      dom.shopList.appendChild(card);
    });
  }

  /* =========================================================================
     8. BUCLE DE SIMULACIÓN Y OSCILOSCOPIO (60 FPS)
     ========================================================================= */
  let prevTime = performance.now();
  let phaseShift = 0;

  function loop(now) {
    const dt = Math.min(80, now - prevTime);
    prevTime = now;

    sampleMic();

    if (state.active && state.phase === 'tuning') {
      const up = state.profile.upgrades;
      const tuneTolerance = 22 + up.phase * 4;
      const decodeRate = 0.026 + up.phase * 0.005;
      const noiseRate = Math.max(0.0014, 0.0032 - up.cooler * 0.00035);
      const entityDmg = Math.max(0.005, 0.012 - up.stealth * 0.0013);

      state.targetFreq += state.driftDir * state.driftSpeed * (dt * 0.042);
      if (state.targetFreq > 1175) { state.targetFreq = 1175; state.driftDir = -1; }
      if (state.targetFreq < 825) { state.targetFreq = 825; state.driftDir = 1; }

      const rightBand = state.userBand === state.targetBand;
      const delta = state.targetFreq - state.userFreq;
      const absDiff = Math.abs(delta);
      const closeness = rightBand ? Math.max(0, 1 - absDiff / 160) : 0;
      const inTune = rightBand && absDiff <= tuneTolerance;

      sfx.sonar(now, closeness, inTune);

      if (!rightBand) {
        dom.hudDirection.textContent = `CAMBIA A BANDA ${['A', 'B', 'C'][state.targetBand]}`;
        dom.signalQuality.textContent = "OTRA BANDA";
        dom.signalQuality.classList.remove('locked');
      } else if (inTune) {
        dom.hudDirection.textContent = "EN FASE — MANTÉN SINTONÍA";
        dom.signalQuality.textContent = "ENLAZADO";
        dom.signalQuality.classList.add('locked');
      } else {
        dom.hudDirection.textContent = delta > 0 ? "SUBE DIAL >>>" : "<<< BAJA DIAL";
        dom.signalQuality.textContent = closeness > 0.55 ? "CERCA" : "RASTREANDO";
        dom.signalQuality.classList.remove('locked');
      }

      if (inTune && !state.entityActive) {
        state.sync = Math.min(100, state.sync + dt * decodeRate);
        state.noise = Math.max(0, state.noise - dt * 0.015);
        if (state.sync >= 100) onSignalDecoded();
      } else {
        state.sync = Math.max(0, state.sync - dt * 0.0025);
        state.noise = Math.min(100, state.noise + dt * noiseRate);
      }

      // Presencias acústicas
      state.entityTimer += dt;
      if (!state.entityActive && state.entityTimer >= state.entityPeriod) {
        state.entityActive = true;
        state.entityDuration = Math.max(2200, 3800 - up.stealth * 280);
        state.entityTimer = 0;
        sfx.alarm();
        vibrate(100);
        dom.stealthBanner.style.display = 'block';
        dom.led.classList.add('danger');
      }

      if (state.entityActive) {
        state.entityDuration -= dt;
        const detected = state.micOn ? (state.micLevel > 28) : !state.holdingMute;
        if (detected) {
          state.stability = Math.max(0, state.stability - dt * entityDmg);
          state.noise = Math.min(100, state.noise + dt * 0.015);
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
        state.stability = Math.max(0, state.stability - dt * 0.012);
      }

      if (state.stability <= 0) {
        onCoreCollapse("Los condensadores colapsaron por sobrecarga. Puedes reintentar este acto conservando tus mejoras.");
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
    dom.logMode.textContent = `${state.profile.credits} CR`;
  }

  function drawScope(dt) {
    const w = dom.canvas.clientWidth;
    const h = dom.canvas.clientHeight;
    if (w <= 0 || h <= 0) return;
    const midY = h / 2;

    ctx.fillStyle = '#06100c';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.09)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 26) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    phaseShift += dt * 0.0065;
    const rightBand = state.userBand === state.targetBand;
    const diff = Math.abs(state.userFreq - state.targetFreq);
    const inTune = rightBand && diff <= (22 + state.profile.upgrades.phase * 4);

    // Onda Objetivo (solo visible claramente en su banda; ruido plano en otras bandas)
    ctx.beginPath();
    ctx.strokeStyle = state.entityActive ? '#ef4444' : (rightBand ? '#10b981' : 'rgba(16, 185, 129, 0.25)');
    ctx.lineWidth = rightBand ? 2.6 : 1.4;
    const kTarget = (state.targetFreq - 740) * 0.00017;
    const amp = rightBand ? h * 0.28 : h * 0.05;

    for (let x = 0; x < w; x += 3) {
      const jitter = (state.noise / 100) * (Math.random() - 0.5) * 14;
      const y = midY + Math.sin(x * kTarget + phaseShift) * amp + jitter;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Onda del Operador
    ctx.beginPath();
    ctx.strokeStyle = inTune ? '#6ee7b7' : '#f97316';
    ctx.lineWidth = 2.2;
    const kUser = (state.userFreq - 740) * 0.00017;
    for (let x = 0; x < w; x += 3) {
      const y = midY + Math.sin(x * kUser + phaseShift) * (h * 0.28);
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  /* =========================================================================
     9. EVENTOS DE BOTONES Y MODALES
     ========================================================================= */
  dom.bandBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      sfx.click();
      setBand(parseInt(btn.dataset.band, 10));
    });
  });

  dom.freqSlider.addEventListener('input', (e) => {
    state.userFreq = parseInt(e.target.value, 10);
  });

  dom.btnLock.addEventListener('click', () => {
    if (state.phase !== 'tuning') return;
    const rightBand = state.userBand === state.targetBand;
    const tol = 24 + state.profile.upgrades.phase * 4;
    if (rightBand && Math.abs(state.userFreq - state.targetFreq) <= tol) {
      state.sync = Math.min(100, state.sync + 34);
      sfx.lock();
      vibrate(35);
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
  dom.btnSuppress.addEventListener('touchstart', holdStart, { passive: false });
  window.addEventListener('mouseup', holdEnd);
  window.addEventListener('touchend', holdEnd);

  dom.btnPulse.addEventListener('click', () => {
    if (state.phase !== 'tuning') return;
    sfx.purge();
    vibrate(45);
    const power = 45 + state.profile.upgrades.cooler * 8;
    state.noise = Math.max(0, state.noise - power);
    state.stability = Math.max(5, state.stability - 2);
  });

  dom.btnGyro.addEventListener('click', toggleGyro);
  dom.btnMic.addEventListener('click', toggleMic);

  dom.btnAudio.addEventListener('click', () => {
    sfx.enabled = !sfx.enabled;
    dom.btnAudio.classList.toggle('active', sfx.enabled);
  });

  dom.btnShop.addEventListener('click', () => {
    sfx.click();
    renderShop();
    dom.shopModal.classList.remove('hidden');
  });
  dom.btnCloseShop.addEventListener('click', () => {
    sfx.click();
    dom.shopModal.classList.add('hidden');
  });

  dom.btnTapes.addEventListener('click', () => {
    sfx.click();
    dom.tapesList.innerHTML = '';
    CAMPAIGN.forEach(act => {
      const unlocked = state.profile.tapes.includes(act.tapeId);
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

  dom.btnContinueStory.addEventListener('click', () => beginSession('story', true));
  dom.btnStartStory.addEventListener('click', () => beginSession('story', false));
  dom.btnStartEndless.addEventListener('click', () => beginSession('endless', false));

  requestAnimationFrame(loop);
});
