/**
 * Athina Voice — reprodução fixa das vozes do projeto.
 *
 * Política:
 * - Voz única: Fola (Gemini TTS 3.8 Flash-Lite), pt-BR, entusiasmada.
 * - Sempre ativa, sem opções de troca ou desligamento.
 * - Usa exclusivamente os arquivos locais versionados em audio/vozes/.
 * - Se a fala ainda não tiver áudio no catálogo, a personagem se anima em silêncio.
 */
(function () {
    'use strict';

    const MANIFEST_URL = 'audio/vozes/manifest.json?v=4';

    const audiosPorTexto = new Map();
    let manifestoPromise = null;

    let falaToken = 0;
    let audioAtual = null;

    let audioDesbloqueado = !(
        typeof navigator !== 'undefined' &&
        navigator.userActivation &&
        navigator.userActivation.hasBeenActive === false
    );

    function carregarManifesto() {
        if (typeof fetch !== 'function') return Promise.resolve();
        return fetch(MANIFEST_URL, { cache: 'force-cache' })
            .then((res) => (res.ok ? res.json() : null))
            .then((data) => {
                if (!data || !Array.isArray(data.clipes)) return;
                data.clipes.forEach((clipe) => {
                    if (!clipe || !clipe.texto || !clipe.arquivo) return;
                    audiosPorTexto.set(clipe.texto, clipe.arquivo);
                });
            })
            .catch(() => {
                /* catálogo indisponível (ex.: file://) */
            });
    }

    manifestoPromise = carregarManifesto();

    function pararAudio() {
        if (!audioAtual) return;
        try {
            audioAtual.onplaying = null;
            audioAtual.onended = null;
            audioAtual.onerror = null;
            audioAtual.pause();
            audioAtual.currentTime = 0;
            audioAtual.src = '';
        } catch (_) {
            /* noop */
        }
        audioAtual = null;
    }

    function duracaoEstimadaMs(texto) {
        return Math.max(1600, Math.min(9000, 650 + String(texto || '').length * 68));
    }

    function iniciarVisual(texto, opcoes, duracaoMs) {
        if (!window.Athina || typeof window.Athina.falar !== 'function') return;
        const duracao = Math.max(
            typeof opcoes.duracao === 'number' ? opcoes.duracao : 0,
            typeof duracaoMs === 'number' ? duracaoMs + 550 : 0
        );
        window.Athina.falar(
            texto,
            Object.assign({}, opcoes, {
                manterBalao: true,
                ...(duracao > 0 ? { duracao } : {})
            })
        );
    }

    function falar(texto, opcoes = {}) {
        if (!texto) return;
        const token = ++falaToken;
        pararAudio();

        const visualEmSilencio = () => {
            if (token !== falaToken) return;
            iniciarVisual(texto, opcoes);
        };

        // Enquanto o navegador não permitiu áudio, garante apenas a animação.
        if (!audioDesbloqueado) {
            visualEmSilencio();
            return;
        }

        Promise.resolve(manifestoPromise)
            .then(() => {
                if (token !== falaToken) return;
                const arquivo = audiosPorTexto.get(texto);
                if (!arquivo) {
                    visualEmSilencio();
                    return;
                }

                const audio = new Audio(arquivo);
                audio.preload = 'auto';
                audioAtual = audio;

                let iniciado = false;
                const aoIniciar = () => {
                    if (iniciado || token !== falaToken) return;
                    iniciado = true;
                    const duracaoMs =
                        Number.isFinite(audio.duration) && audio.duration > 0
                            ? audio.duration * 1000
                            : duracaoEstimadaMs(texto);
                    iniciarVisual(texto, opcoes, duracaoMs);
                };

                audio.onplaying = aoIniciar;
                audio.onended = () => {
                    if (audioAtual === audio) audioAtual = null;
                };
                audio.onerror = () => {
                    if (audioAtual === audio) audioAtual = null;
                    visualEmSilencio();
                };

                const playPromise = audio.play();
                if (playPromise && typeof playPromise.then === 'function') {
                    playPromise.then(
                        () => {
                            if (token !== falaToken) {
                                try {
                                    audio.pause();
                                } catch (_) {
                                    /* noop */
                                }
                                return;
                            }
                            aoIniciar();
                        },
                        (err) => {
                            if (token !== falaToken) return;
                            if (err && err.name === 'NotAllowedError') {
                                audioDesbloqueado = false;
                            }
                            visualEmSilencio();
                        }
                    );
                } else {
                    aoIniciar();
                }
            })
            .catch(() => visualEmSilencio());
    }

    function liberarAudio() {
        audioDesbloqueado = true;
    }
    window.addEventListener('pointerdown', liberarAudio, { passive: true, capture: true });
    window.addEventListener('keydown', liberarAudio, { passive: true, capture: true });

    window.AthinaVoice = {
        falar,
        estaAtiva: () => true,
        temAudio: (texto) => audiosPorTexto.has(texto),
        estado: () => ({
            ativa: true,
            modo: 'local-fixo',
            voz: 'gemini_fola',
            idioma: 'pt-BR',
            estilo: 'entusiasmada',
            clipes: audiosPorTexto.size,
            desbloqueado: audioDesbloqueado
        })
    };
})();
