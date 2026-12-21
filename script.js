/**
 * Calculadora Nuovo - Simulador de Financiamento Paymobi
 * Uso Interno para Colaboradores
 */

document.addEventListener('DOMContentLoaded', () => {
    // Elementos do formulário
    const modeloCelularInput = document.getElementById('modeloCelular');
    const precoCelularInput = document.getElementById('precoCelular');
    const entradaInput = document.getElementById('entrada');
    const taxaMesInput = document.getElementById('taxaMes');
    const cpfInput = document.getElementById('cpfInput');
    const cpfError = document.getElementById('cpfError');
    const numeroParcelasInput = document.getElementById('numeroParcelas');
    const seletorParcelasVisual = document.getElementById('seletorParcelasVisual');
    const parcelasResumo = document.getElementById('parcelasResumo');
    const limparBtn = document.getElementById('limparBtn');
    const calcularBtn = document.getElementById('calcularBtn');

    // Elementos de exibição
    const valorEntradaSpan = document.getElementById('valorEntrada');
    const pagamentoParcelaSpan = document.getElementById('pagamentoParcela');
    const totalFinanciamentoSpan = document.getElementById('totalFinanciamento');
    const primeiroPagamentoSpan = document.getElementById('primeiroPagamento');
    const athinaBubble = document.getElementById('athinaBubble');
    const athinaFala = document.getElementById('athinaFala');

    // Tabela de amortização
    const amortizationSection = document.getElementById('amortizationSection');
    const amortizationTableBody = document.querySelector('#amortizationTable tbody');
    const totalJurosSpan = document.getElementById('totalJuros');
    const totalAmortizacaoSpan = document.getElementById('totalAmortizacao');
    const totalPagamentoSpan = document.getElementById('totalPagamento');
    const toggleTableBtn = document.getElementById('toggleTableBtn');

    // Botões de cópia rápida
    const copiarResumoBtn = document.getElementById('copiarResumoBtn');
    const copiarTotalBtn = document.getElementById('copiarTotalBtn');

    // Seletor de plataforma com caixa slide em vidro e ícones que acendem
    const platformGlider = document.getElementById('platformGlider');
    const btnPlataformaAndroid = document.getElementById('btnPlataformaAndroid');
    const btnPlataformaApple = document.getElementById('btnPlataformaApple');
    const iconeAndroid = document.getElementById('iconeAndroid');
    const iconeApple = document.getElementById('iconeApple');
    const labelAndroid = document.getElementById('labelAndroid');
    const labelApple = document.getElementById('labelApple');
    const badgeRegraEntrada = document.getElementById('badgeRegraEntrada');
    const badgeLimitePrecoApple = document.getElementById('badgeLimitePrecoApple');
    const btnInfoPreco = document.getElementById('btnInfoPreco');
    const linhaInfoPreco = document.getElementById('linhaInfoPreco');
    const popoverInfoPreco = document.getElementById('popoverInfoPreco');
    const btnFecharInfoPreco = document.getElementById('btnFecharInfoPreco');

    // Seletor de modelos Android e cadastro (área do administrador)
    const btnAddModelo = document.getElementById('btnAddModelo');
    const linhaSeletorModelo = document.getElementById('linhaSeletorModelo');
    const seletorModeloAndroid = document.getElementById('seletorModeloAndroid');
    const badgeMinEntradaAndroid = document.getElementById('badgeMinEntradaAndroid');
    const adminModal = document.getElementById('adminModal');
    const adminEtapaSenha = document.getElementById('adminEtapaSenha');
    const adminEtapaForm = document.getElementById('adminEtapaForm');
    const adminSenha = document.getElementById('adminSenha');
    const adminSenhaErro = document.getElementById('adminSenhaErro');
    const adminBtnEntrar = document.getElementById('adminBtnEntrar');
    const adminBtnCancelarSenha = document.getElementById('adminBtnCancelarSenha');
    const adminModelo = document.getElementById('adminModelo');
    const adminPreco = document.getElementById('adminPreco');
    const adminEntrada = document.getElementById('adminEntrada');
    const adminToken = document.getElementById('adminToken');
    const adminStatus = document.getElementById('adminStatus');
    const adminBtnVoltar = document.getElementById('adminBtnVoltar');
    const adminBtnSalvar = document.getElementById('adminBtnSalvar');
    const adminBtnCopiarJson = document.getElementById('adminBtnCopiarJson');
    let plataformaSelecionada = 'Android';
    let entradaManualMaior = false;
    let athinaFallbackTimer = null;
    let athinaLembreteTimer = null;
    let ultimaAssinaturaLembrada = '';
    let ultimaAssinaturaCopiada = '';

    /** Limite de preço do aparelho aplicado somente na aba Apple */
    const LIMITE_PRECO_APPLE = 6000;

    /** Taxas mensais fixas por plataforma (em % ao mês) */
    const TAXA_MENSAL_ANDROID = 11.5;
    const TAXA_MENSAL_APPLE = 11.5;

    /** Opções de prazo (texto exibido e quantidade de parcelas usada no cálculo) */
    const PRAZOS_ANDROID = [
        { valor: 12, label: '6 meses' },
        { valor: 18, label: '9 meses' },
        { valor: 24, label: '12 meses' }
    ];
    const PRAZOS_APPLE = [
        { valor: 12, label: '6 meses' },
        { valor: 18, label: '9 meses' },
        { valor: 24, label: '12 meses' }
    ];

    /** Controla o aviso de limite de preço para não repetir a cada tecla */
    let avisoLimitePrecoExibido = false;

    /** Senha de acesso à área de cadastro de modelos (atenção: visível em código de front-end) */
    const ADMIN_SENHA = '#Ark343390';

    /** Arquivo de modelos Android versionado no repositório */
    const GITHUB_CONFIG = {
        owner: 'darkmorellato',
        repo: 'calculadora-nuovo',
        branch: 'main',
        path: 'modelos-android.json'
    };

    /** Chave local (somente neste dispositivo) onde o token do GitHub fica guardado */
    const CHAVE_TOKEN_GITHUB = 'calcNuovoGithubToken';

    /** Lista de modelos Android carregada do repositório */
    let modelosAndroid = [];

    /**
     * Limpa todos os dados preenchidos e resultados calculados
     */
    function limparFormularioEResultados() {
        if (modeloCelularInput) {
            modeloCelularInput.value = '';
            modeloCelularInput.classList.remove('border-rose-500', 'ring-2', 'ring-rose-400');
        }
        if (precoCelularInput) {
            precoCelularInput.value = '';
        }
        if (entradaInput) {
            entradaInput.value = '';
        }
        if (cpfInput) {
            cpfInput.value = '';
            cpfInput.classList.remove('input-error');
            cpfInput.removeAttribute('aria-invalid');
        }
        if (cpfError) {
            cpfError.classList.add('hidden');
        }
        avisoLimitePrecoExibido = false;
        if (numeroParcelasInput) {
            numeroParcelasInput.selectedIndex = 0;
        }
        if (seletorModeloAndroid) {
            seletorModeloAndroid.value = '';
        }
        atualizarBadgeMinEntradaAndroid();

        if (valorEntradaSpan) valorEntradaSpan.textContent = 'R$ 0,00';
        if (pagamentoParcelaSpan) pagamentoParcelaSpan.textContent = 'R$ 0,00';
        if (totalFinanciamentoSpan) totalFinanciamentoSpan.textContent = 'R$ 0,00';

        if (amortizationTableBody) amortizationTableBody.innerHTML = '';
        if (totalJurosSpan) totalJurosSpan.textContent = '';
        if (totalAmortizacaoSpan) totalAmortizacaoSpan.textContent = '';
        if (totalPagamentoSpan) totalPagamentoSpan.textContent = '';

        ultimoCalculo = null;
        entradaManualMaior = false;

        if (copiarResumoBtn) {
            copiarResumoBtn.classList.add('hidden');
        }
        cancelarLembreteCopiaAthina();
    }

    /**
     * Sincroniza os botões visuais de parcelas com o select oculto
     */
    function sincronizarSeletorParcelasVisual() {
        if (!numeroParcelasInput) return;

        if (parcelasResumo) {
            const opt = numeroParcelasInput.options[numeroParcelasInput.selectedIndex];
            parcelasResumo.textContent = opt ? opt.textContent : '';
            parcelasResumo.dataset.valor = numeroParcelasInput.value;
        }

        if (!seletorParcelasVisual) return;
        seletorParcelasVisual.querySelectorAll('.parcela-opcao').forEach((btn) => {
            const ativo = btn.dataset.valor === numeroParcelasInput.value;
            btn.classList.toggle('ativa', ativo);
            btn.setAttribute('aria-pressed', String(ativo));
        });
    }

    /**
     * Monta os botões visuais de parcelas a partir das opções do select
     */
    function renderizarSeletorParcelasVisual() {
        if (!seletorParcelasVisual || !numeroParcelasInput) return;
        seletorParcelasVisual.innerHTML = '';
        Array.from(numeroParcelasInput.options).forEach((opt) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'parcela-opcao';
            btn.dataset.valor = opt.value;
            btn.innerHTML = `<span class="parcela-ponto"></span><span>${opt.textContent}</span>`;
            btn.addEventListener('click', () => {
                numeroParcelasInput.value = opt.value;
                numeroParcelasInput.dispatchEvent(new Event('change', { bubbles: true }));
                sincronizarSeletorParcelasVisual();
            });
            seletorParcelasVisual.appendChild(btn);
        });
        sincronizarSeletorParcelasVisual();
    }

    /**
     * Atualiza as opções de parcelas conforme a plataforma selecionada
     */
    function atualizarOpcoesParcelas() {
        if (!numeroParcelasInput) return;
        const prazos = plataformaSelecionada === 'Apple' ? PRAZOS_APPLE : PRAZOS_ANDROID;
        numeroParcelasInput.innerHTML = '';
        prazos.forEach((prazo) => {
            const option = document.createElement('option');
            option.value = String(prazo.valor);
            option.textContent = prazo.label;
            numeroParcelasInput.appendChild(option);
        });
        numeroParcelasInput.selectedIndex = 0;
        renderizarSeletorParcelasVisual();
    }

    function setPlataforma(plataforma, isInitial = false) {
        // Se clicar no botão que já está ativo, não faz nada e preserva os dados
        if (!isInitial && plataformaSelecionada === plataforma) {
            return;
        }

        // Ao alternar entre plataformas, limpa os dados preenchidos
        if (!isInitial && plataformaSelecionada !== plataforma) {
            limparFormularioEResultados();
        }

        plataformaSelecionada = plataforma;
        atualizarOpcoesParcelas();

        if (plataforma === 'Android') {
            // Desliza a caixa de vidro para a esquerda (posição Android)
            if (platformGlider) {
                platformGlider.style.transform = 'translateX(0%)';
            }

            // Android ACENDE (Verde vibrante com brilho)
            if (iconeAndroid) {
                iconeAndroid.classList.remove('icon-android-inactive');
                iconeAndroid.classList.add('icon-android-active');
            }
            if (labelAndroid) {
                labelAndroid.style.color = '#047857';
                labelAndroid.style.opacity = '1';
                labelAndroid.style.fontWeight = '700';
            }

            // Apple APAGA (Cinza fraco apagado)
            if (iconeApple) {
                iconeApple.classList.remove('icon-apple-active');
                iconeApple.classList.add('icon-apple-inactive');
            }
            if (labelApple) {
                labelApple.style.color = '#64748b';
                labelApple.style.opacity = '0.5';
                labelApple.style.fontWeight = '500';
            }

            if (btnPlataformaAndroid) btnPlataformaAndroid.setAttribute('aria-pressed', 'true');
            if (btnPlataformaApple) btnPlataformaApple.setAttribute('aria-pressed', 'false');

            if (modeloCelularInput) {
                modeloCelularInput.placeholder = 'Ex: Honor X7D 8/256';
            }
            if (entradaInput) {
                entradaInput.placeholder = 'digite o valor da entrada (opcional)';
            }
            if (precoCelularInput) {
                precoCelularInput.placeholder = 'digite o valor do crediário';
            }
            if (badgeRegraEntrada) {
                badgeRegraEntrada.classList.add('hidden');
            }
            if (badgeLimitePrecoApple) {
                badgeLimitePrecoApple.classList.add('hidden');
            }
            avisoLimitePrecoExibido = false;

            // Recursos exclusivos do Android: seletor de modelos e botão "+"
            definirVisibilidadeRecursosAndroid(true);
            atualizarBadgeMinEntradaAndroid();

            // Ícone de informação: regra exclusiva da aba Apple
            definirVisibilidadeInfoPreco(false);
        } else {
            // Desliza a caixa de vidro para a direita (posição Apple)
            if (platformGlider) {
                platformGlider.style.transform = 'translateX(100%)';
            }

            // Apple ACENDE (Preto intenso com profundidade)
            if (iconeApple) {
                iconeApple.classList.remove('icon-apple-inactive');
                iconeApple.classList.add('icon-apple-active');
            }
            if (labelApple) {
                labelApple.style.color = '#000000';
                labelApple.style.opacity = '1';
                labelApple.style.fontWeight = '800';
            }

            // Android APAGA (Cinza fraco apagado)
            if (iconeAndroid) {
                iconeAndroid.classList.remove('icon-android-active');
                iconeAndroid.classList.add('icon-android-inactive');
            }
            if (labelAndroid) {
                labelAndroid.style.color = '#64748b';
                labelAndroid.style.opacity = '0.5';
                labelAndroid.style.fontWeight = '500';
            }

            if (btnPlataformaAndroid) btnPlataformaAndroid.setAttribute('aria-pressed', 'false');
            if (btnPlataformaApple) btnPlataformaApple.setAttribute('aria-pressed', 'true');

            if (modeloCelularInput) {
                modeloCelularInput.placeholder = 'Ex: iPhone 13 128GB';
            }
            if (entradaInput) {
                entradaInput.placeholder = 'Mínimo de 45% do aparelho';
            }
            if (precoCelularInput) {
                precoCelularInput.placeholder = 'digite o valor (máx. R$ 6.000,00)';
            }
            if (badgeRegraEntrada) {
                badgeRegraEntrada.classList.remove('hidden');
            }
            if (badgeLimitePrecoApple) {
                badgeLimitePrecoApple.classList.remove('hidden');
            }
            avisoLimitePrecoExibido = false;

            // Recursos exclusivos do Android ficam ocultos na aba Apple
            definirVisibilidadeRecursosAndroid(false);
            atualizarBadgeMinEntradaAndroid();

            // Ícone de informação: regra exclusiva da aba Apple
            definirVisibilidadeInfoPreco(true);
        }

        if (window.Athina && typeof window.Athina.definirPlataforma === 'function') {
            window.Athina.definirPlataforma(plataforma);
        }
        if (!isInitial) {
            falarAthina(
                plataforma === 'Apple' ? 'Aba Apple ativada!' : 'Aba Android ativada!',
                {
                    tom: plataforma === 'Apple' ? 'apple' : 'android',
                    gesto: 'explicando',
                    prioridade: 2
                }
            );
        }
    }

    if (btnPlataformaAndroid) {
        btnPlataformaAndroid.addEventListener('click', () => setPlataforma('Android'));
    }
    if (btnPlataformaApple) {
        btnPlataformaApple.addEventListener('click', () => setPlataforma('Apple'));
    }

    // Inicialização do estado visual dos botões
    setPlataforma('Android', true);

    /**
     * Abre/fecha o popover explicativo do limite de preço (R$ 6.000,00)
     */
    function alternarPopoverInfoPreco(abrir) {
        if (!popoverInfoPreco || !btnInfoPreco) return;

        const deveAbrir = typeof abrir === 'boolean'
            ? abrir
            : popoverInfoPreco.classList.contains('hidden');

        popoverInfoPreco.classList.toggle('hidden', !deveAbrir);
        if (btnInfoPreco) btnInfoPreco.setAttribute('aria-expanded', String(deveAbrir));
        if (deveAbrir) {
            falarAthina('Regras Apple: teto R$ 6.000 e mín. 45%!', {
                tom: 'info',
                gesto: 'explicando',
                prioridade: 2,
                duracao: 3400
            });
        }
    }

    /**
     * O ícone de informação existe apenas na aba Apple (mesma regra do teto de preço)
     */
    function definirVisibilidadeInfoPreco(visivel) {
        if (!btnInfoPreco) return;
        btnInfoPreco.classList.toggle('hidden', !visivel);
        if (!visivel) alternarPopoverInfoPreco(false);
    }

    if (btnInfoPreco) {
        btnInfoPreco.addEventListener('click', (e) => {
            e.stopPropagation();
            alternarPopoverInfoPreco();
        });
    }

    if (btnFecharInfoPreco) {
        btnFecharInfoPreco.addEventListener('click', (e) => {
            e.stopPropagation();
            alternarPopoverInfoPreco(false);
            if (btnInfoPreco) btnInfoPreco.focus();
        });
    }

    // Clique fora do card fecha a explicação
    document.addEventListener('click', (e) => {
        if (linhaInfoPreco && !linhaInfoPreco.contains(e.target)) {
            alternarPopoverInfoPreco(false);
        }
    });

    /* =========================================================
     * MODELOS ANDROID (carregados do arquivo do repositório)
     * ========================================================= */

    /**
     * Mostra/oculta o seletor de modelos e o botão "+" (exclusivos do Android)
     */
    function definirVisibilidadeRecursosAndroid(visivel) {
        if (btnAddModelo) btnAddModelo.classList.toggle('hidden', !visivel);
        if (linhaSeletorModelo) linhaSeletorModelo.classList.toggle('hidden', !visivel);
        if (!visivel) fecharAdminModal();
    }

    /**
     * Normaliza nomes de modelo para comparação (sem acentos/maiúsculas)
     */
    function normalizarModelo(nome) {
        return String(nome || '')
            .trim()
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/\s+/g, ' ');
    }

    /**
     * Procura um modelo na lista do repositório a partir do nome digitado/selecionado
     */
    function buscarModeloPorNome(nome) {
        if (!nome) return null;
        const alvo = normalizarModelo(nome);
        return modelosAndroid.find((m) => normalizarModelo(m.modelo) === alvo) || null;
    }

    /**
     * Nome curto falado pela Athina ao escolher um modelo (somente o modelo)
     */
    function nomeFaladoModelo(nome) {
        const mapa = {
            'HONOR PLAY 20A 4G 4/128': 'Honor Play 20A',
            'HONOR X5C (PLUS) 4/256': 'Honor X5C Plus',
            'HONOR X5C 4/128': 'Honor X5C',
            'HONOR X7D 8/256': 'Honor X7D',
            'MOTO G56 (( 5G )) 8/256': 'Motorola G56',
            'MOTOROLA EDGE 70 FUSION (( 5G )) 8/256 ou 12/256': 'Motorola Edge 70 Fusion',
            'MOTOROLA G06 4G 4/256': 'Motorola G06',
            'MOTOROLA G06 4G 4/128': 'Motorola G06',
            'MOTOROLA G17 4G 4/128': 'Motorola G17',
            'MOTOROLA G37 (( 5G )) 4/128': 'Motorola G37',
            'MOTOROLA G47 (( 5G )) 4/256': 'Motorola G47',
            'REALME C100X 4G 4/256': 'Realme C100 X',
            'REALME P4 POWER 5G 12/512': 'Realme P4 Power',
            'REDMI A7 PRO 4G 4/128': 'Redmi A7 Pro',
            'REDMI NOTE 15 PRO (( 5G )) 8/256': 'Redmi Note 15 Pro',
            'SAMSUNG A07 4G 8/256': 'Samsung A07',
            'SAMSUNG A17 4G 8/256': 'Samsung A17'
        };
        const chave = String(nome || '').trim();
        if (mapa[chave]) return mapa[chave];

        // Reserva para modelos novos: remove sufixos técnicos e normaliza espaços
        const limpo = chave
            .replace(/\(\(.*?\)\)/g, ' ')
            .replace(/\b\d+\/\d+\b/g, ' ')
            .replace(/\b(4G|5G)\b/gi, ' ')
            .replace(/\*+/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        return limpo || chave;
    }

    /**
     * Recarrega a lista de modelos a partir do arquivo do repositório
     */
    async function carregarModelosAndroid() {
        try {
            if (typeof fetch !== 'function') return;
            const resposta = await fetch(`modelos-android.json?v=${Date.now()}`);
            if (!resposta.ok) return;
            const dados = await resposta.json();
            if (Array.isArray(dados)) {
                modelosAndroid = dados.filter((m) => m && m.modelo);
            }
        } catch (err) {
            // Arquivo indisponível (ex: aberto via file://) — segue sem catálogo
            modelosAndroid = modelosAndroid || [];
        }
        preencherSeletorModelos();
    }

    /**
     * Monta as opções do seletor de modelos Android
     */
    function preencherSeletorModelos() {
        if (!seletorModeloAndroid) return;

        const selecionado = seletorModeloAndroid.value;
        seletorModeloAndroid.innerHTML = '';

        const opcaoPadrao = document.createElement('option');
        opcaoPadrao.value = '';
        opcaoPadrao.textContent = modelosAndroid.length
            ? 'Selecione um modelo Android...'
            : 'Nenhum modelo cadastrado (digite manualmente)';
        seletorModeloAndroid.appendChild(opcaoPadrao);

        modelosAndroid.forEach((m) => {
            const opcao = document.createElement('option');
            opcao.value = m.modelo;
            opcao.textContent = `${m.modelo} — R$ ${formatNumber(m.preco)}`;
            seletorModeloAndroid.appendChild(opcao);
        });

        seletorModeloAndroid.value = modelosAndroid.some((m) => m.modelo === selecionado) ? selecionado : '';
    }

    /**
     * Entrada mínima do modelo Android escolhido (0 quando não há modelo)
     */
    function minEntradaAndroidAtual() {
        if (plataformaSelecionada !== 'Android') return 0;
        const modelo = buscarModeloPorNome(seletorModeloAndroid ? seletorModeloAndroid.value : '');
        const min = modelo && Number(modelo.entrada) > 0 ? Number(modelo.entrada) : 0;
        return Math.round(min * 100) / 100;
    }

    /**
     * Badge "Mínimo R$ ..." ao lado do rótulo da Entrada (somente Android com modelo)
     */
    function atualizarBadgeMinEntradaAndroid() {
        if (!badgeMinEntradaAndroid) return;

        const min = minEntradaAndroidAtual();
        if (plataformaSelecionada === 'Android' && min > 0) {
            badgeMinEntradaAndroid.textContent = `Mínimo R$ ${formatNumber(min)}`;
            badgeMinEntradaAndroid.classList.remove('hidden');
        } else {
            badgeMinEntradaAndroid.classList.add('hidden');
        }
    }

    /**
     * Regra Android: a entrada não pode ficar abaixo do mínimo do modelo escolhido,
     * mas pode ser aumentada livremente.
     * @param {boolean} mostrarAviso - Exibe o modal informando o ajuste
     * @returns {boolean} - true caso o valor tenha sido corrigido
     */
    function aplicarEntradaMinimaAndroid(mostrarAviso = false) {
        const min = minEntradaAndroidAtual();
        if (min <= 0 || !entradaInput) return false;

        const entradaAtual = parseCurrency(entradaInput.value);
        if (!entradaInput.value || entradaAtual < min - 0.001) {
            entradaInput.value = `R$ ${formatNumber(min)}`;
            if (mostrarAviso) {
                const modelo = buscarModeloPorNome(seletorModeloAndroid ? seletorModeloAndroid.value : '');
                showMessage(
                    `Para o modelo ${modelo ? modelo.modelo : 'selecionado'}, a entrada mínima é de R$ ${formatNumber(min)}. Ajustamos o campo para o mínimo — você pode aumentar livremente.`,
                    'Entrada Mínima Android'
                );
            }
            return true;
        }
        return false;
    }

    /**
     * Ao escolher um modelo: preenche preço e entrada mínima automaticamente
     */
    function aplicarModeloSelecionado() {
        if (!seletorModeloAndroid) return;

        const modelo = buscarModeloPorNome(seletorModeloAndroid.value);
        atualizarBadgeMinEntradaAndroid();
        if (!modelo) return;

        if (modeloCelularInput) modeloCelularInput.value = modelo.modelo;
        if (precoCelularInput) precoCelularInput.value = `R$ ${formatNumber(Number(modelo.preco) || 0)}`;
        if (entradaInput) entradaInput.value = `R$ ${formatNumber(Number(modelo.entrada) || 0)}`;
        entradaManualMaior = false;

        calculateAmortization(false);
    }

    if (seletorModeloAndroid) {
        seletorModeloAndroid.addEventListener('change', aplicarModeloSelecionado);
    }

    // Digitou o nome manualmente: ao sair do campo, reconhece o modelo do catálogo
    if (modeloCelularInput) {
        modeloCelularInput.addEventListener('blur', () => {
            if (plataformaSelecionada !== 'Android') return;

            const modelo = buscarModeloPorNome(modeloCelularInput.value);
            if (seletorModeloAndroid) seletorModeloAndroid.value = modelo ? modelo.modelo : '';
            atualizarBadgeMinEntradaAndroid();

            // Completa preço/entrada apenas se o colaborador não digitou nada
            if (modelo && precoCelularInput && !precoCelularInput.value) {
                precoCelularInput.value = `R$ ${formatNumber(Number(modelo.preco) || 0)}`;
                if (entradaInput) entradaInput.value = `R$ ${formatNumber(Number(modelo.entrada) || 0)}`;
                calculateAmortization(false);
            }
        });
    }

    /**
     * Carrega o catálogo ao iniciar
     */
    carregarModelosAndroid();

    /* =========================================================
     * ÁREA DO ADMINISTRADOR (cadastro de novos modelos)
     * ========================================================= */

    function abrirAdminModal() {
        if (!adminModal) return;
        mostrarEtapaAdmin('senha');
        adminModal.classList.add('active');
        if (adminSenhaErro) adminSenhaErro.classList.add('hidden');
        if (adminToken) {
            adminToken.value = '';
            adminToken.placeholder = obterTokenGitHub()
                ? 'Token salvo neste dispositivo (deixe em branco para manter)'
                : 'ghp_... (permissão Contents: Read and write)';
        }
        if (adminSenha) {
            adminSenha.value = '';
            adminSenha.focus();
        }
    }

    function fecharAdminModal() {
        if (adminModal) adminModal.classList.remove('active');
    }

    function mostrarEtapaAdmin(etapa) {
        const ehSenha = etapa === 'senha';
        if (adminEtapaSenha) adminEtapaSenha.classList.toggle('hidden', !ehSenha);
        if (adminEtapaForm) adminEtapaForm.classList.toggle('hidden', ehSenha);
        limparStatusAdmin();
    }

    function limparStatusAdmin() {
        if (adminStatus) {
            adminStatus.classList.add('hidden');
            adminStatus.textContent = '';
            adminStatus.className = 'hidden text-xs font-semibold mt-3 rounded-lg px-3 py-2';
        }
    }

    function statusAdmin(mensagem, tipo = 'info') {
        if (!adminStatus) return;
        const cores = {
            success: 'text-emerald-800 bg-emerald-50 border border-emerald-200',
            error: 'text-rose-700 bg-rose-50 border border-rose-200',
            info: 'text-slate-700 bg-slate-100 border border-slate-200'
        };
        adminStatus.textContent = mensagem;
        adminStatus.className = `text-xs font-semibold mt-3 rounded-lg px-3 py-2 ${cores[tipo] || cores.info}`;
    }

    if (btnAddModelo) btnAddModelo.addEventListener('click', abrirAdminModal);
    if (adminBtnCancelarSenha) adminBtnCancelarSenha.addEventListener('click', fecharAdminModal);
    if (adminBtnVoltar) adminBtnVoltar.addEventListener('click', () => mostrarEtapaAdmin('senha'));

    function entrarAdmin() {
        if (!adminSenha) return;
        if (adminSenha.value === ADMIN_SENHA) {
            if (adminSenhaErro) adminSenhaErro.classList.add('hidden');
            adminSenha.value = '';
            mostrarEtapaAdmin('form');
            if (adminModelo) adminModelo.focus();
        } else {
            if (adminSenhaErro) adminSenhaErro.classList.remove('hidden');
            adminSenha.value = '';
            adminSenha.focus();
        }
    }

    if (adminBtnEntrar) adminBtnEntrar.addEventListener('click', entrarAdmin);

    if (adminSenha) {
        adminSenha.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                entrarAdmin();
            }
        });
    }

    applyCurrencyMask(adminPreco);
    applyCurrencyMask(adminEntrada);

    /** Codifica texto em base64 (UTF-8) */
    function base64Encode(texto) {
        const bytes = new TextEncoder().encode(texto);
        let binario = '';
        bytes.forEach((b) => {
            binario += String.fromCharCode(b);
        });
        return btoa(binario);
    }

    /** Decodifica base64 (UTF-8) vindo da API do GitHub */
    function base64Decode(conteudo) {
        const limpo = String(conteudo).replace(/\s/g, '');
        const binario = atob(limpo);
        const bytes = new Uint8Array(binario.length);
        for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i);
        return new TextDecoder().decode(bytes);
    }

    function obterTokenGitHub() {
        try {
            return localStorage.getItem(CHAVE_TOKEN_GITHUB) || '';
        } catch (err) {
            return '';
        }
    }

    function guardarTokenGitHub(token) {
        try {
            localStorage.setItem(CHAVE_TOKEN_GITHUB, token);
        } catch (err) {
            // Modo privado/armazenamento indisponível — usa só nesta sessão
        }
    }

    /**
     * Chamada genérica à API do GitHub (Contents API)
     */
    async function githubApi(caminho, metodo, corpo, token) {
        const url = `https://api.github.com/repos/${GITHUB_CONFIG.owner}/${GITHUB_CONFIG.repo}/contents/${caminho}${
            metodo === 'GET' ? `?ref=${GITHUB_CONFIG.branch}` : ''
        }`;

        const headers = {
            Accept: 'application/vnd.github+json',
            Authorization: `Bearer ${token}`,
            'X-GitHub-Api-Version': '2022-11-28'
        };
        if (corpo) headers['Content-Type'] = 'application/json';

        const resposta = await fetch(url, {
            method: metodo,
            headers,
            body: corpo ? JSON.stringify(corpo) : undefined
        });

        if (!resposta.ok) {
            const erro = await resposta.json().catch(() => ({}));
            const falha = new Error(erro.message || `Erro ${resposta.status}`);
            falha.status = resposta.status;
            throw falha;
        }
        return resposta.json();
    }

    function mensagemErroGitHub(status) {
        if (status === 401) return 'Token do GitHub inválido ou expirado. Gere um novo com permissão "Contents: Read and write".';
        if (status === 403) return 'Token sem permissão ou limite de requisições atingido no GitHub.';
        if (status === 404) return 'Repositório ou arquivo não encontrado. Confira a configuração em GITHUB_CONFIG.';
        if (status === 409) return 'Conflito de versão no arquivo. Tente salvar novamente.';
        return 'Falha ao gravar no GitHub. Verifique sua conexão e o token.';
    }

    /**
     * Grava o novo modelo no arquivo modelos-android.json do repositório
     */
    async function salvarModeloNoGitHub(novoModelo) {
        const tokenInformado = adminToken ? adminToken.value.trim() : '';
        const token = tokenInformado || obterTokenGitHub();
        if (!token) {
            const erro = new Error('Informe o token do GitHub para gravar no repositório.');
            erro.friendly = true;
            throw erro;
        }

        let listaAtual = [];
        let sha = null;

        try {
            const arquivo = await githubApi(GITHUB_CONFIG.path, 'GET', null, token);
            sha = arquivo.sha || null;
            listaAtual = arquivo.content ? JSON.parse(base64Decode(arquivo.content)) : [];
            if (!Array.isArray(listaAtual)) listaAtual = [];
        } catch (err) {
            if (err.status !== 404) throw err; // 404: arquivo ainda não existe → será criado
        }

        if (listaAtual.some((m) => normalizarModelo(m.modelo) === normalizarModelo(novoModelo.modelo))) {
            const erro = new Error('Já existe um modelo com esse nome no repositório.');
            erro.friendly = true;
            throw erro;
        }

        const novaLista = [...listaAtual, novoModelo];
        const corpo = {
            message: `feat: adiciona modelo Android ${novoModelo.modelo}`,
            content: base64Encode(`${JSON.stringify(novaLista, null, 2)}\n`),
            branch: GITHUB_CONFIG.branch
        };
        if (sha) corpo.sha = sha;

        await githubApi(GITHUB_CONFIG.path, 'PUT', corpo, token);
        if (tokenInformado) guardarTokenGitHub(tokenInformado);
        return novaLista;
    }

    async function salvarModelo() {
        if (!adminModelo || !adminPreco || !adminEntrada) return;

        const nome = adminModelo.value.trim();
        const preco = parseCurrency(adminPreco.value);
        const entrada = parseCurrency(adminEntrada.value);

        if (!nome) {
            statusAdmin('Informe o modelo do celular.', 'error');
            adminModelo.focus();
            return;
        }
        if (!(preco > 0)) {
            statusAdmin('Informe o preço do celular.', 'error');
            adminPreco.focus();
            return;
        }
        if (entrada < 0) {
            statusAdmin('Informe o valor de entrada (mínimo do modelo).', 'error');
            adminEntrada.focus();
            return;
        }

        adminBtnSalvar.disabled = true;
        adminBtnSalvar.textContent = 'Salvando...';
        statusAdmin('Gravando no repositório...', 'info');

        try {
            const lista = await salvarModeloNoGitHub({
                modelo: nome,
                preco: Math.round(preco * 100) / 100,
                entrada: Math.round(entrada * 100) / 100
            });

            modelosAndroid = lista;
            preencherSeletorModelos();

            adminModelo.value = '';
            adminPreco.value = '';
            adminEntrada.value = '';
            statusAdmin(`✅ Modelo "${nome}" salvo no repositório!`, 'success');

            if (seletorModeloAndroid) {
                seletorModeloAndroid.value = nome;
                aplicarModeloSelecionado();
            }
        } catch (err) {
            const texto = err && err.friendly ? err.message : mensagemErroGitHub(err && err.status);
            statusAdmin(texto || (err && err.message) || 'Falha ao salvar o modelo.', 'error');
        } finally {
            adminBtnSalvar.disabled = false;
            adminBtnSalvar.textContent = 'Salvar no GitHub';
        }
    }

    if (adminBtnSalvar) adminBtnSalvar.addEventListener('click', salvarModelo);

    if (adminModelo) {
        adminModelo.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                salvarModelo();
            }
        });
    }

    /**
     * Rede de segurança: copia o JSON atualizado para colar manualmente no GitHub
     */
    if (adminBtnCopiarJson) {
        adminBtnCopiarJson.addEventListener('click', async () => {
            const nome = adminModelo ? adminModelo.value.trim() : '';
            const preco = adminPreco ? parseCurrency(adminPreco.value) : 0;
            const entrada = adminEntrada ? parseCurrency(adminEntrada.value) : 0;

            const lista = [...modelosAndroid];
            if (nome && preco > 0 && !lista.some((m) => normalizarModelo(m.modelo) === normalizarModelo(nome))) {
                lista.push({ modelo: nome, preco, entrada });
            }

            const copiado = await copyToClipboard(`${JSON.stringify(lista, null, 2)}\n`);
            statusAdmin(
                copiado
                    ? 'JSON copiado! Cole no arquivo modelos-android.json do GitHub e comitte.'
                    : 'Não foi possível copiar automaticamente.',
                copiado ? 'success' : 'error'
            );
        });
    }

    // Modal de alertas
    const messageBox = document.getElementById('messageBox');
    const messageTitle = document.getElementById('messageTitle');
    const messageText = document.getElementById('messageText');
    const messageOkBtn = document.getElementById('messageOkBtn');

    // Armazena dados da última simulação realizada
    let ultimoCalculo = null;
    let athinaCalcTimer = null;

    /**
     * Formata um número para o padrão brasileiro (ex: 1250.5 -> "1.250,50")
     */
    function formatNumber(value) {
        return Number(value || 0).toLocaleString('pt-BR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    /**
     * Extrai valor float de uma string formatada
     */
    function parseCurrency(str) {
        if (!str || typeof str !== 'string') return 0;
        const cleaned = str.replace(/[^\d]/g, '');
        if (!cleaned) return 0;
        return parseFloat(cleaned) / 100;
    }

    /**
     * Formata uma data para o padrão brasileiro (dd/mm/aaaa)
     */
    function formatDateBR(date) {
        const d = String(date.getDate()).padStart(2, '0');
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const y = date.getFullYear();
        return `${d}/${m}/${y}`;
    }

    /**
     * Regra de negócio do Calendário Paymobi:
     * - Dias 1 a 10  -> dia 30 no mesmo mês (se o mês tiver 30 dias)
     * - Dias 11 a 20 -> dia 10 no mês seguinte
     * - Dias 21 a 31 -> dia 20 no mês seguinte
     */
    function calcularPrimeiroPagamento(dataCompra) {
        if (!dataCompra) return null;

        const day = dataCompra.getDate();
        let month = dataCompra.getMonth();
        let year = dataCompra.getFullYear();
        let payDay;

        if (day >= 1 && day <= 10) {
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            if (daysInMonth < 30) return null;
            payDay = 30;
        } else if (day >= 11 && day <= 20) {
            payDay = 10;
            month += 1;
        } else {
            payDay = 20;
            month += 1;
        }

        if (month > 11) {
            month = 0;
            year += 1;
        }

        return new Date(year, month, payDay);
    }

    /**
     * Atualiza a exibição da data do 1º pagamento com base na data atual
     */
    function atualizarPrimeiroPagamento() {
        if (!primeiroPagamentoSpan) return;

        const hoje = new Date();
        const dataCompra = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
        const pagamento = calcularPrimeiroPagamento(dataCompra);
        primeiroPagamentoSpan.textContent = pagamento ? formatDateBR(pagamento) : '--/--/----';
    }

    /**
     * Formata CPF no padrão 000.000.000-00
     */
    function formatarCPF(valor) {
        const digits = String(valor || '').replace(/\D/g, '').slice(0, 11);
        if (digits.length > 9) {
            return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
        }
        if (digits.length > 6) {
            return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
        }
        if (digits.length > 3) {
            return `${digits.slice(0, 3)}.${digits.slice(3)}`;
        }
        return digits;
    }

    /**
     * Valida CPF (11 dígitos, não repete e confere dígitos verificadores)
     */
    function validarCPF(cpf) {
        const digits = String(cpf || '').replace(/\D/g, '');
        if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;

        let sum = 0;
        for (let i = 0; i < 9; i++) sum += parseInt(digits[i], 10) * (10 - i);
        let d1 = 11 - (sum % 11);
        if (d1 >= 10) d1 = 0;
        if (d1 !== parseInt(digits[9], 10)) return false;

        sum = 0;
        for (let i = 0; i < 10; i++) sum += parseInt(digits[i], 10) * (11 - i);
        let d2 = 11 - (sum % 11);
        if (d2 >= 10) d2 = 0;
        return d2 === parseInt(digits[10], 10);
    }

    /**
     * Valida o campo de CPF (vazio é permitido; preenchido precisa ser válido)
     */
    function validarCampoCPF(mostrarErro = true) {
        if (!cpfInput) return true;
        const valor = cpfInput.value.trim();
        const valido = valor === '' || validarCPF(valor);
        const exibirErro = mostrarErro && !valido;
        if (cpfError) cpfError.classList.toggle('hidden', !exibirErro);
        cpfInput.classList.toggle('input-error', exibirErro);
        if (exibirErro) {
            cpfInput.setAttribute('aria-invalid', 'true');
        } else {
            cpfInput.removeAttribute('aria-invalid');
        }
        return valido;
    }

    if (cpfInput) {
        cpfInput.addEventListener('input', () => {
            cpfInput.value = formatarCPF(cpfInput.value);
            validarCampoCPF(false);
        });
        cpfInput.addEventListener('blur', () => {
            if (!cpfInput.value.trim()) return;
            const valido = validarCampoCPF(true);
            falarAthina(valido ? 'CPF válido!' : 'Confere esse CPF?', {
                tom: valido ? 'sucesso' : 'erro',
                gesto: valido ? 'sucesso' : 'erro',
                prioridade: 2
            });
        });
    }

    /**
     * Máscara monetária dinâmica em tempo real (R$ 0,00)
     */
    function applyCurrencyMask(input) {
        input.addEventListener('input', (e) => {
            const digits = e.target.value.replace(/\D/g, '');
            if (digits === '') {
                e.target.value = '';
                return;
            }
            const floatVal = parseFloat(digits) / 100;
            e.target.value = `R$ ${formatNumber(floatVal)}`;
        });
    }

    applyCurrencyMask(precoCelularInput);
    applyCurrencyMask(entradaInput);

    /**
     * Exibe o modal de alerta amigável
     */
    function showMessage(message, title = 'Atenção') {
        if (messageTitle) messageTitle.textContent = title;
        if (messageText) messageText.textContent = message;
        if (messageBox) {
            messageBox.classList.add('active');
            if (messageOkBtn) messageOkBtn.focus();
        }
    }

    /**
     * Regra Apple: o preço do celular é limitado a R$ 6.000,00
     */
    function aplicarLimitePrecoApple() {
        if (plataformaSelecionada !== 'Apple' || !precoCelularInput) return;

        const preco = parseCurrency(precoCelularInput.value);
        if (preco > LIMITE_PRECO_APPLE) {
            precoCelularInput.value = `R$ ${formatNumber(LIMITE_PRECO_APPLE)}`;
            if (!avisoLimitePrecoExibido) {
                avisoLimitePrecoExibido = true;
                falarAthina('Teto Apple ajustado!', {
                    tom: 'atencao',
                    gesto: 'atencao',
                    prioridade: 3,
                    duracao: 3600
                });
                showMessage(
                    `Na aba Apple, o preço do celular é limitado a R$ ${formatNumber(LIMITE_PRECO_APPLE)}. Ajustamos o valor para o máximo permitido.`,
                    'Limite de Preço Apple'
                );
            }
        }
    }

    /**
     * Regra Apple: a entrada nunca pode ficar abaixo de 45% do preço
     * @param {boolean} mostrarAviso - Exibe o modal informando o ajuste automático
     * @returns {boolean} - true caso o valor tenha sido corrigido
     */
    function aplicarEntradaMinimaApple(mostrarAviso = false) {
        const preco = parseCurrency(precoCelularInput ? precoCelularInput.value : '');
        if (preco <= 0 || !entradaInput) return false;

        const minEntrada = Math.round(preco * 0.45 * 100) / 100;
        const entradaAtual = parseCurrency(entradaInput.value);

        if (!entradaInput.value || entradaAtual < minEntrada - 0.001) {
            entradaInput.value = `R$ ${formatNumber(minEntrada)}`;
            entradaManualMaior = false;
            if (mostrarAviso) {
                showMessage(
                    `Para aparelhos Apple, o valor mínimo de entrada é de 45% (R$ ${formatNumber(minEntrada)}). Ajustamos o campo para o valor mínimo permitido.`,
                    'Entrada Mínima Apple'
                );
            }
            return true;
        }
        return false;
    }

    /**
     * Regra Apple: o preço do celular estipula a entrada mínima de 45%
     */
    if (precoCelularInput) {
        precoCelularInput.addEventListener('focus', () => {
            avisoLimitePrecoExibido = false;
        });

        precoCelularInput.addEventListener('input', () => {
            if (plataformaSelecionada !== 'Apple') return;

            aplicarLimitePrecoApple();

            const preco = parseCurrency(precoCelularInput.value);
            if (preco > 0) {
                const minEntrada = Math.round(preco * 0.45 * 100) / 100;
                const entradaAtual = parseCurrency(entradaInput.value);
                if (!entradaManualMaior || entradaAtual < minEntrada - 0.001) {
                    entradaInput.value = `R$ ${formatNumber(minEntrada)}`;
                    if (entradaAtual < minEntrada - 0.001) {
                        entradaManualMaior = false;
                    }
                }
            } else {
                if (!entradaManualMaior) {
                    entradaInput.value = '';
                }
            }
        });
    }

    /**
     * Regra Apple: Permite entrada maior que 45%, mas não permite menor que 45%
     */
    if (entradaInput) {
        entradaInput.addEventListener('input', () => {
            if (plataformaSelecionada === 'Apple') {
                const preco = parseCurrency(precoCelularInput.value);
                if (preco > 0) {
                    const minEntrada = Math.round(preco * 0.45 * 100) / 100;
                    const entradaAtual = parseCurrency(entradaInput.value);
                    if (entradaAtual > minEntrada) {
                        entradaManualMaior = true;
                    } else if (entradaAtual <= minEntrada) {
                        entradaManualMaior = false;
                    }
                }
            }
        });

        entradaInput.addEventListener('blur', () => {
            // Android: entrada mínima do modelo escolhido (pode ser aumentada)
            if (plataformaSelecionada === 'Android') {
                const ajustou = aplicarEntradaMinimaAndroid(true);
                if (ajustou) {
                    calculateAmortization(false);
                    falarAthina('Ajustei p/ entrada mínima!', {
                        tom: 'atencao',
                        gesto: 'atencao',
                        prioridade: 2
                    });
                } else if (parseCurrency(entradaInput.value) > 0) {
                    falarAthina('Entrada definida!', { tom: 'neutro', gesto: 'explicando', prioridade: 1 });
                }
                return;
            }

            if (plataformaSelecionada !== 'Apple') return;

            const preco = parseCurrency(precoCelularInput.value);
            if (preco > 0) {
                const ajustou = aplicarEntradaMinimaApple(true);
                if (ajustou) {
                    calculateAmortization(false);
                    falarAthina('Entrada mínima Apple: 45%!', {
                        tom: 'atencao',
                        gesto: 'atencao',
                        prioridade: 2
                    });
                } else if (parseCurrency(entradaInput.value) > 0) {
                    falarAthina('Entrada definida!', { tom: 'neutro', gesto: 'explicando', prioridade: 1 });
                }
            } else if (entradaInput.value && parseCurrency(entradaInput.value) > 0) {
                falarAthina('Informe o preço primeiro!', {
                    tom: 'atencao',
                    gesto: 'atencao',
                    prioridade: 2
                });
                showMessage(
                    'Por favor, informe primeiro o Preço do Celular para estipular a entrada mínima de 45%.',
                    'Preço Necessário'
                );
                entradaInput.value = '';
                if (precoCelularInput) precoCelularInput.focus();
            }
        });
    }

    /**
     * Fecha o modal de alerta
     */
    function closeMessage() {
        if (messageBox) {
            messageBox.classList.remove('active');
        }
    }

    if (messageOkBtn) messageOkBtn.addEventListener('click', closeMessage);
    if (messageBox) {
        messageBox.addEventListener('click', (e) => {
            if (e.target === messageBox) closeMessage();
        });
    }

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (adminModal && adminModal.classList.contains('active')) {
                fecharAdminModal();
            }
            if (messageBox && messageBox.classList.contains('active')) {
                closeMessage();
            }
            if (popoverInfoPreco && !popoverInfoPreco.classList.contains('hidden')) {
                alternarPopoverInfoPreco(false);
            }
        }
    });

    /**
     * Permite disparar o cálculo teclando Enter nos campos
     */
    [modeloCelularInput, precoCelularInput, entradaInput].forEach((input) => {
        if (input) {
            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    calculateAmortization(true);
                }
            });
        }
    });

    if (limparBtn) {
        limparBtn.addEventListener('click', () => {
            clearTimeout(athinaCalcTimer);
            athinaCalcTimer = null;
            limparFormularioEResultados();
            atualizarOpcoesParcelas();
            falarAthina('Tudo limpo! Vamos de novo?', {
                tom: 'saudacao',
                gesto: 'saudacao',
                prioridade: 2
            });
            if (modeloCelularInput) modeloCelularInput.focus();
        });
    }

    if (calcularBtn) {
        calcularBtn.addEventListener('click', () => {
            calculateAmortization(true);
            const temResultado =
                ultimoCalculo && totalFinanciamentoSpan && totalFinanciamentoSpan.textContent.trim() !== 'R$ 0,00';
            if (temResultado) {
                if (window.Athina && typeof window.Athina.pensar === 'function') {
                    window.Athina.pensar(0.95);
                }
                clearTimeout(athinaCalcTimer);
                athinaCalcTimer = setTimeout(() => {
                    athinaCalcTimer = null;
                    if (!ultimoCalculo) return;
                    falarAthina('Simulação pronta! Confira o resultado!', {
                        tom: 'sucesso',
                        gesto: 'sucesso',
                        prioridade: 2,
                        duracao: 4000
                    });
                    if (window.Athina && pagamentoParcelaSpan) {
                        window.Athina.olharPara(pagamentoParcelaSpan, 2.0);
                    }
                    if (window.Athina && typeof window.Athina.celebrar === 'function') {
                        window.Athina.celebrar({ quantidade: 20, intensidade: 1.05 });
                    }
                }, 620);
            } else {
                const semPreco = !(parseCurrency(precoCelularInput ? precoCelularInput.value : '') > 0);
                falarAthina(semPreco ? 'Faltou o preço do celular!' : 'Confira os dados da simulação!', {
                    tom: 'atencao',
                    gesto: 'atencao',
                    prioridade: 2
                });
            }
        });
    }

    /**
     * Alterna a visibilidade da Tabela de Amortização
     */
    if (toggleTableBtn && amortizationSection) {
        toggleTableBtn.addEventListener('click', () => {
            const isHidden = amortizationSection.classList.contains('hidden');
            if (isHidden) {
                amortizationSection.classList.remove('hidden');
                toggleTableBtn.innerHTML = `
                    <svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18"></path>
                    </svg>
                    Ocultar Tabela de Amortização
                `;
            } else {
                amortizationSection.classList.add('hidden');
                toggleTableBtn.innerHTML = `
                    <svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                    </svg>
                    Ver Tabela de Amortização
                `;
            }
        });
    }

    /**
     * Copia texto com suporte universal (Clipboard API com fallback seguro via execCommand)
     */
    async function copyToClipboard(text) {
        if (navigator.clipboard && window.isSecureContext) {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch (err) {
                // Fallback caso a permissão do clipboard seja negada
            }
        }

        try {
            const textArea = document.createElement('textarea');
            textArea.value = text;
            textArea.style.position = 'fixed';
            textArea.style.left = '-999999px';
            textArea.style.top = '-999999px';
            textArea.setAttribute('readonly', '');
            document.body.appendChild(textArea);
            textArea.focus();
            textArea.select();
            const successful = document.execCommand('copy');
            document.body.removeChild(textArea);
            return successful;
        } catch (err) {
            return false;
        }
    }

    /**
     * Limpa apenas os resultados da tela e invalida a simulação
     */
    function limparResultadosApenas() {
        if (valorEntradaSpan) valorEntradaSpan.textContent = 'R$ 0,00';
        if (pagamentoParcelaSpan) pagamentoParcelaSpan.textContent = 'R$ 0,00';
        if (totalFinanciamentoSpan) totalFinanciamentoSpan.textContent = 'R$ 0,00';

        if (amortizationTableBody) amortizationTableBody.innerHTML = '';
        if (totalJurosSpan) totalJurosSpan.textContent = '';
        if (totalAmortizacaoSpan) totalAmortizacaoSpan.textContent = '';
        if (totalPagamentoSpan) totalPagamentoSpan.textContent = '';

        ultimoCalculo = null;

        if (copiarResumoBtn) {
            copiarResumoBtn.classList.add('hidden');
        }
        cancelarLembreteCopiaAthina();
    }

    /**
     * Animação suave ao atualizar valores dinamicamente
     */
    function animarAtualizacao(elemento) {
        if (!elemento) return;
        elemento.classList.remove('animar-valor');
        void elemento.offsetWidth;
        elemento.classList.add('animar-valor');
    }

    /**
     * Cálculo de amortização seguindo a regra original da Tabela Price
     * @param {boolean} isManual - Define se foi disparado manualmente (botão/Enter) ou em tempo real
     */
    function calculateAmortization(isManual = false) {
        const modeloCelular = modeloCelularInput ? modeloCelularInput.value.trim() : '';
        let precoCelular = parseCurrency(precoCelularInput ? precoCelularInput.value : '');
        let entrada = parseCurrency(entradaInput ? entradaInput.value : ''); // Padrão 0 caso vazio
        const taxaMensal = (plataformaSelecionada === 'Apple' ? TAXA_MENSAL_APPLE : TAXA_MENSAL_ANDROID) / 100;
        const numeroParcelas = numeroParcelasInput ? parseInt(numeroParcelasInput.value, 10) : 6;

        // Mantém o badge de entrada mínima do modelo Android sempre atualizado
        atualizarBadgeMinEntradaAndroid();

        // Validação de Preço do Celular
        if (isNaN(precoCelular) || precoCelular <= 0) {
            limparResultadosApenas();
            if (isManual) {
                showMessage('Por favor, insira o preço do celular.', 'Campo Obrigatório');
                if (precoCelularInput) precoCelularInput.focus();
            }
            return;
        }

        // Limite de preço da aba Apple (R$ 6.000,00)
        if (plataformaSelecionada === 'Apple' && precoCelular > LIMITE_PRECO_APPLE) {
            precoCelular = LIMITE_PRECO_APPLE;
            if (precoCelularInput) precoCelularInput.value = `R$ ${formatNumber(LIMITE_PRECO_APPLE)}`;
            if (isManual) {
                showMessage(
                    `Na aba Apple, o preço do celular é limitado a R$ ${formatNumber(LIMITE_PRECO_APPLE)}. Ajustamos o valor para o máximo permitido.`,
                    'Limite de Preço Apple'
                );
            }
        }

        // Validação da Entrada conforme a plataforma
        if (plataformaSelecionada === 'Apple') {
            const minEntrada = Math.round(precoCelular * 0.45 * 100) / 100;
            if (isNaN(entrada) || entrada < minEntrada - 0.001) {
                if (isManual) {
                    aplicarEntradaMinimaApple(true);
                    entrada = parseCurrency(entradaInput ? entradaInput.value : '');
                } else {
                    limparResultadosApenas();
                    return;
                }
            }
        } else {
            // Android: respeita a entrada mínima do modelo (aumentar é livre)
            const minEntradaAndroid = minEntradaAndroidAtual();
            if (minEntradaAndroid > 0 && (isNaN(entrada) || entrada < minEntradaAndroid - 0.001)) {
                if (isManual) {
                    aplicarEntradaMinimaAndroid(true);
                    entrada = parseCurrency(entradaInput ? entradaInput.value : '');
                } else {
                    limparResultadosApenas();
                    return;
                }
            }

            if (isNaN(entrada) || entrada < 0) {
                limparResultadosApenas();
                if (isManual) {
                    showMessage('O valor da entrada não pode ser negativo.', 'Valor Inválido');
                    if (entradaInput) entradaInput.focus();
                }
                return;
            }
        }

        if (entrada >= precoCelular) {
            limparResultadosApenas();
            if (isManual) {
                showMessage(
                    'O valor da entrada não pode ser igual ou maior que o preço do crediário.',
                    'Atenção'
                );
                if (entradaInput) entradaInput.focus();
            }
            return;
        }

        // Financiamento = preço (teto) − entrada.
        // Ex.: R$ 6.000,00 − R$ 2.700,00 (45%) = R$ 3.300,00 financiados.
        const valorFinanciado = precoCelular - entrada;
        if (valorEntradaSpan) valorEntradaSpan.textContent = `R$ ${formatNumber(entrada)}`;

        // Limpa os resultados anteriores da tabela
        if (amortizationTableBody) amortizationTableBody.innerHTML = '';
        let totalJuros = 0;
        let totalAmortizacao = 0;
        let totalPagamento = 0;
        let saldoDevedor = valorFinanciado;

        // Cálculo do pagamento mensal usando a fórmula da Tabela Price
        let pagamentoMensal;
        if (taxaMensal === 0) {
            pagamentoMensal = valorFinanciado / numeroParcelas;
        } else {
            pagamentoMensal = valorFinanciado * (taxaMensal * Math.pow((1 + taxaMensal), numeroParcelas)) / (Math.pow((1 + taxaMensal), numeroParcelas) - 1);
        }

        for (let i = 1; i <= numeroParcelas; i++) {
            const juros = saldoDevedor * taxaMensal;
            let amortizacao = pagamentoMensal - juros;
            
            if (i === numeroParcelas) {
                amortizacao = saldoDevedor;
                pagamentoMensal = juros + amortizacao;
            }

            saldoDevedor -= amortizacao;
            if (saldoDevedor < 0.01 && i === numeroParcelas) { 
                saldoDevedor = 0;
            }

            totalJuros += juros;
            totalAmortizacao += amortizacao;
            totalPagamento += pagamentoMensal;

            if (amortizationTableBody) {
                const row = amortizationTableBody.insertRow();
                row.className = i % 2 === 0 ? 'bg-slate-50' : 'bg-white';

                const cellNum = row.insertCell();
                cellNum.className = 'py-2.5 px-3 text-left font-medium text-slate-700';
                cellNum.textContent = i;

                const cellJuros = row.insertCell();
                cellJuros.className = 'py-2.5 px-3 text-right text-slate-600';
                cellJuros.textContent = `R$ ${formatNumber(juros)}`;

                const cellAmort = row.insertCell();
                cellAmort.className = 'py-2.5 px-3 text-right text-slate-600';
                cellAmort.textContent = `R$ ${formatNumber(amortizacao)}`;

                const cellPag = row.insertCell();
                cellPag.className = 'py-2.5 px-3 text-right font-semibold text-slate-800';
                cellPag.textContent = `R$ ${formatNumber(pagamentoMensal)}`;

                const cellSaldo = row.insertCell();
                cellSaldo.className = 'py-2.5 px-3 text-right text-slate-500';
                cellSaldo.textContent = `R$ ${formatNumber(saldoDevedor)}`;
            }
        }

        // Valor da Parcela por Mês (seguindo a regra original: (totalPagamento / numeroParcelas) * 2)
        const valorParcela = (totalPagamento / numeroParcelas) * 2;
        if (pagamentoParcelaSpan) {
            pagamentoParcelaSpan.textContent = `R$ ${formatNumber(valorParcela)}`;
            animarAtualizacao(pagamentoParcelaSpan);
        }

        if (totalFinanciamentoSpan) {
            totalFinanciamentoSpan.textContent = `R$ ${formatNumber(totalPagamento)}`;
            animarAtualizacao(totalFinanciamentoSpan);
        }

        if (totalJurosSpan) totalJurosSpan.textContent = `R$ ${formatNumber(totalJuros)}`;
        if (totalAmortizacaoSpan) totalAmortizacaoSpan.textContent = `R$ ${formatNumber(totalAmortizacao)}`;
        if (totalPagamentoSpan) totalPagamentoSpan.textContent = `R$ ${formatNumber(totalPagamento)}`;

        // Texto do prazo selecionado
        const prazoLabel = (numeroParcelasInput && numeroParcelasInput.selectedIndex >= 0)
            ? numeroParcelasInput.options[numeroParcelasInput.selectedIndex].text.trim()
            : `${numeroParcelas} parcelas`;

        // Guarda os dados para o botão de cópia
        ultimoCalculo = {
            plataforma: plataformaSelecionada,
            modeloCelular,
            precoCelular,
            entrada,
            valorParcela,
            totalPagamento,
            prazoLabel
        };

        if (copiarResumoBtn) {
            copiarResumoBtn.classList.remove('hidden');
        }
        agendarLembreteCopiaAthina();
    }

    /**
     * Recálculo automático em tempo real ao selecionar parcelas
     */
    if (numeroParcelasInput) {
        numeroParcelasInput.addEventListener('change', () => {
            sincronizarSeletorParcelasVisual();
            calculateAmortization(false);
        });
        numeroParcelasInput.addEventListener('input', () => calculateAmortization(false));
    }

    /**
     * Recálculo automático ao digitar o preço
     */
    if (precoCelularInput) {
        precoCelularInput.addEventListener('input', () => calculateAmortization(false));
    }

    /**
     * Recálculo automático ao alterar a entrada
     */
    if (entradaInput) {
        entradaInput.addEventListener('input', () => calculateAmortization(false));
        entradaInput.addEventListener('blur', () => calculateAmortization(false));
    }

    /**
     * Atualização do modelo no objeto da última simulação
     */
    if (modeloCelularInput) {
        modeloCelularInput.addEventListener('input', () => {
            if (ultimoCalculo) {
                ultimoCalculo.modeloCelular = modeloCelularInput.value.trim();
            }
        });
    }

    /**
     * Copia o resumo dos dados para o colaborador colar na Paymobi
     */
    if (copiarResumoBtn) {
        copiarResumoBtn.addEventListener('click', async () => {
            if (!ultimoCalculo) return;

            const cpfValor = cpfInput ? cpfInput.value.trim() : '';
            if (!validarCampoCPF(true)) {
                showMessage(
                    'Informe um CPF válido ou deixe o campo vazio para copiar o resumo.',
                    'CPF Inválido'
                );
                if (cpfInput) cpfInput.focus();
                return;
            }

            const now = new Date();
            const dataHora = `${now.toLocaleDateString('pt-BR')} às ${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
            const dataPagamento = primeiroPagamentoSpan ? primeiroPagamentoSpan.textContent.trim() : '--/--/----';
            const iconeAparelho = ultimoCalculo.plataforma === 'Apple' ? '🍎' : '📱';
            const nomeAparelho = ultimoCalculo.modeloCelular || (ultimoCalculo.plataforma === 'Apple' ? 'iPhone' : 'Smartphone Android');
            const cpfLinha = cpfValor ? `\n▫️ *CPF:* ${cpfValor}` : '';

            const textoResumo = 
`🟢 *RESUMO DE FINANCIAMENTO • PAYMOBI* 🟢
━━━━━━━━━━━━━━━━━━━━━━━
${iconeAparelho} *Aparelho:* ${nomeAparelho}
📅 *Data:* ${dataHora}
━━━━━━━━━━━━━━━━━━━━━━━

📋 *DADOS DA NEGOCIAÇÃO:*
▫️ *Preço do Aparelho:* R$ ${formatNumber(ultimoCalculo.precoCelular)}
▫️ *Valor da Entrada:* R$ ${formatNumber(ultimoCalculo.entrada)}
▫️ *Prazo Escolhido:* ${ultimoCalculo.prazoLabel}${cpfLinha}

💳 *PLANO DE PAGAMENTO:*
▫️ *Parcela por Mês:* R$ ${formatNumber(ultimoCalculo.valorParcela)}
▫️ *Total do Financiamento:* R$ ${formatNumber(ultimoCalculo.totalPagamento)}
▫️ *1º Pagamento:* ${dataPagamento}
━━━━━━━━━━━━━━━━━━━━━━━
💰 *VALOR DA PARCELA MENSAL:*
👉 *R$ ${formatNumber(ultimoCalculo.valorParcela)} / mês*
━━━━━━━━━━━━━━━━━━━━━━━
_Calculadora Nuovo • Gestão de Vendas_ ✨`;

            const copiado = await copyToClipboard(textoResumo);
            if (copiado) {
                marcarSimulacaoCopiadaAthina();
                falarAthina('Resumo copiado p/ Paymobi!', {
                    tom: 'sucesso',
                    gesto: 'sucesso',
                    prioridade: 3
                });
                if (window.Athina && typeof window.Athina.celebrar === 'function') {
                    window.Athina.celebrar({ quantidade: 18, intensidade: 0.95 });
                }
                const originalContent = copiarResumoBtn.innerHTML;
                copiarResumoBtn.innerHTML = `
                    <span class="btn-resumo-icon sucesso" aria-hidden="true">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"></path>
                        </svg>
                    </span>
                    <span class="flex-1 min-w-0 text-left">
                        <span class="block text-sm sm:text-base font-bold leading-tight">Resumo Copiado!</span>
                        <span class="block text-[11px] font-medium text-emerald-700/80 mt-0.5">Pronto para colar no WhatsApp ou Paymobi</span>
                    </span>
                `;
                copiarResumoBtn.classList.add('copiado-sucesso');

                setTimeout(() => {
                    copiarResumoBtn.innerHTML = originalContent;
                    copiarResumoBtn.classList.remove('copiado-sucesso');
                }, 2000);
            } else {
                showMessage('Não foi possível copiar automaticamente para a área de transferência.', 'Erro ao Copiar');
            }
        });
    }

    /**
     * Copia apenas o valor do Total do Financiamento ao clicar no ícone
     */
    if (copiarTotalBtn) {
        copiarTotalBtn.addEventListener('click', async () => {
            const textoTotal = totalFinanciamentoSpan ? totalFinanciamentoSpan.textContent.trim() : '';
            if (!textoTotal || textoTotal === 'R$ 0,00') {
                showMessage('Calcule os valores primeiro para copiar o Total do Financiamento.', 'Atenção');
                return;
            }

            const copiado = await copyToClipboard(textoTotal);
            if (copiado) {
                falarAthina('Valor do total copiado!', {
                    tom: 'sucesso',
                    gesto: 'sucesso',
                    prioridade: 2
                });
                if (window.Athina && typeof window.Athina.celebrar === 'function') {
                    window.Athina.celebrar({ quantidade: 12, intensidade: 0.78 });
                }
                const originalIcon = copiarTotalBtn.innerHTML;
                copiarTotalBtn.innerHTML = `
                    <svg class="w-5 h-5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7"></path>
                    </svg>
                `;
                copiarTotalBtn.classList.add('bg-emerald-50');

                setTimeout(() => {
                    copiarTotalBtn.innerHTML = originalIcon;
                    copiarTotalBtn.classList.remove('bg-emerald-50');
                }, 1500);
            } else {
                showMessage('Não foi possível copiar o valor.', 'Erro ao Copiar');
            }
        });
    }

    /**
     * Integração com o motor modular Live2D da Athina (athina.js)
     */
    function saudacaoPorHorario() {
        const hora = new Date().getHours();
        if (hora >= 5 && hora < 12) return 'Bom dia! Vamos simular?';
        if (hora >= 12 && hora < 18) return 'Boa tarde! Vamos simular?';
        return 'Boa noite! Vamos simular?';
    }

    function assinaturaSimulacaoAtual() {
        if (!ultimoCalculo) return '';
        return [
            ultimoCalculo.plataforma,
            ultimoCalculo.precoCelular.toFixed(2),
            ultimoCalculo.entrada.toFixed(2),
            ultimoCalculo.prazoLabel,
            ultimoCalculo.valorParcela.toFixed(2)
        ].join('|');
    }

    function cancelarLembreteCopiaAthina() {
        clearTimeout(athinaLembreteTimer);
        athinaLembreteTimer = null;
    }

    function marcarSimulacaoCopiadaAthina() {
        ultimaAssinaturaCopiada = assinaturaSimulacaoAtual();
        cancelarLembreteCopiaAthina();
    }

    function agendarLembreteCopiaAthina() {
        cancelarLembreteCopiaAthina();
        const sig = assinaturaSimulacaoAtual();
        if (!sig || sig === ultimaAssinaturaCopiada || sig === ultimaAssinaturaLembrada) return;
        athinaLembreteTimer = setTimeout(() => {
            const atual = assinaturaSimulacaoAtual();
            if (!atual || atual !== sig || atual === ultimaAssinaturaCopiada) return;
            ultimaAssinaturaLembrada = atual;
            falarAthina('Quer copiar o resumo pra Paymobi?', {
                tom: 'info',
                gesto: 'explicando',
                prioridade: 0,
                duracao: 4000
            });
            if (window.Athina && copiarResumoBtn) {
                window.Athina.olharPara(copiarResumoBtn, 2.2);
            }
        }, 18000);
    }

    function falarAthina(texto, opcoes = {}) {
        if (window.AthinaVoice && typeof window.AthinaVoice.falar === 'function') {
            if (window.Athina && typeof window.Athina.prepararBalao === 'function') {
                window.Athina.prepararBalao(texto, opcoes.tom || 'info');
            }
            window.AthinaVoice.falar(texto, opcoes);
            return;
        }
        if (window.Athina && typeof window.Athina.falar === 'function') {
            window.Athina.falar(texto, opcoes);
            return;
        }
        if (!athinaBubble || !athinaFala) return;
        const duracao = typeof opcoes.duracao === 'number' ? opcoes.duracao : 2600;
        athinaFala.textContent = texto;
        athinaBubble.classList.add('visivel');
        clearTimeout(athinaFallbackTimer);
        athinaFallbackTimer = setTimeout(() => athinaBubble.classList.remove('visivel'), duracao);
    }

    // ── Dicas inteligentes após 20 s sem interação ──────────────────────────
    let athinaIdleTimer = null;
    let athinaIdleMostrado = false;
    let athinaCampoDestaque = null;

    function limparDestaqueSugestao() {
        if (athinaCampoDestaque) {
            athinaCampoDestaque.classList.remove('athina-campo-sugerido');
            athinaCampoDestaque = null;
        }
    }

    function destacarCampoSugerido(el, ms = 4200) {
        limparDestaqueSugestao();
        if (!el) return;
        athinaCampoDestaque = el;
        el.classList.add('athina-campo-sugerido');
        setTimeout(() => {
            if (athinaCampoDestaque === el) {
                el.classList.remove('athina-campo-sugerido');
                athinaCampoDestaque = null;
            }
        }, ms);
    }

    function agendarDicaIdle(ms = 20000) {
        clearTimeout(athinaIdleTimer);
        athinaIdleTimer = setTimeout(() => {
            athinaIdleTimer = null;
            sugerirProximoCampoIdle();
        }, ms);
    }

    function sugerirProximoCampoIdle() {
        if (athinaIdleMostrado || document.hidden) return;

        const modalAberto =
            (document.querySelector && document.querySelector('.message-box-overlay.active')) ||
            (adminModal && adminModal.classList.contains('active')) ||
            (popoverInfoPreco && !popoverInfoPreco.classList.contains('hidden'));
        if (modalAberto) {
            agendarDicaIdle(8000);
            return;
        }

        const estadoAthina =
            window.Athina && typeof window.Athina.estado === 'function' ? window.Athina.estado() : null;
        if (estadoAthina && estadoAthina.falando) {
            agendarDicaIdle(5000);
            return;
        }
        if (athinaBubble && athinaBubble.classList.contains('visivel')) {
            agendarDicaIdle(6000);
            return;
        }

        const preco = parseCurrency(precoCelularInput ? precoCelularInput.value : '');
        const entrada = parseCurrency(entradaInput ? entradaInput.value : '');
        let dica = null;

        if (!(preco > 0)) {
            if (plataformaSelecionada === 'Android' && seletorModeloAndroid && !seletorModeloAndroid.value) {
                dica = {
                    texto: 'Escolha um modelo ou digite o preço!',
                    alvo: seletorModeloAndroid,
                    tom: 'info',
                    gesto: 'explicando'
                };
            } else {
                dica = {
                    texto: 'Qual é o preço do celular?',
                    alvo: precoCelularInput,
                    tom: 'info',
                    gesto: 'explicando'
                };
            }
        } else if (plataformaSelecionada === 'Apple') {
            const minEntrada = preco * 0.45;
            if (!(entrada >= minEntrada - 0.001)) {
                dica = {
                    texto: 'Falta a entrada mínima de 45%!',
                    alvo: entradaInput,
                    tom: 'atencao',
                    gesto: 'atencao'
                };
            }
        } else if (!ultimoCalculo) {
            dica = {
                texto: 'Revise os valores para calcular.',
                alvo: calcularBtn,
                tom: 'info',
                gesto: 'explicando'
            };
        }

        if (!dica && cpfInput && cpfInput.value.trim() && !validarCPF(cpfInput.value)) {
            dica = {
                texto: 'Confere esse CPF antes de copiar?',
                alvo: cpfInput,
                tom: 'atencao',
                gesto: 'atencao'
            };
        }
        if (!dica) return;

        athinaIdleMostrado = true;
        destacarCampoSugerido(dica.alvo);
        falarAthina(dica.texto, {
            tom: dica.tom,
            gesto: dica.gesto,
            prioridade: 0,
            duracao: 4200
        });
        if (window.Athina && typeof window.Athina.olharPara === 'function') {
            window.Athina.olharPara(dica.alvo, 2.2);
        }
    }

    function reiniciarDicaIdle() {
        athinaIdleMostrado = false;
        limparDestaqueSugestao();
        agendarDicaIdle(20000);
    }

    ['pointerdown', 'keydown', 'input', 'focusin'].forEach((evento) => {
        document.addEventListener(evento, reiniciarDicaIdle, { passive: true, capture: true });
    });
    agendarDicaIdle(20000);

    // Dicas contextuais com dados reais ao clicar na Athina
    if (window.Athina && typeof window.Athina.definirContexto === 'function') {
        window.Athina.definirContexto(() => {
            const temResultado =
                ultimoCalculo && totalFinanciamentoSpan && totalFinanciamentoSpan.textContent.trim() !== 'R$ 0,00';
            if (temResultado) {
                return {
                    texto: 'Simulação pronta! Só copiar!',
                    tom: 'sucesso',
                    gesto: 'sucesso'
                };
            }
            if (plataformaSelecionada === 'Apple') {
                return {
                    texto: 'Apple: máx. R$ 6.000 e mín. 45%!',
                    tom: 'info',
                    gesto: 'explicando'
                };
            }
            if (seletorModeloAndroid && !seletorModeloAndroid.value) {
                return {
                    texto: 'Escolha um modelo Android!',
                    tom: 'android',
                    gesto: 'explicando'
                };
            }
            return {
                texto: 'Preencha preço e entrada p/ simular!',
                tom: 'saudacao',
                gesto: 'saudacao'
            };
        });
    }

    // Acompanha com olhar real o campo em foco
    [modeloCelularInput, seletorModeloAndroid, precoCelularInput, entradaInput, cpfInput].forEach((el) => {
        if (!el) return;
        el.addEventListener('focus', () => {
            if (window.Athina && typeof window.Athina.olharPara === 'function') {
                window.Athina.olharPara(el, 2.0);
            }
        });
    });

    // Reação antecipada silenciosa ao passar o mouse nos botões principais
    if (calcularBtn) {
        calcularBtn.addEventListener('pointerenter', () => {
            if (!window.Athina) return;
            window.Athina.olharPara(calcularBtn, 1.2);
            window.Athina.reagir('pronta', 'neutro');
        });
    }

    if (copiarResumoBtn) {
        copiarResumoBtn.addEventListener('pointerenter', () => {
            if (!window.Athina) return;
            window.Athina.olharPara(copiarResumoBtn, 1.4);
            window.Athina.reagir('pronta', 'sucesso');
            if (typeof window.Athina.brilharBroche === 'function') {
                window.Athina.brilharBroche();
            }
        });
    }

    if (seletorModeloAndroid) {
        seletorModeloAndroid.addEventListener('change', () => {
            if (seletorModeloAndroid.value) {
                const modelo = buscarModeloPorNome(seletorModeloAndroid.value);
                const nomeModelo = modelo ? modelo.modelo : seletorModeloAndroid.value;
                falarAthina(nomeFaladoModelo(nomeModelo), {
                    tom: 'sucesso',
                    gesto: 'sucesso',
                    prioridade: 1
                });
                if (window.Athina) window.Athina.olharPara(seletorModeloAndroid, 1.8);
            }
        });
    }

    if (precoCelularInput) {
        precoCelularInput.addEventListener('blur', () => {
            const preco = parseCurrency(precoCelularInput.value);
            if (preco > 0) {
                falarAthina('Preço anotado!', {
                    tom: 'neutro',
                    gesto: 'explicando',
                    prioridade: 1
                });
            }
        });
    }

    if (numeroParcelasInput) {
        numeroParcelasInput.addEventListener('change', () => {
            const opt = numeroParcelasInput.options[numeroParcelasInput.selectedIndex];
            if (opt) {
                falarAthina(`Prazo de ${opt.textContent}!`, {
                    tom: 'info',
                    gesto: 'explicando',
                    prioridade: 1
                });
                if (window.Athina && seletorParcelasVisual) {
                    window.Athina.olharPara(seletorParcelasVisual, 1.8);
                }
            }
        });
    }

    /**
     * Relógio e data ao vivo no cabeçalho
     */
    const relogioDataHora = document.getElementById('relogioDataHora');
    let ultimaDataRelogio = '';
    function atualizarRelogio() {
        if (!relogioDataHora) return;
        const agora = new Date();
        const data = agora.toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
        const hora = agora.toLocaleTimeString('pt-BR', { hour12: false });
        relogioDataHora.textContent = `${data} • ${hora}`;

        // Mantém o 1º pagamento sincronizado caso o dia vire com a página aberta
        if (data !== ultimaDataRelogio) {
            ultimaDataRelogio = data;
            atualizarPrimeiroPagamento();
        }
    }
    atualizarRelogio();
    setInterval(atualizarRelogio, 1000);

    // Saudação inicial da Athina conforme o horário
    falarAthina(saudacaoPorHorario(), {
        tom: 'saudacao',
        gesto: 'saudacao',
        duracao: 4500,
        prioridade: 1
    });
});
