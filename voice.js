/**
 * Athina Voice — conector opcional ao Agent-Athina (Gemini TTS 3.8 Flash-Lite).
 *
 * - Fala com o backend Agent-Athina via Socket.IO (eventos generate-tts-audio /
 *   tts-audio-generated), o mesmo contrato do painel de atendimento.
 * - Também aceita um endpoint HTTP que devolva áudio (blob) ou JSON com base64.
 * - Sincroniza o lip-sync da personagem com o início real do áudio.
 * - Usa Web Speech API (pt-BR) como reserva quando o servidor não responde.
 */
(function () {
    'use strict';

    const STORAGE = {
        enabled: 'athina_voz_ativa',
        endpoint: 'athina_voz_url',
        token: 'athina_admin_token',
        voice: 'athina_voz_modelo',
        style: 'athina_voz_estilo',
        fallback: 'athina_voz_fallback'
    };

    const DEFAULTS = {
        endpoint: 'http://127.0.0.1:3001',
        voice: 'gemini_fola',
        style: 'natural, claro, acolhedor e sorridente'
    };

    const TONE_STYLES = {
        saudacao: 'alegre, acolhedora e sorridente',
        sucesso: 'animada, comemorando com entusiasmo',
        info: 'clara, didática e acolhedora',
        neutro: 'natural, clara e tranquila',
        atencao: 'atenciosa, calma e gentil',
        erro: 'preocupada, gentil e cuidadosa',
        pensando: 'pensativa, curiosa e tranquila'
    };

    function safeGet(key) {
        try {
            return window.localStorage ? window.localStorage.getItem(key) : null;
        } catch (_) {
            return null;
        }
    }

    function safeSet(key, value) {
        try {
            if (window.localStorage) window.localStorage.setItem(key, String(value));
        } catch (_) {
            /* armazenamento indisponível */
        }
    }

    function loadConfig() {
        return {
            enabled: safeGet(STORAGE.enabled) === '1',
            endpoint: (safeGet(STORAGE.endpoint) || DEFAULTS.endpoint).trim(),
            token: (safeGet(STORAGE.token) || '').trim(),
            voice: safeGet(STORAGE.voice) || DEFAULTS.voice,
            style: safeGet(STORAGE.style) || DEFAULTS.style,
            fallback: safeGet(STORAGE.fallback) !== '0'
        };
    }

    let config = loadConfig();
    let enabled = config.enabled;
    let voiceAudioUnlocked = !(
        typeof navigator !== 'undefined' &&
        navigator.userActivation &&
        navigator.userActivation.hasBeenActive === false
    );

    // ── Elementos de UI ──────────────────────────────────────────────────────
    const ui = {};
    let painelAberto = false;

    // ── Estado de síntese/reprodução ─────────────────────────────────────────
    const cacheAudio = new Map();
    const fontesMemoria = new WeakMap();
    const MAX_CACHE = 32;
    const clipesEstaticos = new Map();
    const IDB_NAME = 'athina-voz-cache';
    const IDB_STORE = 'clipes';
    const IDB_MAX = 80;
    let manifestoPromise = null;
    let idbPromise = null;
    let idbDisponivel = typeof indexedDB !== 'undefined';
    let socket = null;
    let socketEndpoint = '';
    let socketReady = null;
    let pendingRequests = new Map();
    let requestSeq = 0;
    let falaToken = 0;
    let audioAtual = null;
    let urlAtual = null;
    let statusAtual = { texto: 'Desconectada', tipo: 'info' };
    let usandoFallback = false;

    function definirStatus(texto, tipo = 'info') {
        statusAtual = { texto, tipo };
        if (!ui.status) return;
        ui.status.textContent = texto;
        ui.status.style.color =
            tipo === 'ok' ? '#047857' : tipo === 'warn' ? '#b45309' : tipo === 'err' ? '#e11d48' : '#64748b';
    }

    function atualizarBotaoVoz() {
        if (!ui.btnVoz) return;
        ui.btnVoz.classList.toggle('voz-ativa', enabled);
        ui.btnVoz.setAttribute('aria-pressed', String(enabled));
        ui.btnVoz.title = enabled ? 'Desativar voz da Athina' : 'Ativar voz da Athina (Gemini TTS)';
        if (ui.dot) {
            ui.dot.style.backgroundColor = enabled ? (usandoFallback ? '#f59e0b' : '#10b981') : '#cbd5e1';
            ui.dot.style.boxShadow = enabled ? '0 0 0 3px rgba(16,185,129,.16)' : 'none';
        }
    }

    // ── Web Speech API (fallback opcional) ───────────────────────────────────
    function falarNavegador(texto) {
        if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return false;
        const limpo = String(texto || '')
            .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        if (!limpo) return false;

        try {
            const utter = new SpeechSynthesisUtterance(limpo);
            utter.lang = 'pt-BR';
            utter.rate = 1.03;
            utter.pitch = 1.06;
            const vozes = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
            const pt =
                vozes.find((v) => /pt[-_]BR/i.test(v.lang) && /google|natural|neural/i.test(v.name)) ||
                vozes.find((v) => /pt[-_]BR/i.test(v.lang)) ||
                vozes.find((v) => /^pt/i.test(v.lang));
            if (pt) utter.voice = pt;
            window.speechSynthesis.cancel();
            window.speechSynthesis.speak(utter);
            return true;
        } catch (_) {
            return false;
        }
    }

    function pararReproducao() {
        if (audioAtual) {
            try {
                audioAtual.onplaying = null;
                audioAtual.onended = null;
                audioAtual.onerror = null;
                audioAtual.pause();
                audioAtual.src = '';
            } catch (_) {
                /* noop */
            }
            audioAtual = null;
        }
        if (urlAtual) {
            try {
                URL.revokeObjectURL(urlAtual);
            } catch (_) {
                /* noop */
            }
            urlAtual = null;
        }
        if ('speechSynthesis' in window) {
            try {
                window.speechSynthesis.cancel();
            } catch (_) {
                /* noop */
            }
        }
    }

    // ── Catálogo de vozes salvas no projeto (audio/vozes/manifest.json) ────
    function carregarManifestoVozes() {
        if (typeof fetch !== 'function') return Promise.resolve();
        return fetch('audio/vozes/manifest.json?v=1', { cache: 'force-cache' })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!data || !Array.isArray(data.clipes)) return;
                data.clipes.forEach((c) => {
                    if (!c || !c.texto || !c.voz || !c.estilo || !c.arquivo) return;
                    clipesEstaticos.set(`${c.voz}|${c.estilo}|${c.texto}`, c.arquivo);
                });
                atualizarInfoClipes();
            })
            .catch(() => {
                /* catálogo opcional (ex.: aberto via file://) */
            });
    }

    function atualizarInfoClipes() {
        const el = document.getElementById('vozInfoClipes');
        if (!el) return;
        const total = clipesEstaticos.size;
        el.textContent = total
            ? `${total} vozes fixas salvas no projeto • geradas ficam em cache local`
            : 'As falas geradas ficam em cache local neste navegador';
    }

    // ── Cache persistente (IndexedDB) para falas geradas sob demanda ────────
    function abrirIdb() {
        if (!idbDisponivel || typeof indexedDB === 'undefined') {
            idbDisponivel = false;
            return Promise.resolve(null);
        }
        if (idbPromise) return idbPromise;
        idbPromise = new Promise((resolve) => {
            try {
                const req = indexedDB.open(IDB_NAME, 1);
                req.onupgradeneeded = () => {
                    const db = req.result;
                    if (!db.objectStoreNames.contains(IDB_STORE)) {
                        const store = db.createObjectStore(IDB_STORE, { keyPath: 'chave' });
                        store.createIndex('criadoEm', 'criadoEm');
                    }
                };
                req.onsuccess = () => resolve(req.result);
                req.onerror = () => {
                    idbDisponivel = false;
                    resolve(null);
                };
                req.onblocked = () => {
                    idbDisponivel = false;
                    resolve(null);
                };
            } catch (_) {
                idbDisponivel = false;
                resolve(null);
            }
        });
        return idbPromise;
    }

    function buscarIdb(chave) {
        return abrirIdb()
            .then((db) => {
                if (!db) return null;
                return new Promise((resolve) => {
                    try {
                        const tx = db.transaction(IDB_STORE, 'readonly');
                        const req = tx.objectStore(IDB_STORE).get(chave);
                        req.onsuccess = () => {
                            const dado = req.result;
                            resolve(dado && dado.blob instanceof Blob ? dado.blob : null);
                        };
                        req.onerror = () => resolve(null);
                    } catch (_) {
                        resolve(null);
                    }
                });
            })
            .catch(() => null);
    }

    function purgarIdb(db) {
        try {
            const tx = db.transaction(IDB_STORE, 'readwrite');
            const store = tx.objectStore(IDB_STORE);
            const reqCount = store.count();
            reqCount.onsuccess = () => {
                let excesso = reqCount.result - IDB_MAX;
                if (excesso <= 0) return;
                const idx = store.index('criadoEm');
                const cursorReq = idx.openCursor();
                cursorReq.onsuccess = () => {
                    const cursor = cursorReq.result;
                    if (!cursor || excesso <= 0) return;
                    cursor.delete();
                    excesso -= 1;
                    cursor.continue();
                };
            };
        } catch (_) {
            /* noop */
        }
    }

    function salvarIdb(chave, blob) {
        return abrirIdb()
            .then((db) => {
                if (!db) return;
                try {
                    const tx = db.transaction(IDB_STORE, 'readwrite');
                    const store = tx.objectStore(IDB_STORE);
                    store.put({ chave, blob, criadoEm: Date.now() });
                    tx.oncomplete = () => purgarIdb(db);
                    tx.onerror = () => {};
                } catch (_) {
                    /* noop */
                }
            })
            .catch(() => {});
    }

    function guardarMemoria(chave, blob, fonte = 'api') {
        if (cacheAudio.size >= MAX_CACHE && !cacheAudio.has(chave)) {
            cacheAudio.delete(cacheAudio.keys().next().value);
        }
        cacheAudio.delete(chave);
        cacheAudio.set(chave, blob);
        try {
            fontesMemoria.set(blob, fonte);
        } catch (_) {
            /* noop */
        }
    }

    // ── Helpers de áudio ─────────────────────────────────────────────────────
    function base64ParaBlob(base64, mime = 'audio/ogg') {
        const bin = atob(String(base64 || '').replace(/\s+/g, ''));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Blob([bytes], { type: mime });
    }

    function blobParaBase64(blob) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const result = String(reader.result || '');
                resolve(result.includes(',') ? result.slice(result.indexOf(',') + 1) : result);
            };
            reader.onerror = () => reject(new Error('Falha ao ler áudio'));
            reader.readAsDataURL(blob);
        });
    }

    // ── Socket.IO (protocolo Engine.IO v4 mínimo, sem dependências) ──────────
    function montarSocketUrl(endpoint) {
        const u = new URL(endpoint, window.location.href);
        const proto = u.protocol === 'https:' ? 'wss:' : 'ws:';
        let path = u.pathname.replace(/\/+$/, '');
        path = path.replace(/\/socket\.io$/i, '');
        return `${proto}//${u.host}${path}/socket.io/?EIO=4&transport=websocket`;
    }

    function endpointHttpTts(endpoint) {
        try {
            const path = new URL(endpoint, window.location.href).pathname.toLowerCase();
            return /\/tts(\/audio)?$/.test(path) || /\/api\/tts/.test(path);
        } catch (_) {
            return false;
        }
    }

    function rejeitarPendentesDoSocket(ws, erro) {
        for (const [id, req] of pendingRequests) {
            if (req.ws !== ws) continue;
            clearTimeout(req.timer);
            pendingRequests.delete(id);
            req.reject(erro);
        }
    }

    function fecharSocket() {
        if (socket) {
            try {
                socket.close();
            } catch (_) {
                /* noop */
            }
        }
        socket = null;
        socketEndpoint = '';
        socketReady = null;
    }

    function conectarSocket() {
        const endpoint = config.endpoint;
        if (!endpoint) return Promise.reject(new Error('URL do Agent-Athina não configurada'));
        if (!config.token) return Promise.reject(new Error('Token administrativo não informado'));

        if (socket && socket.readyState === WebSocket.OPEN && socketEndpoint === endpoint) {
            return Promise.resolve(socket);
        }
        if (socketReady && socketEndpoint === endpoint) return socketReady;

        fecharSocket();
        socketEndpoint = endpoint;
        definirStatus('Conectando à voz...', 'info');

        const promise = new Promise((resolve, reject) => {
            let settled = false;
            let ws;
            try {
                ws = new WebSocket(montarSocketUrl(endpoint));
            } catch (err) {
                reject(new Error('URL de voz inválida'));
                return;
            }
            socket = ws;

            const timeout = setTimeout(() => {
                falhar(new Error('Tempo esgotado ao conectar a voz'));
            }, 6500);

            function falhar(err) {
                if (settled) return;
                settled = true;
                clearTimeout(timeout);
                if (socket === ws) {
                    socket = null;
                    socketReady = null;
                    socketEndpoint = '';
                }
                try {
                    ws.close();
                } catch (_) {
                    /* noop */
                }
                reject(err);
            }

            ws.onmessage = (event) => {
                const pacotes = String(event.data || '').split('\x1e');
                for (const pacote of pacotes) {
                    if (!pacote) continue;

                    // Engine.IO open → Socket.IO connect com auth
                    if (pacote.charAt(0) === '0') {
                        try {
                            ws.send('40' + JSON.stringify({ token: config.token }));
                        } catch (_) {
                            falhar(new Error('Não foi possível autenticar a voz'));
                        }
                        continue;
                    }
                    if (pacote === '2') {
                        try {
                            ws.send('3');
                        } catch (_) {
                            /* noop */
                        }
                        continue;
                    }
                    if (pacote.startsWith('44')) {
                        falhar(new Error('Token recusado pelo Agent-Athina'));
                        continue;
                    }
                    if (pacote.startsWith('40')) {
                        if (!settled) {
                            settled = true;
                            clearTimeout(timeout);
                            usandoFallback = false;
                            definirStatus('Gemini TTS conectado', 'ok');
                            atualizarBotaoVoz();
                            resolve(ws);
                        }
                        continue;
                    }
                    if (pacote.startsWith('41')) {
                        falhar(new Error('Conexão de voz encerrada'));
                        continue;
                    }
                    if (pacote.startsWith('42') && pacote.startsWith('42["tts-audio-')) {
                        let evento;
                        let dados;
                        try {
                            [evento, dados] = JSON.parse(pacote.slice(2));
                        } catch (_) {
                            continue;
                        }
                        const requestId = dados && dados.requestId;
                        const req = requestId ? pendingRequests.get(requestId) : null;
                        if (!req) continue;
                        clearTimeout(req.timer);
                        pendingRequests.delete(requestId);
                        if (evento === 'tts-audio-generated' && dados && dados.base64) {
                            req.resolve({
                                base64: dados.base64,
                                mime: 'audio/ogg',
                                provider: dados.provider,
                                voiceUsed: dados.voiceUsed
                            });
                        } else {
                            req.reject(new Error((dados && dados.message) || 'Falha na síntese de voz'));
                        }
                    }
                }
            };

            ws.onerror = () => {
                falhar(new Error('Agent-Athina indisponível'));
            };

            ws.onclose = () => {
                rejeitarPendentesDoSocket(ws, new Error('Conexão de voz encerrada'));
                if (settled) {
                    if (socket === ws) {
                        socket = null;
                        socketReady = null;
                        socketEndpoint = '';
                        if (enabled) {
                            definirStatus('Voz desconectada — tentando ao falar', 'warn');
                            atualizarBotaoVoz();
                        }
                    }
                } else {
                    falhar(new Error('Não foi possível conectar ao Agent-Athina'));
                }
            };
        });

        socketReady = promise.catch((err) => {
            if (socketEndpoint === endpoint) {
                socketReady = null;
                socket = null;
            }
            throw err;
        });
        return socketReady;
    }

    function pedirTtsSocket(ws, texto, voz, estilo) {
        return new Promise((resolve, reject) => {
            if (!ws || ws.readyState !== WebSocket.OPEN) {
                reject(new Error('Conexão de voz fechada'));
                return;
            }
            const requestId = `calc-${Date.now()}-${++requestSeq}`;
            const timer = setTimeout(() => {
                if (pendingRequests.has(requestId)) {
                    pendingRequests.delete(requestId);
                    reject(new Error('A voz demorou demais para responder'));
                }
            }, 45000);
            pendingRequests.set(requestId, { resolve, reject, timer, ws });
            try {
                ws.send(
                    '42' +
                        JSON.stringify([
                            'generate-tts-audio',
                            { text: texto, voice: voz, style: estilo, requestId }
                        ])
                );
            } catch (err) {
                clearTimeout(timer);
                pendingRequests.delete(requestId);
                reject(err);
            }
        });
    }

    // ── Endpoint HTTP opcional ───────────────────────────────────────────────
    async function pedirTtsHttp(texto, voz, estilo) {
        const headers = { 'Content-Type': 'application/json' };
        if (config.token) {
            headers['X-TTS-Token'] = config.token;
            headers.Authorization = `Bearer ${config.token}`;
        }
        const res = await fetch(config.endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                text: texto,
                voice: voz,
                style: estilo,
                lang: 'pt-BR',
                format: 'ogg',
                speed: 1.0
            })
        });
        if (!res.ok) throw new Error(`Voz respondeu HTTP ${res.status}`);
        const tipo = (res.headers.get('content-type') || '').toLowerCase();
        if (tipo.startsWith('audio/')) {
            const blob = await res.blob();
            return { blob, mime: tipo.split(';')[0] };
        }
        const dados = await res.json();
        const base64 = dados.base64 || dados.audioBase64 || dados.audio || '';
        if (!base64) throw new Error(dados.error || 'Resposta de voz sem áudio');
        return { blob: base64ParaBlob(base64, dados.mime || 'audio/ogg') };
    }

    // ── Síntese com cache ────────────────────────────────────────────────────
    function montarEstilo(tom) {
        const base = String(config.style || DEFAULTS.style).trim();
        const extra = TONE_STYLES[tom] || '';
        return extra ? `${base}, ${extra}`.slice(0, 200) : base.slice(0, 200);
    }

    async function sintetizar(texto, opcoes = {}) {
        const voz = config.voice || DEFAULTS.voice;
        const estilo = montarEstilo(opcoes.tom);
        const chave = `${voz}|${estilo}|${texto}`;

        if (cacheAudio.has(chave)) {
            const emCache = cacheAudio.get(chave);
            guardarMemoria(chave, emCache, fontesMemoria.get(emCache) || 'api');
            return { blob: emCache, fonte: fontesMemoria.get(emCache) || 'api' };
        }

        if (manifestoPromise) {
            try {
                await manifestoPromise;
            } catch (_) {
                /* noop */
            }
        }

        // 1) Vozes fixas salvas no repositório do projeto
        if (clipesEstaticos.has(chave)) {
            try {
                const res = await fetch(clipesEstaticos.get(chave));
                if (res.ok) {
                    const blob = await res.blob();
                    guardarMemoria(chave, blob, 'estatico');
                    return { blob, fonte: 'estatico' };
                }
            } catch (_) {
                /* segue para cache/API */
            }
        }

        // 2) Falas já geradas e guardadas neste navegador (IndexedDB)
        const persistido = await buscarIdb(chave);
        if (persistido) {
            guardarMemoria(chave, persistido, 'idb');
            return { blob: persistido, fonte: 'idb' };
        }

        // 3) Gera agora pelo Agent-Athina e persiste o resultado
        let blob;
        if (endpointHttpTts(config.endpoint)) {
            const result = await pedirTtsHttp(texto, voz, estilo);
            blob = result.blob;
        } else {
            const ws = await conectarSocket();
            const result = await pedirTtsSocket(ws, texto, voz, estilo);
            blob = base64ParaBlob(result.base64, result.mime);
        }

        guardarMemoria(chave, blob, 'api');
        salvarIdb(chave, blob);
        return { blob, fonte: 'api' };
    }

    // ── Reprodução sincronizada com o lip-sync ──────────────────────────────
    function duracaoEstimadaMs(texto) {
        return Math.max(1600, Math.min(9500, 650 + String(texto || '').length * 68));
    }

    function tocarBlob(blob, token, texto, aoIniciar, aoFalhar) {
        if (token !== falaToken) return;
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audio.preload = 'auto';
        audioAtual = audio;
        urlAtual = url;

        let iniciado = false;
        const iniciar = () => {
            if (iniciado || token !== falaToken) return;
            iniciado = true;
            const dur = Number.isFinite(audio.duration) && audio.duration > 0
                ? audio.duration * 1000
                : duracaoEstimadaMs(texto);
            aoIniciar(dur);
        };

        const limpar = () => {
            try {
                URL.revokeObjectURL(url);
            } catch (_) {
                /* noop */
            }
            if (urlAtual === url) urlAtual = null;
            if (audioAtual === audio) audioAtual = null;
        };

        audio.onplaying = iniciar;
        audio.onended = limpar;
        audio.onerror = () => {
            limpar();
            if (token === falaToken) aoFalhar(new Error('Falha ao reproduzir áudio da voz'));
        };

        audio.play().then(
            () => {
                if (token !== falaToken) {
                    try {
                        audio.pause();
                    } catch (_) {
                        /* noop */
                    }
                    return;
                }
                iniciar();
            },
            (err) => {
                limpar();
                if (token === falaToken) aoFalhar(err || new Error('Reprodução bloqueada'));
            }
        );
    }

    function iniciarVisual(texto, opcoes, duracaoExtraMs) {
        if (!window.Athina || typeof window.Athina.falar !== 'function') return;
        const duracao = Math.max(
            typeof opcoes.duracao === 'number' ? opcoes.duracao : 0,
            typeof duracaoExtraMs === 'number' ? duracaoExtraMs + 550 : 0
        );
        window.Athina.falar(
            texto,
            Object.assign({}, opcoes, {
                manterBalao: true,
                ...(duracao > 0 ? { duracao } : {})
            })
        );
    }

    function falarFallback(texto, opcoes, token) {
        if (token !== falaToken) return;
        const falouNavegador = config.fallback ? falarNavegador(texto) : false;
        usandoFallback = Boolean(config.fallback);
        if (falouNavegador) {
            definirStatus('Voz do navegador (reserva)', 'warn');
        } else if (config.fallback) {
            definirStatus('Voz indisponível — usando animação', 'warn');
        } else {
            definirStatus(statusAtual.texto || 'Falha na voz', 'err');
        }
        atualizarBotaoVoz();
        iniciarVisual(texto, opcoes);
    }

    function falar(texto, opcoes = {}, forcar = false) {
        if ((!enabled && !forcar) || !texto) return;
        const token = ++falaToken;
        pararReproducao();

        // Sem gesto do usuário o navegador bloqueia autoplay: mantém a animação
        // e a voz entra automaticamente na próxima fala após a primeira interação.
        if (!voiceAudioUnlocked) {
            iniciarVisual(texto, opcoes);
            return;
        }

        sintetizar(texto, opcoes)
            .then((resultado) => {
                if (token !== falaToken) return;
                const blob = resultado && resultado.blob;
                const fonte = (resultado && resultado.fonte) || 'api';
                if (!blob) throw new Error('Áudio de voz indisponível');
                tocarBlob(
                    blob,
                    token,
                    texto,
                    (duracaoMs) => {
                        usandoFallback = false;
                        definirStatus(
                            fonte === 'estatico'
                                ? 'Voz salva do projeto'
                                : fonte === 'idb'
                                  ? 'Voz do cache local'
                                  : 'Gemini TTS conectado',
                            'ok'
                        );
                        atualizarBotaoVoz();
                        iniciarVisual(texto, opcoes, duracaoMs);
                    },
                    (err) => {
                        if (token !== falaToken) return;
                        if (err && err.name === 'NotAllowedError') {
                            voiceAudioUnlocked = false;
                            definirStatus('Clique na página para liberar o áudio', 'warn');
                            atualizarBotaoVoz();
                            iniciarVisual(texto, opcoes);
                            return;
                        }
                        falarFallback(texto, opcoes, token);
                    }
                );
            })
            .catch((err) => {
                if (token !== falaToken) return;
                const mensagem = err && err.message ? err.message : '';
                if (/token recusado/i.test(mensagem)) {
                    definirStatus('Token recusado pelo Agent-Athina', 'err');
                } else if (/tempo esgotado|indisponível|encerrada|conectar|http/i.test(mensagem)) {
                    definirStatus('Agent-Athina indisponível — reserva', 'warn');
                }
                falarFallback(texto, opcoes, token);
            });
    }

    function prepararEEFalar(texto, opcoes = {}, forcar = false) {
        if (window.Athina && typeof window.Athina.prepararBalao === 'function') {
            window.Athina.prepararBalao(texto, opcoes.tom || 'info');
        }
        falar(texto, opcoes, forcar);
    }

    // ── UI de configuração ───────────────────────────────────────────────────
    function abrirPainel(abrir = true) {
        if (!ui.painel) return;
        painelAberto = Boolean(abrir);
        ui.painel.classList.toggle('hidden', !painelAberto);
        if (ui.btnConfig) ui.btnConfig.setAttribute('aria-expanded', String(painelAberto));
    }

    function preencherCampos() {
        if (!ui.endpoint) return;
        ui.endpoint.value = config.endpoint;
        ui.token.value = config.token;
        if (config.voice) ui.voice.value = config.voice;
        if (config.style) ui.style.value = config.style;
        ui.fallback.checked = Boolean(config.fallback);
    }

    function lerCampos() {
        return {
            endpoint: (ui.endpoint.value || DEFAULTS.endpoint).trim(),
            token: (ui.token.value || '').trim(),
            voice: ui.voice.value || DEFAULTS.voice,
            style: ui.style.value || DEFAULTS.style,
            fallback: Boolean(ui.fallback.checked)
        };
    }

    function salvarConfig(silencioso = false) {
        const novo = lerCampos();
        const mudouConexao =
            novo.endpoint !== config.endpoint || novo.token !== config.token;

        config = Object.assign({}, config, novo);
        safeSet(STORAGE.endpoint, config.endpoint);
        safeSet(STORAGE.token, config.token);
        safeSet(STORAGE.voice, config.voice);
        safeSet(STORAGE.style, config.style);
        safeSet(STORAGE.fallback, config.fallback ? '1' : '0');

        if (mudouConexao) {
            fecharSocket();
            cacheAudio.clear();
        }
        if (!silencioso) {
            definirStatus(
                config.token ? 'Configuração salva' : 'Informe o token administrativo',
                config.token ? 'ok' : 'warn'
            );
            atualizarBotaoVoz();
        }
        if (enabled && config.token && mudouConexao) {
            conectarSocket().catch(() => {});
        }
    }

    function alternarVoz(forcar) {
        const novo = typeof forcar === 'boolean' ? forcar : !enabled;
        if (novo) {
            enabled = true;
            voiceAudioUnlocked = true;
            safeSet(STORAGE.enabled, '1');
            atualizarBotaoVoz();
            prepararEEFalar('Voz da Athina ativada!', {
                tom: 'sucesso',
                gesto: 'sucesso',
                duracao: 2600
            });
        } else {
            enabled = false;
            safeSet(STORAGE.enabled, '0');
            falaToken += 1;
            pararReproducao();
            usandoFallback = false;
            definirStatus('Voz desligada', 'info');
            atualizarBotaoVoz();
        }
    }

    function testarVoz() {
        salvarConfig(true);
        voiceAudioUnlocked = true;
        if (!enabled) {
            definirStatus('Testando voz...', 'info');
        }
        prepararEEFalar(
            'Oi! Aqui é a Athina. Voz conectada com sucesso!',
            { tom: 'sucesso', gesto: 'sucesso', duracao: 3500 },
            true
        );
    }

    function inicializarUI() {
        ui.btnVoz = document.getElementById('btnVozAthina');
        ui.btnConfig = document.getElementById('btnConfigVozAthina');
        ui.painel = document.getElementById('painelVozAthina');
        ui.btnFechar = document.getElementById('btnFecharVozAthina');
        ui.status = document.getElementById('vozStatus');
        ui.dot = document.getElementById('vozStatusDot');
        ui.endpoint = document.getElementById('vozEndpoint');
        ui.token = document.getElementById('vozToken');
        ui.voice = document.getElementById('vozModelo');
        ui.style = document.getElementById('vozEstilo');
        ui.fallback = document.getElementById('vozFallback');
        ui.btnTestar = document.getElementById('btnTestarVozAthina');
        ui.btnSalvar = document.getElementById('btnSalvarVozAthina');

        if (!ui.btnVoz || !ui.painel) return;

        manifestoPromise = carregarManifestoVozes();
        atualizarInfoClipes();
        preencherCampos();
        atualizarBotaoVoz();
        if (enabled) {
            definirStatus(
                config.token ? 'Voz pronta' : 'Voz do projeto (falas salvas + reserva)',
                'ok'
            );
        } else {
            definirStatus('Desconectada', 'info');
        }

        ui.btnVoz.addEventListener('click', () => {
            voiceAudioUnlocked = true;
            alternarVoz();
        });

        if (ui.btnConfig) {
            ui.btnConfig.addEventListener('click', (e) => {
                e.stopPropagation();
                abrirPainel(!painelAberto);
            });
        }

        if (ui.btnFechar) {
            ui.btnFechar.addEventListener('click', () => abrirPainel(false));
        }

        if (ui.btnSalvar) {
            ui.btnSalvar.addEventListener('click', () => salvarConfig(false));
        }

        if (ui.btnTestar) {
            ui.btnTestar.addEventListener('click', () => testarVoz());
        }

        ['endpoint', 'token', 'voice', 'style', 'fallback'].forEach((key) => {
            const el = ui[key];
            if (!el) return;
            el.addEventListener('change', () => salvarConfig(true));
        });

        // Fecha ao clicar fora ou pressionar Esc
        document.addEventListener('pointerdown', (e) => {
            if (!painelAberto) return;
            const wrap = document.getElementById('athinaVozWrap');
            if (wrap && !wrap.contains(e.target)) abrirPainel(false);
        });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && painelAberto) abrirPainel(false);
        });

        // Libera autoplay na primeira interação
        const liberar = () => {
            voiceAudioUnlocked = true;
        };
        window.addEventListener('pointerdown', liberar, { passive: true, capture: true });
        window.addEventListener('keydown', liberar, { passive: true, capture: true });

        if (enabled && config.token) {
            definirStatus('Voz pronta', 'ok');
        }
    }

    function estaAtiva() {
        return Boolean(enabled);
    }

    window.AthinaVoice = {
        falar,
        prepararEEFalar,
        estaAtiva,
        definirAtiva: (valor) => alternarVoz(Boolean(valor)),
        testar: testarVoz,
        salvarConfig,
        estado: () => ({
            ativa: enabled,
            configurada: Boolean(config.token),
            endpoint: config.endpoint,
            voz: config.voice,
            estilo: config.style,
            fallback: Boolean(config.fallback),
            fallbackEmUso: usandoFallback,
            status: statusAtual,
            cache: cacheAudio.size,
            clipesEstaticos: clipesEstaticos.size,
            cachePersistente: idbDisponivel,
            conectado: Boolean(socket && socket.readyState === WebSocket.OPEN),
            tokenDefinido: Boolean(config.token)
        })
    };

    document.addEventListener('DOMContentLoaded', inicializarUI);
})();
