# Calculadora Nuovo - Simulador de Financiamento Paymobi 📱

Aplicação web desenvolvida para uso interno de colaboradores, permitindo simular rapidamente os valores de crediário de smartphones na plataforma **Nuovo / Paymobi**.

---

## ✨ Características

- **Seleção de Plataforma (Android / Apple):** 
  - Botões no cabeçalho com caixa deslizante em **vidro autêntico (glass sem fundo sólido)** e ícones com efeito de iluminação ativa (verde brilhante para Android e preto profundo para Apple).
  - **Animações exclusivas:** na aba Android os olhos do ícone se movem; na aba Apple o ícone faz um pulinho suave.
  - **Limpeza Automática:** Ao alternar entre Android e Apple, todos os dados preenchidos e resultados são limpos automaticamente para evitar inconsistências.
- **Layout em Duas Colunas:**
  - Barra superior com relógio/data ao vivo, selo institucional e seletor de plataforma.
  - Coluna esquerda para dados da simulação e coluna direita para o resumo financeiro, com divisor vertical e adaptação empilhada no mobile.
- **Atendente virtual Athina (Canvas 2.5D):**
  - Personagem 3D apoiada na borda do card com sprite atlas (`img/athina-atlas.webp`) e fallback em imagem única.
  - Piscadas em quadros, lip-sync por sílabas, olhar que acompanha o campo em foco, gestos de cabeça, sobrancelhas, cabelo e mão articulada.
  - Balão de fala reativo com mensagens contextuais sobre plataforma, modelo, preços, prazos, CPF, cálculo e cópia do resumo.
  - Clique na personagem para receber uma dica rápida; modo compacto no mobile/tablet e respeito a `prefers-reduced-motion`.
  - **Voz fixa Fola entusiasmada (pt-BR):** ativada por padrão a cada abertura do navegador, com botão discreto de alto-falante ao lado de “Limpar” para desligar/religar durante a sessão (sem trocar voz/tom), usando exclusivamente os áudios locais versionados em `audio/vozes/` (saudações, avisos, dicas, prazos e o nome de cada modelo Android). Lip-sync sincronizado ao áudio real. As gravações usam instrução forte de português brasileiro (sotaque nativo, sem sotaque inglês) e adaptações fonéticas brasileiras para marcas, siglas e modelos no campo `textoTts` do manifesto.
  - **Dicas inteligentes:** após 20 s sem interação, a Athina sugere o próximo campo pendente e destaca o campo na tela.
  - **Reações extras:** expressão pensativa ao calcular, partículas de comemoração no cálculo e nas cópias, além de gestos e entonações por contexto.
- **Botão Limpar Dados:** botão discreto no topo da simulação que limpa todos os campos e resultados, mantendo a plataforma selecionada.
- **Data do 1º Pagamento:** exibida automaticamente abaixo do Total do Financiamento com base na data atual do sistema e na regra do Calendário Paymobi (dias 10, 20 ou 30), sem campo editável.
- **Seletor Visual de Parcelas:** trilho com bolinhas coloridas e animadas por prazo (6 meses em azul, 9 meses em amarelo e 12 meses em verde).
- **Regra de Entrada Mínima da Apple (45%):** 
  - Na seleção Apple, o preço do celular estipula a entrada mínima de 45%, preenchendo automaticamente o campo de entrada.
  - Não é permitido definir uma entrada inferior a 45%, mas entradas maiores são aceitas caso o cliente deseje.
  - No Android, a entrada permanece opcional (podendo ser R$ 0,00 ou qualquer valor).
- **Limite de Preço na Aba Apple (R$ 6.000,00):**
  - O campo **Preço Celular** é limitado a `R$ 6.000,00` somente quando a plataforma Apple está selecionada, exibindo badge, placeholder e aviso ao estourar o limite.
  - **Ícone de 💡 informação** no canto direito do rótulo abre um popover explicativo com a regra completa e um exemplo passo a passo (celular de R$ 6.000,00 → entrada mínima de 45% = R$ 2.700,00 → financiado R$ 3.300,00).
  - No Android não há teto de preço e o ícone não aparece.
- **Identificação do Aparelho:** Campo para informar o **Modelo do Celular** (ex: *Honor X7D 8/256* ou *iPhone 13 128GB*).
- **Catálogo de Modelos Android (versionado no GitHub):**
  - Na aba Android aparece um **seletor de modelos** carregado do arquivo [`modelos-android.json`](./modelos-android.json) do repositório.
  - Escolher o modelo preenche **automaticamente** o preço do celular e a **entrada mínima**, além de atualizar o badge "Mínimo R$ ..." ao lado do campo Entrada.
  - A entrada pode ser **aumentada livremente**; se ficar abaixo do mínimo do modelo, é corrigida no sair do campo, com aviso.
  - Nome digitado manualmente também é reconhecido se existir no catálogo.
- **Botão "+" para cadastrar novos modelos (Área do Administrador):**
  - Ao lado do rótulo "Modelo do Celular" (somente Android), o botão **+ Modelo** abre um modal protegido por **senha de administrador**.
  - Após a senha, informe **modelo, preço e entrada** e clique em **Salvar no GitHub**: o modelo é gravado no `modelos-android.json` via API do GitHub (Contents API) com mensagem de commit automática.
  - Requer um **Personal Access Token** do GitHub com permissão *Contents: Read and write*; ele é pedido uma única vez e fica salvo **somente no localStorage do navegador**, nunca no repositório.
  - Botão de contingência **"Copiar JSON atualizado"** para colar manualmente no GitHub caso a API falhe.
  - ⚠️ A senha de administrador fica no código-fonte (site estático não tem backend) — serve para evitar erro de mão, não como segurança real.
- **Foco no Valor Mensal:** Apresenta de forma destacada o **Valor da Parcela a Pagar por Mês**, com cards de Entrada, Total do Financiamento, CPF e 1º Pagamento.
- **CPF do Cadastro Paymobi:** campo opcional com máscara `000.000.000-00` e validação completa dos dígitos verificadores; CPFs inválidos são bloqueados com aviso antes da cópia.
- **Cópia Rápida Individual e Geral:**
  - Ícone de cópia direta ao lado do **Total do Financiamento**.
  - Botão estilizado para copiar o **Resumo Completo** formatado no padrão profissional para WhatsApp ou Paymobi, incluindo a **data do 1º pagamento** e o **CPF** quando informado.
- **Prazos Disponíveis:**
  - 6 meses (12 parcelas), 9 meses (18 parcelas), 12 meses (24 parcelas) — tanto no Android quanto na Apple
- **Taxa Fixa Oculta:** Taxa fixa de **11,5% ao mês** para Android e Apple, configurada internamente sem poluir a visão do colaborador.
- **Máscara Monetária Automática:** Digitação intuitiva em Real (`R$ 0,00`) com proteção contra falhas em separadores de milhar e centavos.
- **Design Glassmorphism com Preenchimentos Sólidos:**
  - O card principal da calculadora possui efeito **Frosted Glass** translúcido com desfoque profundo (`backdrop-filter`), reflexos de borda e sombra ambiental sobre a imagem de fundo `img/background.jpg`.
  - Todos os campos de preenchimento (inputs e caixas de dados) permanecem **100% sólidos em branco opaco**, sem transparência, garantindo legibilidade e contraste imediatos.
  - O botão de ação **"Calcular Valores"** e o card de destaque mensal adotam o tom **petrol teal metálico** do próprio plano de fundo com tipografia nítida em branco.

---

## 🔊 Voz fixa (Fola • Gemini TTS 3.8 Flash-Lite)

A Athina fala sempre com a **voz Fola em pt-BR, tom entusiasmado**, já ativada por padrão e sem controles para alterar ou desligar. O projeto usa **somente os áudios locais** de `audio/vozes/` (manifesto em `audio/vozes/manifest.json`):

- **49 falas versionadas** → 33 mensagens fixas (saudações, regras Apple, CPF, entrada, cálculo, cópia, dicas, prazos e avisos) + **16 nomes falados dos modelos Android** (somente o nome, ex.: “Motorola G56”; as duas variantes de G06 compartilham o mesmo áudio), todos gerados com `gemini_fola`, idioma `pt-BR` e direção de voz brasileira entusiasmada, com pronúncia adaptada para soletrar marcas e modelos de forma natural no Brasil.
- Nenhuma chamada de voz em tempo de execução: o navegador apenas reproduz os arquivos `.ogg` locais. Falas sem áudio no catálogo mantêm a animação/lip-sync em silêncio.
- Novos modelos cadastrados em `modelos-android.json` devem ter o áudio correspondente adicionado em `audio/vozes/` e registrado no `manifest.json`.

---

## 🚀 Como Executar

Basta abrir o arquivo [`index.html`](./index.html) em qualquer navegador web.

> **Importante:** para que o seletor de modelos Android carregue, sirva a pasta via HTTP
> (ex.: `python3 -m http.server`) ou publique no GitHub Pages — abrindo via `file://`
> o navegador bloqueia a leitura do `modelos-android.json`.

## 📂 Catálogo de modelos Android

O arquivo [`modelos-android.json`](./modelos-android.json) segue este formato:

```json
[
  { "modelo": "Samsung Galaxy A15 128GB", "preco": 1299, "entrada": 400 }
]
```

- `modelo`: nome exibido no seletor
- `preco`: preço do celular em reais
- `entrada`: **valor mínimo** da entrada (o vendedor pode aumentar, nunca diminuir)

Ele pode ser editado manualmente no GitHub ou pelo botão **+ Modelo** dentro da calculadora (aba Android).
