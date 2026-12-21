/**
 * Athina v3 — Motor Live2D 2.5D da atendente virtual (Calculadora Nuovo • Paymobi)
 *
 * Recursos:
 * - Sprite Atlas único (img/athina-atlas.webp — 15 camadas em 1 requisição HTTP) com fallback <img>.
 * - Sorriso fechado acolhedor em repouso (bocaSorriso) com transição suave para atenção/erro e lip-sync 3D.
 * - Cabeça desacoplada do tronco (aceno "sim", balanço "não", inclinação e parallax 2.5D).
 * - Eye tracking real das pupilas sob pálpebras + micro-sacadas humanas + brilho ocular + Duchenne squint.
 * - Sobrancelhas independentes e piscadas anatômicas em 3 quadros com íris vivas visíveis sob a pálpebra.
 * - Mão direita articulada com máscara de punho (punho) mantendo o pulso encaixado na manga em todo gesto.
 * - Rim light direcional de 2.5px só na silhueta externa (sem lavar o preto do blazer), reflexo no broche "A",
 *   LED no headset e micro-LED de fala na ponta do microfone sincronizado à voz.
 * - Micro-gestos orgânicos de vida em repouso (idle beats), modo compacto circular mobile (< 1024px),
 *   IntersectionObserver, Page Visibility e prefers-reduced-motion dinâmico.
 */
(function () {
    'use strict';

    const ASSET_W = 397;
    const ASSET_H = 576;
    const PAD_X = 28;
    const PAD_TOP = 26;
    const CROP_BOTTOM_Y = 528; // Linha reta natural apoiada na borda superior do card (sem oval sobrando)
    const LOGICAL_W = ASSET_W + PAD_X * 2; // 453
    const LOGICAL_H = CROP_BOTTOM_Y + PAD_TOP; // 554

    const ATLAS_SRC = 'img/athina-atlas.webp?v=5.0';

    // Coordenadas exatas empacotadas em img/athina-atlas.webp (914x588)
    const ATLAS = {
        cabelo:         { x: 6,   y: 6,   w: 182, h: 464, ox: 215, oy: 0 },
        cabeca:         { x: 194, y: 6,   w: 264, h: 310, ox: 50,  oy: 17 },
        torso:          { x: 464, y: 6,   w: 344, h: 297, ox: 0,   oy: 279 },
        mecha:          { x: 814, y: 6,   w: 44,  h: 119, ox: 69,  oy: 218 },
        punho:          { x: 6,   y: 476, w: 89,  h: 68,  ox: 145, oy: 496 },
        bocaAberta:     { x: 101, y: 476, w: 91,  h: 66,  ox: 109, oy: 249 },
        mao:            { x: 198, y: 476, w: 95,  h: 65,  ox: 177, oy: 461 },
        olhosMeio:      { x: 299, y: 476, w: 168, h: 58,  ox: 80,  oy: 170 },
        bocaMeio:       { x: 473, y: 476, w: 87,  h: 58,  ox: 110, oy: 252 },
        bocaSorriso:    { x: 566, y: 476, w: 87,  h: 57,  ox: 108, oy: 250 },
        olhosFechados:  { x: 659, y: 476, w: 174, h: 55,  ox: 73,  oy: 176 },
        irisDir:        { x: 839, y: 476, w: 33,  h: 35,  ox: 185, oy: 187 },
        irisEsq:        { x: 878, y: 476, w: 30,  h: 32,  ox: 102, oy: 195 },
        sobrancelhaDir: { x: 6,   y: 550, w: 78,  h: 32,  ox: 154, oy: 154 },
        sobrancelhaEsq: { x: 90,  y: 550, w: 49,  h: 28,  ox: 79,  oy: 165 }
    };

    // Contornos anatômicos de abertura dos olhos (recorte exato sob os cílios)
    const EYE_CLIP_LEFT = [
        [91, 205], [99, 198], [112, 196], [124, 200], [132, 211],
        [134, 219], [125, 223], [112, 224], [99, 222], [93, 215]
    ];
    const EYE_CLIP_RIGHT = [
        [173, 216], [176, 203], [185, 193], [199, 188], [215, 190],
        [226, 196], [227, 204], [219, 213], [206, 219], [189, 220], [177, 219]
    ];

    // Pivôs anatômicos no espaço 397x576
    const BODY_ANCHOR = { x: 198, y: 534 };
    const HEAD_PIVOT = { x: 192, y: 315 };
    const CURL_PIVOT = { x: 74, y: 224 };
    const HAND_PIVOT = { x: 196, y: 513 };
    const BROW_L_PIVOT = { x: 105, y: 178 };
    const BROW_R_PIVOT = { x: 191, y: 169 };
    const EARCUP_LED = { x: 291, y: 206 };
    const MIC_TIP = { x: 192, y: 286 };
    const PIN_CENTER = { x: 206, y: 425, r: 21 };

    const TONE_PALETTES = {
        saudacao: { r: 34,  g: 211, b: 238, glow: 0.30, rim: 0.56, led: '#22d3ee' },
        neutro:   { r: 23,  g: 135, b: 159, glow: 0.22, rim: 0.42, led: '#22d3ee' },
        info:     { r: 56,  g: 189, b: 248, glow: 0.26, rim: 0.50, led: '#38bdf8' },
        pensando: { r: 99,  g: 102, b: 241, glow: 0.28, rim: 0.52, led: '#818cf8' },
        sucesso:  { r: 16,  g: 185, b: 129, glow: 0.34, rim: 0.62, led: '#34d399' },
        atencao:  { r: 245, g: 158, b: 11,  glow: 0.30, rim: 0.54, led: '#fbbf24' },
        erro:     { r: 244, g: 63,  b: 94,  glow: 0.32, rim: 0.58, led: '#fb7185' },
        android:  { r: 16,  g: 185, b: 129, glow: 0.28, rim: 0.52, led: '#34d399' },
        apple:    { r: 226, g: 232, b: 240, glow: 0.22, rim: 0.46, led: '#e2e8f0' }
    };

    function clamp(v, lo, hi) {
        return v < lo ? lo : v > hi ? hi : v;
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    function createSpring(initial = 0, stiffness = 90, damping = 12) {
        return { value: initial, velocity: 0, target: initial, stiffness, damping };
    }

    function stepSpring(s, dt) {
        const force = (s.target - s.value) * s.stiffness;
        const accel = force - s.velocity * s.damping;
        s.velocity += accel * dt;
        s.value += s.velocity * dt;
        return s.value;
    }

    function buildLipTimeline(text) {
        const clean = String(text || '')
            .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
            .trim()
            .toLowerCase();
        const frames = [];
        const openVowels = /[aáàâãóòôõéèê]/;
        const midVowels = /[iíìîuúùûeoy0-9]/;
        const bilabials = /[mpb]/;
        const pauseChars = /[,.;:!?•—]/;

        for (let i = 0; i < clean.length; i++) {
            const ch = clean[i];
            if (ch === ' ') {
                frames.push({ level: 0.14, dur: 0.044 });
            } else if (pauseChars.test(ch)) {
                frames.push({ level: 0.0, dur: 0.10 });
            } else if (openVowels.test(ch)) {
                frames.push({ level: 0.88 + Math.random() * 0.12, dur: 0.086 });
            } else if (midVowels.test(ch)) {
                frames.push({ level: 0.50 + Math.random() * 0.20, dur: 0.070 });
            } else if (bilabials.test(ch)) {
                frames.push({ level: 0.02, dur: 0.052 });
            } else if (/[a-zç]/.test(ch)) {
                frames.push({ level: 0.28 + Math.random() * 0.16, dur: 0.040 });
            }
        }

        if (!frames.length) {
            return [{ level: 0.6, dur: 0.14 }, { level: 0.2, dur: 0.10 }, { level: 0.78, dur: 0.14 }, { level: 0, dur: 0.12 }];
        }

        const total = frames.reduce((acc, f) => acc + f.dur, 0);
        const targetTotal = clamp(total, 0.78, 2.45);
        const scale = targetTotal / Math.max(total, 0.01);
        return frames.map((f) => ({ level: f.level, dur: f.dur * scale }));
    }

    function loadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.decoding = 'async';
            img.onload = () => {
                if (typeof img.decode === 'function') {
                    img.decode().catch(() => {}).finally(() => resolve(img));
                } else {
                    resolve(img);
                }
            };
            img.onerror = reject;
            img.src = src;
        });
    }

    function tracePolygon(c, pts) {
        c.beginPath();
        c.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) {
            c.lineTo(pts[i][0], pts[i][1]);
        }
        c.closePath();
    }

    function createAthinaController() {
        const mascot = document.getElementById('athinaMascot');
        const figure = mascot ? mascot.querySelector('.athina-figure') : null;
        const canvas = document.getElementById('athinaCanvas');
        const bubble = document.getElementById('athinaBubble');
        const speechEl = document.getElementById('athinaFala');
        const triggerBtn = document.getElementById('athinaTrigger');

        if (!mascot || !figure || !bubble || !speechEl) {
            return {
                falar: () => {},
                reagir: () => {},
                olharPara: () => {},
                definirContexto: () => {},
                definirPlataforma: () => {},
                piscar: () => {},
                brilharBroche: () => {},
                estado: () => ({ pronto: false })
            };
        }

        const motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
        const compactQuery = window.matchMedia ? window.matchMedia('(max-width: 1023px)') : null;
        let reducedMotion = Boolean(motionQuery && motionQuery.matches);
        let compactMode = Boolean(compactQuery && compactQuery.matches);

        let ctx = null;
        let bufCanvas = null;
        let bufCtx = null;
        let rimCanvas = null;
        let rimCtx = null;
        let atlasImg = null;
        let ready = false;
        let inViewport = true;
        let rafId = null;
        let lastTime = 0;
        let elapsed = 0;
        let dpr = 1;

        // Estado emocional e de fala
        let platform = 'Android';
        let currentTone = 'saudacao';
        let activeGesture = 'idle';
        let gestureTimer = 0;
        let gestureDuration = 0;
        let speaking = false;
        let speechTimer = 0;
        let lipTimeline = [];
        let lipCursor = 0;
        let lipElapsed = 0;
        let mouthTarget = 0;
        let mouthValue = 0;
        let lastBubbleTime = 0;
        let lastPriority = 0;
        let bubbleHideTimer = null;
        let contextTipFn = null;
        let hoveringMascot = false;

        // Piscadas (0 = aberto, 0.55 = meio, 1 = fechado)
        let blinkActive = false;
        let blinkPhase = 0;
        let blinkDoublePending = false;
        let blinkCooldown = 2.4 + Math.random() * 2.2;
        let blinkAmount = 0;

        // Foco visual + micro-sacadas + micro-gestos orgânicos em repouso (idle beats)
        let lookTargetX = 0;
        let lookTargetY = 0;
        let focusLockTimer = 0;
        let saccadeX = 0;
        let saccadeY = 0;
        let saccadeCooldown = 1.6 + Math.random() * 1.8;
        let idleBeatCooldown = 5.5 + Math.random() * 3.5;

        // Reflexo metálico do broche "A"
        let glintProgress = -1;
        let glintCooldown = 5.0 + Math.random() * 4.5;

        // Cache das CSS vars de sombra
        let lastShadowKey = '';

        // Molas físicas desacopladas
        const sTorsoBobY = createSpring(0, 115, 13);
        const sTorsoTilt = createSpring(0, 52, 10.5);
        const sTorsoScale = createSpring(1, 130, 14);

        const sHeadX = createSpring(0, 95, 11.5);
        const sHeadY = createSpring(0, 120, 12.5);
        const sHeadRot = createSpring(0, 72, 10.2);

        const sGazeX = createSpring(0, 145, 16);
        const sGazeY = createSpring(0, 145, 16);
        const sSquint = createSpring(0.16, 85, 12);
        const sSmile = createSpring(0.95, 70, 11); // sorriso acolhedor padrão (0 em erro/atenção)

        const sBrowY = createSpring(-0.6, 115, 13);
        const sBrowTilt = createSpring(0.15, 110, 12.5);
        const sBrowAsym = createSpring(0, 100, 12.5);

        const sHairTop = createSpring(0, 44, 6.8);
        const sHairTip = createSpring(0, 28, 5.0);
        const sCurl = createSpring(0, 74, 7.2);
        const sHandAngle = createSpring(0, 120, 10.5);
        const sHandLift = createSpring(0, 130, 11.5);
        const sGlow = createSpring(0.18, 35, 9);

        const ambientColor = { r: 34, g: 211, b: 238 };

        function setupCanvas() {
            if (!canvas || !canvas.getContext) return false;
            ctx = canvas.getContext('2d');
            if (!ctx) return false;

            if (typeof document.createElement === 'function') {
                bufCanvas = document.createElement('canvas');
                bufCtx = bufCanvas && typeof bufCanvas.getContext === 'function' ? bufCanvas.getContext('2d') : null;
                rimCanvas = document.createElement('canvas');
                rimCtx = rimCanvas && typeof rimCanvas.getContext === 'function' ? rimCanvas.getContext('2d') : null;
            }
            resizeCanvas();
            return true;
        }

        function resizeCanvas() {
            if (!canvas || !ctx) return;
            dpr = clamp(window.devicePixelRatio || 1, 1, 2.5);
            const logicalW = compactMode ? 220 : LOGICAL_W;
            const logicalH = compactMode ? 220 : LOGICAL_H;
            const targetW = Math.round(logicalW * dpr);
            const targetH = Math.round(logicalH * dpr);
            if (canvas.width !== targetW || canvas.height !== targetH) {
                canvas.width = targetW;
                canvas.height = targetH;
            }
            if (bufCanvas && bufCtx && (bufCanvas.width !== targetW || bufCanvas.height !== targetH)) {
                bufCanvas.width = targetW;
                bufCanvas.height = targetH;
            }
            if (rimCanvas && rimCtx && (rimCanvas.width !== targetW || rimCanvas.height !== targetH)) {
                rimCanvas.width = targetW;
                rimCanvas.height = targetH;
            }
        }

        function setMascotToneClass(tone) {
            mascot.dataset.tom = tone;
        }

        function startBlink(doubleBlink = false) {
            if (reducedMotion || blinkActive) return;
            blinkActive = true;
            blinkPhase = 0;
            blinkDoublePending = Boolean(doubleBlink);
        }

        function brilharBroche() {
            if (reducedMotion) return;
            glintProgress = 0;
            glintCooldown = 8 + Math.random() * 5;
        }

        function triggerGesture(gesto, tone = 'neutro') {
            currentTone = TONE_PALETTES[tone] ? tone : 'neutro';
            setMascotToneClass(currentTone);

            if (reducedMotion) return;

            activeGesture = gesto || 'explicando';
            gestureTimer = 0;
            idleBeatCooldown = 6.0 + Math.random() * 4.0;

            if (activeGesture === 'saudacao') {
                gestureDuration = 1.25;
                sTorsoBobY.velocity -= 46;
                sHeadY.velocity -= 38;
                sHeadRot.velocity -= 30;
                sBrowY.velocity -= 24;
                sBrowTilt.velocity += 10;
                sHairTop.velocity += 26;
                sHairTip.velocity += 20;
                sCurl.velocity -= 26;
                sHandLift.velocity -= 34;
                sHandAngle.velocity -= 44;
                sTorsoScale.velocity += 0.22;
            } else if (activeGesture === 'sucesso') {
                gestureDuration = 1.3;
                sTorsoBobY.velocity -= 54;
                sHeadY.velocity += 34;
                sHeadRot.velocity += 18;
                sBrowY.velocity -= 26;
                sBrowTilt.velocity += 12;
                sSquint.velocity += 9;
                sHairTop.velocity -= 28;
                sCurl.velocity += 20;
                sHandLift.velocity -= 30;
                sHandAngle.velocity += 38;
                sTorsoScale.velocity += 0.26;
                startBlink(false);
                brilharBroche();
            } else if (activeGesture === 'erro') {
                gestureDuration = 1.2;
                sHeadX.velocity -= 48;
                sHeadRot.velocity -= 24;
                sBrowY.velocity += 18;
                sBrowTilt.velocity -= 14;
                sHairTop.velocity += 22;
                sHandLift.velocity -= 22;
                sHandAngle.velocity -= 26;
            } else if (activeGesture === 'atencao') {
                gestureDuration = 1.1;
                sHeadRot.velocity += 22;
                sHeadY.velocity -= 16;
                sBrowY.velocity -= 12;
                sBrowTilt.velocity -= 7;
                sHairTop.velocity += 16;
                sHandLift.velocity -= 24;
                sHandAngle.velocity -= 24;
            } else if (activeGesture === 'pensando') {
                gestureDuration = 1.25;
                sHeadRot.velocity += 20;
                sHeadY.velocity -= 12;
                sHeadX.velocity += 12;
                sBrowY.velocity -= 14;
                sBrowTilt.velocity += 10;
                sBrowAsym.velocity += 28;
                sHandLift.velocity -= 18;
                sHandAngle.velocity -= 20;
                sHairTop.velocity += 10;
            } else if (activeGesture === 'pronta') {
                gestureDuration = 0.72;
                sHeadY.velocity -= 18;
                sBrowY.velocity -= 16;
                sBrowTilt.velocity += 6;
                sHandLift.velocity -= 22;
                sHandAngle.velocity -= 20;
                sHairTop.velocity += 10;
            } else if (activeGesture === 'idle_tap') {
                gestureDuration = 1.15;
                sHandLift.velocity -= 24;
                sHandAngle.velocity -= 28;
                sBrowY.velocity -= 8;
                sHairTop.velocity += 8;
            } else if (activeGesture === 'idle_check') {
                gestureDuration = 1.7;
                sHeadRot.velocity += 14;
                sBrowY.velocity -= 10;
                sHairTop.velocity += 12;
            } else if (activeGesture === 'idle_smile') {
                gestureDuration = 1.4;
                sHeadY.velocity -= 14;
                sSquint.velocity += 7;
                sBrowY.velocity -= 12;
                brilharBroche();
            } else {
                gestureDuration = 0.9;
                sTorsoBobY.velocity -= 28;
                sHeadRot.velocity -= 10;
                sBrowY.velocity -= 10;
                sHairTop.velocity += 13;
                sHandLift.velocity -= 22;
                sHandAngle.velocity -= 24;
            }
        }

        function updateBlink(dt) {
            if (reducedMotion) {
                blinkAmount = 0;
                blinkActive = false;
                return;
            }
            if (!blinkActive) {
                blinkCooldown -= dt;
                if (blinkCooldown <= 0) {
                    const doDouble = Math.random() < 0.18;
                    startBlink(doDouble);
                    blinkCooldown = 2.6 + Math.random() * 3.0;
                }
                blinkAmount = 0;
                return;
            }

            blinkPhase += dt;
            if (blinkPhase < 0.054) {
                blinkAmount = blinkPhase / 0.054;
            } else if (blinkPhase < 0.110) {
                blinkAmount = 1;
            } else if (blinkPhase < 0.215) {
                const t = (blinkPhase - 0.110) / 0.105;
                blinkAmount = 1 - t * t;
            } else if (blinkDoublePending && blinkPhase < 0.355) {
                blinkAmount = 0;
            } else if (blinkDoublePending) {
                blinkDoublePending = false;
                blinkPhase = 0;
                blinkAmount = 0;
            } else {
                blinkActive = false;
                blinkAmount = 0;
            }
        }

        function updateLips(dt) {
            if (reducedMotion || !speaking) {
                mouthTarget = 0;
                mouthValue = lerp(mouthValue, 0, clamp(dt * 18, 0, 1));
                return;
            }

            speechTimer -= dt;
            if (lipCursor < lipTimeline.length) {
                lipElapsed += dt;
                const current = lipTimeline[lipCursor];
                mouthTarget = current.level;
                if (lipElapsed >= current.dur) {
                    lipElapsed -= current.dur;
                    lipCursor += 1;
                }
            } else {
                mouthTarget = 0;
            }

            if (speechTimer <= 0 && lipCursor >= lipTimeline.length) {
                speaking = false;
                mascot.classList.remove('falando');
                mouthTarget = 0;
            }

            mouthValue = lerp(mouthValue, mouthTarget, clamp(dt * 24, 0, 1));
        }

        function updatePhysics(dt) {
            if (reducedMotion) return;

            if (focusLockTimer > 0) {
                focusLockTimer -= dt;
            }

            // Micro-sacadas humanas no olhar
            saccadeCooldown -= dt;
            if (saccadeCooldown <= 0) {
                saccadeX = (Math.random() - 0.5) * 1.25;
                saccadeY = (Math.random() - 0.5) * 0.8;
                saccadeCooldown = 1.5 + Math.random() * 2.1;
            }

            // Micro-gestos orgânicos de vida em repouso (sem spam de balão)
            if (!speaking && activeGesture === 'idle') {
                idleBeatCooldown -= dt;
                if (idleBeatCooldown <= 0) {
                    const roll = Math.random();
                    if (roll < 0.36) {
                        triggerGesture('idle_tap', currentTone);
                    } else if (roll < 0.70) {
                        triggerGesture('idle_check', currentTone);
                        lookTargetX = 0.25 + Math.random() * 0.4;
                        lookTargetY = 0.65;
                        focusLockTimer = 1.5;
                    } else {
                        triggerGesture('idle_smile', currentTone);
                        startBlink(true);
                    }
                    idleBeatCooldown = 5.8 + Math.random() * 4.2;
                }
            }

            // Reflexo metálico esporádico no broche "A"
            if (glintProgress >= 0) {
                glintProgress += dt * 1.35;
                if (glintProgress >= 1) glintProgress = -1;
            } else {
                glintCooldown -= dt;
                if (glintCooldown <= 0) {
                    glintProgress = 0;
                    glintCooldown = 8.0 + Math.random() * 6.0;
                }
            }

            const breath = Math.sin(elapsed * 1.52);
            const wind = Math.sin(elapsed * 1.1) * 1.35 + Math.sin(elapsed * 2.25 + 0.7) * 0.55;
            const speakAmp = speaking ? mouthValue : 0;
            const isConcerned = currentTone === 'erro' || currentTone === 'atencao';

            let targetTorsoBob = breath * -1.6;
            let targetTorsoTilt = lookTargetX * 0.95 + breath * 0.28;
            let targetTorsoScale = 1 + breath * 0.0065;

            let targetHeadX = lookTargetX * 2.5;
            let targetHeadY = breath * -1.0 + lookTargetY * 1.4;
            let targetHeadRot = lookTargetX * 2.8 + breath * 0.42;

            let targetBrowY = (hoveringMascot ? -1.4 : -0.5) + speakAmp * -1.0;
            let targetBrowTilt = hoveringMascot ? 0.38 : 0.14;
            let targetBrowAsym = 0;
            let targetSquint = hoveringMascot ? 0.35 : (isConcerned ? 0.0 : 0.16);
            let targetSmile = isConcerned ? 0.0 : (hoveringMascot ? 1.0 : 0.94);

            let targetHandAngle = breath * 0.7;
            let targetHandLift = breath * -0.6;

            if (activeGesture !== 'idle') {
                gestureTimer += dt;
                const p = clamp(gestureTimer / Math.max(gestureDuration, 0.01), 0, 1);
                if (activeGesture === 'saudacao') {
                    const wave = Math.sin(p * Math.PI * 3.0) * (1 - p);
                    targetTorsoBob += -3.4 * Math.sin(p * Math.PI);
                    targetHeadRot += -2.8 * (1 - p) + wave * 2.2;
                    targetHeadY += -2.0 * Math.sin(p * Math.PI);
                    targetBrowY += -2.0 * Math.sin(p * Math.PI);
                    targetBrowTilt += 0.72 * Math.sin(p * Math.PI);
                    targetSquint += 0.45 * Math.sin(p * Math.PI);
                    targetHandAngle += wave * 5.2 - 1.8 * (1 - p);
                    targetHandLift += -3.6 * Math.sin(p * Math.PI);
                } else if (activeGesture === 'sucesso') {
                    const nod = Math.sin(p * Math.PI * 2.4) * (1 - p);
                    targetTorsoBob += -3.0 * Math.sin(p * Math.PI);
                    targetHeadY += nod * 3.2 - 1.2 * Math.sin(p * Math.PI);
                    targetHeadRot += 2.2 * (1 - p) + nod * 1.1;
                    targetBrowY += -2.1 * Math.sin(p * Math.PI);
                    targetBrowTilt += 0.85 * Math.sin(p * Math.PI);
                    targetSquint += 0.75 * Math.sin(p * Math.PI);
                    targetHandAngle += Math.sin(p * Math.PI * 3.2) * 4.6 * (1 - p);
                    targetHandLift += -3.4 * Math.sin(p * Math.PI);
                } else if (activeGesture === 'erro') {
                    const shake = Math.sin(p * Math.PI * 3.8) * (1 - p);
                    targetHeadX += shake * 4.5;
                    targetHeadRot += shake * -2.8;
                    targetBrowY += 1.9 * Math.sin(p * Math.PI);
                    targetBrowTilt += -1.0 * Math.sin(p * Math.PI);
                    targetSmile = 0;
                    targetHandAngle += shake * 3.4;
                    targetHandLift += -2.2 * Math.sin(p * Math.PI);
                } else if (activeGesture === 'atencao') {
                    const hold = Math.sin(p * Math.PI);
                    targetHeadRot += 3.2 * hold;
                    targetHeadY += -1.4 * hold;
                    targetBrowY += -1.0 * hold;
                    targetBrowTilt += -0.55 * hold;
                    targetSmile = 0.15;
                    targetHandLift += -2.8 * hold;
                    targetHandAngle += -3.4 * hold;
                } else if (activeGesture === 'pensando') {
                    const hold = Math.sin(p * Math.PI);
                    const fidget = Math.sin(p * Math.PI * 5) * (1 - p * 0.5);
                    targetHeadRot += 3.4 * hold;
                    targetHeadY += -1.8 * hold;
                    targetHeadX += 1.4 * hold;
                    targetBrowY += -1.8 * hold;
                    targetBrowTilt += 0.75 * hold;
                    targetBrowAsym = 2.2 * hold;
                    targetSquint += 0.25 * hold;
                    targetSmile = 0.12;
                    targetHandLift += -2.2 * hold;
                    targetHandAngle += fidget * 2.4 * hold;
                } else if (activeGesture === 'pronta') {
                    const readyCurve = Math.sin(p * Math.PI);
                    targetHeadY += -1.6 * readyCurve;
                    targetBrowY += -1.5 * readyCurve;
                    targetBrowTilt += 0.55 * readyCurve;
                    targetHandLift += -2.4 * readyCurve;
                    targetHandAngle += -2.8 * readyCurve;
                } else if (activeGesture === 'idle_tap') {
                    // Dois toquinhos rítmicos sutis dos dedos sobre o antebraço
                    const doubleTap = Math.max(0, Math.sin(p * Math.PI * 4.0)) * (1 - p * 0.4);
                    targetHandLift += -3.0 * doubleTap;
                    targetHandAngle += -4.2 * doubleTap;
                    targetHeadRot += 1.2 * Math.sin(p * Math.PI);
                } else if (activeGesture === 'idle_check') {
                    const hold = Math.sin(p * Math.PI);
                    targetHeadRot += 2.6 * hold;
                    targetHeadY += 1.2 * hold;
                    targetBrowY += -0.9 * hold;
                    targetHandLift += -1.4 * hold;
                } else if (activeGesture === 'idle_smile') {
                    const hold = Math.sin(p * Math.PI);
                    targetSquint += 0.5 * hold;
                    targetBrowY += -1.2 * hold;
                    targetHeadRot += -1.4 * hold;
                    targetSmile = 1.0;
                } else {
                    const beat = Math.sin(p * Math.PI);
                    targetTorsoBob += -1.8 * beat;
                    targetHeadY += -1.4 * beat;
                    targetBrowY += -1.0 * beat;
                    targetHandLift += -2.6 * beat;
                    targetHandAngle += Math.sin(elapsed * 8.5) * 2.8 * speakAmp;
                }

                if (p >= 1) {
                    activeGesture = 'idle';
                }
            }

            if (speaking) {
                targetHeadY += -1.2 * speakAmp;
                targetHeadRot += Math.sin(elapsed * 6.4) * 0.9 * speakAmp;
                targetBrowY += -1.0 * speakAmp;
                targetHandLift += -1.8 * speakAmp;
                targetHandAngle += Math.sin(elapsed * 7.2) * 2.6 * speakAmp;
            }

            const palette = TONE_PALETTES[currentTone] || TONE_PALETTES.neutro;
            ambientColor.r = lerp(ambientColor.r, palette.r, clamp(dt * 4, 0, 1));
            ambientColor.g = lerp(ambientColor.g, palette.g, clamp(dt * 4, 0, 1));
            ambientColor.b = lerp(ambientColor.b, palette.b, clamp(dt * 4, 0, 1));

            sTorsoBobY.target = targetTorsoBob;
            sTorsoTilt.target = targetTorsoTilt;
            sTorsoScale.target = targetTorsoScale;

            sHeadX.target = clamp(targetHeadX, -5.0, 5.0);
            sHeadY.target = clamp(targetHeadY, -4.0, 3.6);
            sHeadRot.target = clamp(targetHeadRot, -4.6, 4.6);

            sGazeX.target = clamp(lookTargetX * 3.1 + saccadeX * (focusLockTimer > 0 ? 0.25 : 0.72), -3.4, 3.4);
            sGazeY.target = clamp(lookTargetY * 1.9 + saccadeY * (focusLockTimer > 0 ? 0.25 : 0.65), -2.0, 2.3);
            sSquint.target = clamp(targetSquint, 0, 1);
            sSmile.target = clamp(targetSmile, 0, 1);

            sBrowY.target = clamp(targetBrowY, -2.6, 2.0);
            sBrowTilt.target = clamp(targetBrowTilt, -1, 1);
            sBrowAsym.target = clamp(targetBrowAsym, -0.5, 2.6);

            sHandAngle.target = clamp(targetHandAngle, -6.0, 5.5);
            sHandLift.target = clamp(targetHandLift, -4.0, 1.0);
            sGlow.target = speaking ? palette.glow + speakAmp * 0.22 : (platform === 'Apple' ? 0.14 : 0.18);

            const totalTilt = targetTorsoTilt + targetHeadRot;
            sHairTop.target = clamp(-totalTilt * 1.3 + wind * 2.1 - sHeadX.velocity * 0.06, -5.4, 5.4);
            sHairTip.target = clamp(sHairTop.value * 1.4 + Math.sin(elapsed * 1.1 - 0.85) * 3.2, -8.0, 8.0);
            sCurl.target = clamp(-totalTilt * 1.45 + Math.sin(elapsed * 1.6 + 0.4) * 2.7 + speakAmp * 1.8, -6.5, 6.5);

            stepSpring(sTorsoBobY, dt);
            stepSpring(sTorsoTilt, dt);
            stepSpring(sTorsoScale, dt);
            stepSpring(sHeadX, dt);
            stepSpring(sHeadY, dt);
            stepSpring(sHeadRot, dt);
            stepSpring(sGazeX, dt);
            stepSpring(sGazeY, dt);
            stepSpring(sSquint, dt);
            stepSpring(sSmile, dt);
            stepSpring(sBrowY, dt);
            stepSpring(sBrowTilt, dt);
            stepSpring(sBrowAsym, dt);
            stepSpring(sHairTop, dt);
            stepSpring(sHairTip, dt);
            stepSpring(sCurl, dt);
            stepSpring(sHandAngle, dt);
            stepSpring(sHandLift, dt);
            stepSpring(sGlow, dt);

            if (!compactMode) {
                const liftNorm = clamp(-sTorsoBobY.value / 7, -0.3, 1);
                const shScale = (1 + liftNorm * 0.10).toFixed(3);
                const shAlpha = clamp(0.56 - liftNorm * 0.16, 0.30, 0.62).toFixed(3);
                const key = `${shScale}|${shAlpha}`;
                if (key !== lastShadowKey) {
                    lastShadowKey = key;
                    mascot.style.setProperty('--athina-shadow-scale', shScale);
                    mascot.style.setProperty('--athina-shadow-opacity', shAlpha);
                }
            }
        }

        function drawSprite(targetCtx, key, dx = 0, dy = 0) {
            const sp = ATLAS[key];
            if (!sp || !atlasImg) return;
            targetCtx.drawImage(atlasImg, sp.x, sp.y, sp.w, sp.h, sp.ox + dx, sp.oy + dy, sp.w, sp.h);
        }

        function drawPonytailMesh(targetCtx, swayTop, swayTip) {
            const sp = ATLAS.cabelo;
            if (!sp || !atlasImg) return;
            const safeTop = clamp(swayTop, -5.4, 5.4);
            const safeTip = clamp(swayTip, -8.0, 8.0);
            const sliceH = 8;
            const anchorY = 48;

            for (let sy = 0; sy < sp.h; sy += sliceH) {
                const sh = Math.min(sliceH, sp.h - sy);
                const worldY = sp.oy + sy;
                let dx = 0;
                if (worldY > anchorY) {
                    const t = clamp((worldY - anchorY) / (445 - anchorY), 0, 1);
                    const wMid = t * t * (1 - 0.35 * t);
                    const wTip = Math.pow(t, 1.9);
                    dx = safeTop * wMid * 0.65 + safeTip * wTip * 0.85;
                }
                targetCtx.drawImage(atlasImg, sp.x, sp.y + sy, sp.w, sh, sp.ox + dx, worldY, sp.w, sh);
            }
        }

        function drawAmbientAura(targetCtx, w, h, glowAlpha) {
            const r = Math.round(ambientColor.r);
            const g = Math.round(ambientColor.g);
            const b = Math.round(ambientColor.b);
            const cx = w * 0.5;
            const cy = h * (compactMode ? 0.5 : 0.40);
            const rad = compactMode ? w * 0.52 : 195;
            const grad = targetCtx.createRadialGradient(cx, cy, 12, cx, cy, rad);
            grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(glowAlpha * 0.66).toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${(glowAlpha * 0.20).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
            targetCtx.fillStyle = grad;
            targetCtx.fillRect(0, 0, w, h);
        }

        function drawEyesLive(targetCtx) {
            const gx = reducedMotion ? 0 : sGazeX.value;
            const gy = reducedMotion ? 0 : sGazeY.value;

            const eyes = [
                { key: 'irisEsq', clip: EYE_CLIP_LEFT, cx: 116.4, cy: 210.4, topY: 196, botY: 224 },
                { key: 'irisDir', clip: EYE_CLIP_RIGHT, cx: 201.0, cy: 203.8, topY: 188, botY: 220 }
            ];
            for (let i = 0; i < eyes.length; i++) {
                const e = eyes[i];
                targetCtx.save();
                tracePolygon(targetCtx, e.clip);
                targetCtx.clip();
                drawSprite(targetCtx, e.key, gx, gy);

                // Brilho ocular secundário sutil acompanhando o olhar (gloss 3D)
                if (!reducedMotion) {
                    targetCtx.fillStyle = 'rgba(230, 252, 255, 0.34)';
                    targetCtx.beginPath();
                    targetCtx.arc(e.cx + gx * 0.85 + 4.4, e.cy + gy * 0.85 + 3.8, 1.45, 0, Math.PI * 2);
                    targetCtx.fill();
                }

                // Sombra suave da pálpebra superior sobre o topo do globo ocular
                const lidShadow = targetCtx.createLinearGradient(0, e.topY, 0, e.topY + 9);
                lidShadow.addColorStop(0, 'rgba(18, 12, 24, 0.38)');
                lidShadow.addColorStop(1, 'rgba(18, 12, 24, 0)');
                targetCtx.fillStyle = lidShadow;
                targetCtx.fillRect(e.clip[0][0] - 4, e.topY - 2, 70, 12);

                // Sutil elevação da pálpebra inferior ao sorrir (Duchenne squint)
                if (!reducedMotion && sSquint.value > 0.06) {
                    const lift = sSquint.value * 3.1;
                    const lowerGrad = targetCtx.createLinearGradient(0, e.botY - lift - 2, 0, e.botY + 2);
                    lowerGrad.addColorStop(0, 'rgba(232, 166, 146, 0)');
                    lowerGrad.addColorStop(0.55, `rgba(226, 158, 138, ${(sSquint.value * 0.52).toFixed(3)})`);
                    lowerGrad.addColorStop(1, `rgba(214, 142, 124, ${(sSquint.value * 0.82).toFixed(3)})`);
                    targetCtx.fillStyle = lowerGrad;
                    targetCtx.fillRect(e.clip[0][0] - 4, e.botY - lift - 2, 70, lift + 5);
                }

                targetCtx.restore();
            }

            if (blinkAmount > 0.01) {
                if (blinkAmount <= 0.55) {
                    targetCtx.globalAlpha = clamp(blinkAmount / 0.55, 0, 1);
                    drawSprite(targetCtx, 'olhosMeio');
                } else {
                    const closedAlpha = clamp((blinkAmount - 0.55) / 0.45, 0, 1);
                    targetCtx.globalAlpha = 1;
                    drawSprite(targetCtx, 'olhosMeio');
                    targetCtx.globalAlpha = closedAlpha;
                    drawSprite(targetCtx, 'olhosFechados');
                }
                targetCtx.globalAlpha = 1;
            }
        }

        function drawEyebrows(targetCtx) {
            const by = reducedMotion ? -0.5 : sBrowY.value;
            const tilt = reducedMotion ? 0.14 : sBrowTilt.value;
            const asym = reducedMotion ? 0 : sBrowAsym.value;

            targetCtx.save();
            targetCtx.translate(BROW_L_PIVOT.x, BROW_L_PIVOT.y + by);
            targetCtx.rotate(((tilt * 3.8) * Math.PI) / 180);
            targetCtx.translate(-BROW_L_PIVOT.x, -BROW_L_PIVOT.y);
            drawSprite(targetCtx, 'sobrancelhaEsq');
            targetCtx.restore();

            targetCtx.save();
            targetCtx.translate(BROW_R_PIVOT.x, BROW_R_PIVOT.y + by - asym);
            targetCtx.rotate(((-tilt * 4.4) * Math.PI) / 180);
            targetCtx.translate(-BROW_R_PIVOT.x, -BROW_R_PIVOT.y);
            drawSprite(targetCtx, 'sobrancelhaDir');
            targetCtx.restore();
        }

        function drawMouth(targetCtx) {
            // Expressão pensativa: lábios levemente entreabertos e sem sorriso
            if (activeGesture === 'pensando' && mouthValue <= 0.04) {
                targetCtx.globalAlpha = 0.86;
                drawSprite(targetCtx, 'bocaMeio');
                targetCtx.globalAlpha = 1;
                return;
            }
            // Em repouso ou entre sílabas: aplica o sorriso acolhedor (desaparece em erro/atenção)
            const smileAlpha = reducedMotion ? 0.94 : clamp(sSmile.value, 0, 1);
            if (mouthValue <= 0.04) {
                if (smileAlpha > 0.02) {
                    targetCtx.globalAlpha = smileAlpha;
                    drawSprite(targetCtx, 'bocaSorriso');
                    targetCtx.globalAlpha = 1;
                }
                return;
            }

            if (mouthValue <= 0.55) {
                const t = clamp(mouthValue / 0.55, 0, 1);
                if (smileAlpha > 0.02 && t < 0.95) {
                    targetCtx.globalAlpha = smileAlpha * (1 - t);
                    drawSprite(targetCtx, 'bocaSorriso');
                }
                targetCtx.globalAlpha = t;
                drawSprite(targetCtx, 'bocaMeio');
            } else {
                const openAlpha = clamp((mouthValue - 0.55) / 0.45, 0, 1);
                targetCtx.globalAlpha = 1 - openAlpha * 0.65;
                drawSprite(targetCtx, 'bocaMeio');
                targetCtx.globalAlpha = openAlpha;
                drawSprite(targetCtx, 'bocaAberta');
            }
            targetCtx.globalAlpha = 1;
        }

        function drawPinGlint(targetCtx) {
            if (reducedMotion || glintProgress < 0 || glintProgress > 1) return;
            targetCtx.save();
            targetCtx.beginPath();
            targetCtx.arc(PIN_CENTER.x, PIN_CENTER.y, PIN_CENTER.r, 0, Math.PI * 2);
            targetCtx.clip();

            const sweep = lerp(-36, 36, glintProgress);
            targetCtx.translate(PIN_CENTER.x + sweep, PIN_CENTER.y);
            targetCtx.rotate(-0.55);
            const g = targetCtx.createLinearGradient(-12, 0, 12, 0);
            const alpha = Math.sin(glintProgress * Math.PI) * 0.72;
            g.addColorStop(0, 'rgba(255, 255, 255, 0)');
            g.addColorStop(0.5, `rgba(230, 250, 255, ${alpha.toFixed(3)})`);
            g.addColorStop(1, 'rgba(255, 255, 255, 0)');
            targetCtx.fillStyle = g;
            targetCtx.fillRect(-14, -34, 28, 68);
            targetCtx.restore();
        }

        function drawHeadsetTelemetry(targetCtx, palette) {
            const pulse = speaking
                ? 0.65 + mouthValue * 0.35
                : 0.34 + 0.22 * (Math.sin(elapsed * 2.1) * 0.5 + 0.5);
            const r = Math.round(ambientColor.r);
            const g = Math.round(ambientColor.g);
            const b = Math.round(ambientColor.b);

            // 1. Anel LED no fone
            targetCtx.save();
            targetCtx.translate(EARCUP_LED.x, EARCUP_LED.y);

            const halo = targetCtx.createRadialGradient(0, 0, 2, 0, 0, 21);
            halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(pulse * 0.56).toFixed(3)})`);
            halo.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${(pulse * 0.18).toFixed(3)})`);
            halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
            targetCtx.fillStyle = halo;
            targetCtx.beginPath();
            targetCtx.arc(0, 0, 21, 0, Math.PI * 2);
            targetCtx.fill();

            targetCtx.strokeStyle = palette.led;
            targetCtx.globalAlpha = clamp(pulse * 0.85, 0.22, 0.95);
            targetCtx.lineWidth = speaking ? 1.85 : 1.35;
            targetCtx.beginPath();
            targetCtx.ellipse(0, 0, 7.2, 10.6, -0.08, 0, Math.PI * 2);
            targetCtx.stroke();

            if (speaking && mouthValue > 0.12) {
                const phase = (elapsed * 2.6) % 1;
                const waveR = 1 + phase * 0.65;
                targetCtx.globalAlpha = (1 - phase) * 0.55;
                targetCtx.lineWidth = 1.1;
                targetCtx.beginPath();
                targetCtx.ellipse(0, 0, 8.2 * waveR, 11.8 * waveR, -0.08, 0, Math.PI * 2);
                targetCtx.stroke();
            }

            targetCtx.globalAlpha = clamp(pulse, 0.3, 1);
            targetCtx.fillStyle = '#e0f2fe';
            targetCtx.beginPath();
            targetCtx.arc(-0.5, -0.5, speaking ? 2.1 : 1.6, 0, Math.PI * 2);
            targetCtx.fill();
            targetCtx.restore();

            // 2. Micro-LED discreto na ponta do microfone (acende apenas enquanto fala!)
            if (speaking && mouthValue > 0.08) {
                const micPower = clamp(0.35 + mouthValue * 0.65, 0, 1);
                targetCtx.save();
                targetCtx.translate(MIC_TIP.x, MIC_TIP.y);
                const mHalo = targetCtx.createRadialGradient(0, 0, 0.5, 0, 0, 9.5);
                mHalo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(micPower * 0.72).toFixed(3)})`);
                mHalo.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${(micPower * 0.22).toFixed(3)})`);
                mHalo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
                targetCtx.fillStyle = mHalo;
                targetCtx.beginPath();
                targetCtx.arc(0, 0, 9.5, 0, Math.PI * 2);
                targetCtx.fill();

                targetCtx.fillStyle = '#e0f2fe';
                targetCtx.globalAlpha = micPower;
                targetCtx.beginPath();
                targetCtx.arc(0, 0, 1.65, 0, Math.PI * 2);
                targetCtx.fill();
                targetCtx.restore();
            }
        }

        function drawPuppetLayers(targetCtx, palette) {
            const bobY = reducedMotion ? 0 : sTorsoBobY.value;
            const torsoTilt = reducedMotion ? 0 : sTorsoTilt.value;
            const torsoScale = reducedMotion ? 1 : sTorsoScale.value;
            const headX = reducedMotion ? 0 : sHeadX.value;
            const headY = reducedMotion ? 0 : sHeadY.value;
            const headRot = reducedMotion ? 0 : sHeadRot.value;

            targetCtx.save();
            if (compactMode) {
                targetCtx.translate(110, 118);
                targetCtx.scale(0.68, 0.68);
                targetCtx.translate(-174, -198);
            } else {
                targetCtx.translate(PAD_X, PAD_TOP);
            }

            targetCtx.translate(BODY_ANCHOR.x, BODY_ANCHOR.y + bobY);
            if (!reducedMotion) {
                targetCtx.rotate((torsoTilt * Math.PI) / 180);
                targetCtx.scale(torsoScale, 1 + (torsoScale - 1) * 1.15);
            }
            targetCtx.translate(-BODY_ANCHOR.x, -BODY_ANCHOR.y);

            // 1. Rabo de cavalo atrás do ombro/orelha com malha ondulada S-curve
            targetCtx.save();
            targetCtx.translate(HEAD_PIVOT.x + headX * 0.65, HEAD_PIVOT.y + headY * 0.55);
            if (!reducedMotion) {
                targetCtx.rotate(((headRot * 0.55) * Math.PI) / 180);
            }
            targetCtx.translate(-HEAD_PIVOT.x, -HEAD_PIVOT.y);
            if (reducedMotion) {
                drawSprite(targetCtx, 'cabelo');
            } else {
                drawPonytailMesh(targetCtx, sHairTop.value, sHairTip.value);
            }
            targetCtx.restore();

            // 2. Tronco + pescoço estendido + blazer + broche "A"
            drawSprite(targetCtx, 'torso');
            drawPinGlint(targetCtx);

            // 3. Mão direita articulada + máscara de punho (mantém o pulso encaixado na manga!)
            if (!compactMode) {
                targetCtx.save();
                targetCtx.translate(HAND_PIVOT.x, HAND_PIVOT.y + (reducedMotion ? 0 : sHandLift.value));
                if (!reducedMotion) {
                    targetCtx.rotate((sHandAngle.value * Math.PI) / 180);
                }
                targetCtx.translate(-HAND_PIVOT.x, -HAND_PIVOT.y);
                drawSprite(targetCtx, 'mao');
                targetCtx.restore();

                drawSprite(targetCtx, 'punho');
            }

            // 4. Cabeça desacoplada sobre o cilindro do pescoço
            targetCtx.save();
            targetCtx.translate(HEAD_PIVOT.x + headX, HEAD_PIVOT.y + headY);
            if (!reducedMotion) {
                targetCtx.rotate((headRot * Math.PI) / 180);
            }
            targetCtx.translate(-HEAD_PIVOT.x, -HEAD_PIVOT.y);

            drawSprite(targetCtx, 'cabeca');
            drawEyesLive(targetCtx);
            drawEyebrows(targetCtx);
            drawMouth(targetCtx);

            // Mecha frontal esquerda acoplada à cabeça
            targetCtx.save();
            targetCtx.translate(CURL_PIVOT.x, CURL_PIVOT.y);
            if (!reducedMotion) {
                targetCtx.rotate((sCurl.value * Math.PI) / 180);
            }
            targetCtx.translate(-CURL_PIVOT.x, -CURL_PIVOT.y);
            drawSprite(targetCtx, 'mecha');
            targetCtx.restore();

            drawHeadsetTelemetry(targetCtx, palette);

            targetCtx.restore();
            targetCtx.restore();
        }

        /**
         * Rim light direcional verdadeiro (2.5px apenas no contorno externo da silhueta),
         * preservando o preto profundo do blazer sem lavar a frente da roupa!
         */
        function drawDirectionalRim(logicalW, logicalH, palette) {
            if (!bufCanvas || !rimCanvas || !rimCtx) return;
            const rimAlpha = (palette.rim || 0.45) * (speaking ? 1.0 : 0.58);
            const r = Math.round(ambientColor.r);
            const g = Math.round(ambientColor.g);
            const b = Math.round(ambientColor.b);
            const pw = rimCanvas.width;
            const ph = rimCanvas.height;

            rimCtx.save();
            rimCtx.setTransform(1, 0, 0, 1, 0, 0);
            rimCtx.globalCompositeOperation = 'source-over';
            rimCtx.clearRect(0, 0, pw, ph);

            // Copia a silhueta exata da Athina
            rimCtx.drawImage(bufCanvas, 0, 0);

            // Preenche a silhueta com a cor de luz ambiente (degradê desaparecendo suavemente nos braços inferiores)
            rimCtx.globalCompositeOperation = 'source-in';
            const fillGrad = rimCtx.createLinearGradient(0, 0, 0, ph);
            fillGrad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${rimAlpha.toFixed(3)})`);
            fillGrad.addColorStop(0.72, `rgba(${r}, ${g}, ${b}, ${(rimAlpha * 0.72).toFixed(3)})`);
            fillGrad.addColorStop(0.88, `rgba(${r}, ${g}, ${b}, 0)`);
            fillGrad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
            rimCtx.fillStyle = fillGrad;
            rimCtx.fillRect(0, 0, pw, ph);

            // Recorta o miolo deslocando a própria silhueta ~2.6px para dentro -> sobra APENAS o filete de 2.6px na borda!
            rimCtx.globalCompositeOperation = 'destination-out';
            rimCtx.drawImage(bufCanvas, -2.5 * dpr, 2.2 * dpr);
            rimCtx.restore();

            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalCompositeOperation = 'screen';
            ctx.drawImage(rimCanvas, 0, 0);
            ctx.restore();
        }

        function drawFrame() {
            if (!ctx || !ready || !atlasImg) return;
            const logicalW = compactMode ? 220 : LOGICAL_W;
            const logicalH = compactMode ? 220 : LOGICAL_H;
            const palette = TONE_PALETTES[currentTone] || TONE_PALETTES.neutro;
            const glowVal = reducedMotion ? (platform === 'Apple' ? 0.12 : 0.16) : sGlow.value;

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, logicalW, logicalH);

            drawAmbientAura(ctx, logicalW, logicalH, glowVal);

            if (bufCanvas && bufCtx) {
                bufCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                bufCtx.clearRect(0, 0, logicalW, logicalH);
                drawPuppetLayers(bufCtx, palette);

                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.drawImage(bufCanvas, 0, 0);
                ctx.restore();

                drawDirectionalRim(logicalW, logicalH, palette);
            } else {
                drawPuppetLayers(ctx, palette);
            }
        }

        function tick(now) {
            if (document.hidden || !inViewport || !ready) {
                rafId = null;
                return;
            }
            const rawDt = lastTime ? (now - lastTime) / 1000 : 1 / 60;
            lastTime = now;
            const dt = clamp(rawDt, 0.001, 0.05);
            elapsed += dt;

            updateBlink(dt);
            updateLips(dt);
            updatePhysics(dt);
            drawFrame();

            rafId = requestAnimationFrame(tick);
        }

        function startLoop() {
            if (!ready || document.hidden || !inViewport || rafId !== null) return;
            lastTime = 0;
            rafId = requestAnimationFrame(tick);
        }

        function stopLoop() {
            if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
        }

        function prepararBalao(texto, tom = 'info') {
            if (!texto || !bubble || !speechEl) return;
            speechEl.textContent = texto;
            setMascotToneClass(TONE_PALETTES[tom] ? tom : 'info');
            bubble.classList.add('visivel');
            clearTimeout(bubbleHideTimer);
            bubbleHideTimer = setTimeout(() => {
                bubble.classList.remove('visivel');
                lastPriority = 0;
            }, 9000);
        }

        function pensar(duracaoSeg = 1.25) {
            triggerGesture('pensando', 'pensando');
            if (reducedMotion) return;
            gestureDuration = clamp(Number(duracaoSeg) || 1.25, 0.6, 3.0);
            lookTargetX = 0.62;
            lookTargetY = -0.52;
            focusLockTimer = gestureDuration;
        }

        function celebrar(opcoes = {}) {
            if (reducedMotion) return;
            const layer = document.getElementById('athinaParticulas') || mascot.querySelector('.athina-particulas');
            if (!layer) return;
            const quantidade = clamp(Number(opcoes.quantidade) || 18, 6, 30);
            const intensidade = clamp(Number(opcoes.intensidade) || 1, 0.55, 1.45);
            const cores = Array.isArray(opcoes.cores) && opcoes.cores.length
                ? opcoes.cores
                : ['#34d399', '#22d3ee', '#fbbf24', '#a7f3d0', '#ffffff', '#60a5fa'];

            for (let i = 0; i < quantidade; i++) {
                const p = document.createElement('span');
                p.className = 'athina-particula';
                const angulo = ((-158 + Math.random() * 136) * Math.PI) / 180;
                const distancia = (42 + Math.random() * 88) * intensidade;
                p.style.setProperty('--px', `${(Math.cos(angulo) * distancia).toFixed(1)}px`);
                p.style.setProperty('--py', `${(Math.sin(angulo) * distancia).toFixed(1)}px`);
                p.style.setProperty('--rot', `${(Math.random() * 420 - 210).toFixed(0)}deg`);
                p.style.setProperty('--dur', `${(650 + Math.random() * 650).toFixed(0)}ms`);
                p.style.setProperty('--delay', `${(Math.random() * 140).toFixed(0)}ms`);
                p.style.setProperty('--size', `${(4 + Math.random() * 5).toFixed(1)}px`);
                p.style.setProperty('--cor', cores[Math.floor(Math.random() * cores.length)]);
                p.style.setProperty('--escala', `${(0.85 + Math.random() * 0.65).toFixed(2)}`);
                p.style.left = `${(42 + Math.random() * 26).toFixed(1)}%`;
                p.style.top = `${(26 + Math.random() * 30).toFixed(1)}%`;
                layer.appendChild(p);
                setTimeout(() => p.remove(), 1650);
            }
        }

        function falar(texto, opcoes = {}) {
            if (!texto) return;
            const agora = performance.now();
            const manterBalao = Boolean(opcoes.manterBalao);
            const tom = opcoes.tom || 'neutro';
            const gesto =
                opcoes.gesto ||
                (tom === 'sucesso'
                    ? 'sucesso'
                    : tom === 'erro'
                      ? 'erro'
                      : tom === 'atencao'
                        ? 'atencao'
                        : tom === 'saudacao'
                          ? 'saudacao'
                          : 'explicando');
            const duracao =
                typeof opcoes.duracao === 'number'
                    ? opcoes.duracao
                    : clamp(1900 + String(texto).length * 46, 2500, 5000);
            const prioridade = typeof opcoes.prioridade === 'number' ? opcoes.prioridade : 1;

            if (!manterBalao && prioridade < lastPriority && agora - lastBubbleTime < 950) {
                return;
            }
            lastBubbleTime = agora;
            lastPriority = prioridade;

            speechEl.textContent = texto;
            setMascotToneClass(tom);

            if (!manterBalao) {
                bubble.classList.remove('visivel');
                void bubble.offsetWidth;
                bubble.classList.add('visivel');
            } else {
                bubble.classList.add('visivel');
            }

            clearTimeout(bubbleHideTimer);
            bubbleHideTimer = setTimeout(() => {
                bubble.classList.remove('visivel');
                lastPriority = 0;
                // Após o alerta/erro sumir, volta suavemente ao semblante acolhedor
                if (currentTone === 'erro' || currentTone === 'atencao') {
                    currentTone = 'neutro';
                    setMascotToneClass('neutro');
                }
            }, duracao);

            triggerGesture(gesto, tom);

            if (!reducedMotion) {
                lipTimeline = buildLipTimeline(texto);
                lipCursor = 0;
                lipElapsed = 0;
                speechTimer = lipTimeline.reduce((acc, f) => acc + f.dur, 0) + 0.08;
                speaking = true;
                mascot.classList.add('falando');
            }
        }

        function reagir(gesto = 'pronta', tom = currentTone) {
            triggerGesture(gesto, tom);
        }

        function olharPara(alvo, duracaoSeg = 1.8) {
            if (!alvo || reducedMotion) return;
            const rect = mascot.getBoundingClientRect();
            if (!rect.width) return;
            const mx = rect.left + rect.width * 0.5;
            const my = rect.top + rect.height * 0.42;
            let tx = mx;
            let ty = my;
            if (typeof alvo.getBoundingClientRect === 'function') {
                const ar = alvo.getBoundingClientRect();
                tx = ar.left + ar.width * 0.5;
                ty = ar.top + ar.height * 0.5;
            } else if (typeof alvo.x === 'number' && typeof alvo.y === 'number') {
                tx = alvo.x;
                ty = alvo.y;
            }
            lookTargetX = clamp((tx - mx) / 420, -1, 1);
            lookTargetY = clamp((ty - my) / 420, -1, 1);
            focusLockTimer = duracaoSeg;
        }

        function definirPlataforma(novaPlataforma) {
            platform = novaPlataforma === 'Apple' ? 'Apple' : 'Android';
            mascot.dataset.plataforma = platform.toLowerCase();
        }

        function definirContexto(fn) {
            contextTipFn = typeof fn === 'function' ? fn : null;
        }

        let pointerRaf = false;
        let pendingPtr = null;
        window.addEventListener(
            'pointermove',
            (e) => {
                if (reducedMotion || document.hidden || !inViewport || focusLockTimer > 0) return;
                pendingPtr = { x: e.clientX, y: e.clientY };
                if (pointerRaf) return;
                pointerRaf = true;
                requestAnimationFrame(() => {
                    pointerRaf = false;
                    if (!pendingPtr) return;
                    const rect = mascot.getBoundingClientRect();
                    if (!rect.width) return;
                    const mx = rect.left + rect.width * 0.5;
                    const my = rect.top + rect.height * 0.42;
                    lookTargetX = clamp((pendingPtr.x - mx) / 520, -1, 1);
                    lookTargetY = clamp((pendingPtr.y - my) / 520, -1, 1);
                });
            },
            { passive: true }
        );

        // Clique na Athina: dica contextual (clique direto sempre tem prioridade máxima)
        if (triggerBtn) {
            triggerBtn.addEventListener('click', () => {
                const tip = contextTipFn ? contextTipFn() : null;
                if (tip && tip.texto) {
                    falar(tip.texto, {
                        tom: tip.tom || 'info',
                        gesto: tip.gesto || 'saudacao',
                        duracao: 4400,
                        prioridade: 4
                    });
                } else {
                    falar('Preencha preço e entrada que eu simulo na hora!', {
                        tom: 'saudacao',
                        gesto: 'saudacao',
                        duracao: 3600,
                        prioridade: 4
                    });
                }
            });
            triggerBtn.addEventListener('pointerenter', () => {
                hoveringMascot = true;
                if (reducedMotion) return;
                lookTargetX = 0;
                lookTargetY = -0.15;
                focusLockTimer = 1.1;
                sHairTop.velocity += 10;
                sCurl.velocity -= 14;
                sHandLift.velocity -= 18;
                sHandAngle.velocity -= 20;
                sBrowY.velocity -= 14;
                brilharBroche();
            });
            triggerBtn.addEventListener('pointerleave', () => {
                hoveringMascot = false;
            });
        }

        if (motionQuery) {
            const onMotionChange = (ev) => {
                reducedMotion = ev.matches;
                if (reducedMotion) {
                    speaking = false;
                    blinkActive = false;
                    blinkAmount = 0;
                    mouthValue = 0;
                    mascot.classList.remove('falando');
                    drawFrame();
                } else {
                    startLoop();
                }
            };
            if (typeof motionQuery.addEventListener === 'function') {
                motionQuery.addEventListener('change', onMotionChange);
            } else if (typeof motionQuery.addListener === 'function') {
                motionQuery.addListener(onMotionChange);
            }
        }

        if (compactQuery) {
            const onCompactChange = (ev) => {
                compactMode = ev.matches;
                resizeCanvas();
                if (ready) drawFrame();
            };
            if (typeof compactQuery.addEventListener === 'function') {
                compactQuery.addEventListener('change', onCompactChange);
            } else if (typeof compactQuery.addListener === 'function') {
                compactQuery.addListener(onCompactChange);
            }
        }

        if (typeof window.IntersectionObserver === 'function') {
            const observer = new window.IntersectionObserver(
                (entries) => {
                    if (!entries || !entries.length) return;
                    inViewport = Boolean(entries[0].isIntersecting);
                    if (inViewport) {
                        startLoop();
                    } else {
                        stopLoop();
                    }
                },
                { threshold: 0.02 }
            );
            observer.observe(mascot);
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                stopLoop();
            } else {
                startLoop();
            }
        });

        window.addEventListener('resize', resizeCanvas, { passive: true });

        if (setupCanvas()) {
            loadImage(ATLAS_SRC)
                .then((img) => {
                    atlasImg = img;
                    ready = true;
                    mascot.classList.add('athina-canvas-pronta');
                    drawFrame();
                    startLoop();
                })
                .catch(() => {
                    mascot.classList.remove('athina-canvas-pronta');
                });
        }

        return {
            falar,
            prepararBalao,
            pensar,
            celebrar,
            reagir,
            olharPara,
            definirPlataforma,
            definirContexto,
            piscar: (dupla = false) => startBlink(dupla),
            brilharBroche,
            estado: () => ({
                pronto: ready,
                emTela: inViewport,
                modoCompacto: compactMode,
                falando: speaking,
                tom: currentTone,
                gesto: activeGesture,
                sorriso: Number(sSmile.value.toFixed(2)),
                piscando: blinkAmount > 0.2,
                boca: Number(mouthValue.toFixed(2)),
                olhar: { x: Number(sGazeX.value.toFixed(2)), y: Number(sGazeY.value.toFixed(2)) },
                cabeca: {
                    x: Number(sHeadX.value.toFixed(2)),
                    y: Number(sHeadY.value.toFixed(2)),
                    rot: Number(sHeadRot.value.toFixed(2))
                },
                sobrancelhaY: Number(sBrowY.value.toFixed(2)),
                maoAngulo: Number(sHandAngle.value.toFixed(2)),
                maoLift: Number(sHandLift.value.toFixed(2)),
                cabeloTopo: Number(sHairTop.value.toFixed(2)),
                cabeloPonta: Number(sHairTip.value.toFixed(2)),
                movimentoReduzido: reducedMotion,
                plataforma: platform
            })
        };
    }

    document.addEventListener('DOMContentLoaded', () => {
        window.Athina = createAthinaController();
    });
})();
