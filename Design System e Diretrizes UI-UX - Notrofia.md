# NOTROFIA — Design System & Diretrizes de UI/UX
**Base de Conhecimento Visual, Ergonômica e de Movimento (Source of Truth)**  
**Versão:** 1.0 (Validada em Protótipo Interativo)  
**Uso:** Regras obrigatórias de interface, interação e consistência para todo o desenvolvimento da aplicação (Tela Principal, Cardio, Importador DSL, Dashboard de Analytics, Heatmap e Configurações).

---

## 1. Filosofia Visual e Regras de Marca (Invioláveis)

### 1.1. Identidade Estética: *Editorial Atlética Minimalista*
O Notrofia une a clareza tátil de um **caderno de bolso de alta precisão** com a contundência funcional de um **instrumento de musculação**.
* **Regra de Ouro:** Máximo poder analítico nos bastidores; mínimo ruído visual durante o treino (`< 3 segundos` por registro com uma única mão).
* **Superfície limpa em repouso:** Quando o usuário não está em transição ou edição, o palco central da tela deve respirar sobre o fundo off-white puro — **sem cards pesados, sem caixas ao redor dos números e sem cronômetros**.

### 1.2. Regras de Naming e Branding
* **Nome Oficial:** `Notrofia`
* **Proibição de Slogan:** A expressão *"Notas + Hipertrofia"* é apenas a origem lúdica do nome durante a concepção e **NUNCA deve aparecer como slogan, subtítulo ou tagline** na interface, no pré-carregamento ou em modais.
* **Assinatura no Rodapé:** `Notrofia` centralizada no eixo vertical principal em `Plus Jakarta Sans Bold`, `15px`, *tracking* `-0.03em`, cor neutra discreta `#B3B0A8`.
* **Assinatura no Splash:** `Notrofia` em `Plus Jakarta Sans ExtraBold`, `28px`, `#161F30`, acompanhada de um ponto final coral (`8×8px`, `#F24E1E`).

### 1.3. Logo Oficial (**Finalista A**)
* **Arquivos oficiais:** `public/logo.png` (`512×512` PNG transparente) e `public/apple-touch-icon.png`.
* **Composição oficial (Flat Minimalista de 3 cores):**
  * **Caderno:** Folha branca arredondada levemente inclinada (`-4°`), contorno uniforme em Navy `#161F30` e **3 argolas no topo** com furos de encadernação em Coral `#F24E1E`.
  * **Halter:** Barra olímpica diagonal ascendente (`-34°`) com **2 anilhas arredondadas chapadas** por extremidade em Navy `#161F30`.
  * **Monograma `N`:** Traço fluido, curvo e orgânico em Coral `#F24E1E` sólido no centro da folha.
* **Restrição estilística:** Sempre flat e limpo — **sem** texturas de pincel seco (*dry-brush*), **sem** reflexos metálicos 3D, **sem** sombras internas pesadas.

---

## 2. Sistema de Cores e Superfícies (Design Tokens)

O padrão visual validado do aplicativo é o **Tema Claro Editorial Off-White** (alta legibilidade sob iluminação forte de academia e estética distinta de bloco de notas):

| Token / Papel | Valor Hex / CSS | Onde Aplicar |
| :--- | :--- | :--- |
| **Canvas Principal** | `#FAF9F5` | Fundo principal de todas as telas (`100dvh`) e Splash |
| **Fundo Externo (Desktop)** | `#F3F2ED` | Moldura externa ao visualizar em telas maiores |
| **Superfície Elevada (Cards/Modais)** | `#FFFFFF` | Cards de Analytics, Popovers, Modais, Inputs focados |
| **Superfície Cerâmica (Botões de Canto)** | `linear-gradient(to bottom, #FFFFFF, #F3F1EB)` | Botões circulares do topo e botão quadrado de técnicas |
| **Superfície Neutra (Pílulas)** | `#ECEAE4` | Pílula `Série X`, abas inativas, badges neutros |
| **Tinta Primária (Navy Profundo)** | `#161F30` / `#161B26` | Títulos, números ativos (`100%`), contorno de ícones |
| **Tinta Secundária** | `#2B303B` / `#5A5E66` | Data no topo, legendas, textos de apoio |
| **Tinta Discreta / Muted** | `#9498A1` / `#B3B0A8` | Setas em repouso, assinatura `Notrofia`, metadados |
| **Acento Primário (Coral Notrofia)** | `#F24E1E` | CTA principal, foco ativo, destaques de série, ícones |
| **Gradiente CTA Primário** | `linear-gradient(to bottom, #F85A28, #EB4615)` | Botão `Registrar Série` e ações primárias de confirmação |
| **Coral Suave (Surface Tint)** | `rgba(242, 78, 30, 0.10)` | Pílula `+2 kg`, item ativo em popovers, eco flutuante |
| **Borda Hairline** | `rgba(0, 0, 0, 0.06)` | `ring-1 ring-black/[0.06]` em botões elevados e cards |

### 2.1. Elevação Tátil Padrão
* **Botões elevados de canto:** `shadow-[0_6px_16px_-4px_rgba(20,24,33,0.12),0_2px_4px_rgba(20,24,33,0.04)] ring-1 ring-black/[0.06]`
* **CTA Principal (`Registrar Série`):** `shadow-[0_8px_18px_-4px_rgba(242,78,30,0.42),inset_0_1px_0_rgba(255,255,255,0.22)]`
* **Popovers / Sheets:** `shadow-[0_12px_30px_-6px_rgba(16,20,30,0.16)] ring-1 ring-black/[0.06]`

### 2.2. Paleta Semântica de Analytics & Heatmap (Tema Off-White)
* 🟩 **Treino Concluído Integralmente:** `#16A34A` (Verde Esmeralda Editorial)
* 🟨 **Treino Realizado com Exercício Pulado (`skipped`):** `#F59E0B` (Âmbar Quente)
* 🟦 **Descanso Planejado / Intervalo Cíclico:** `#CBD5E1` (Ardósia Suave — não penaliza visualmente)
* 🟥 **Ausência Não Planejada:** Fundo transparente `#FAF9F5` com borda tracejada `#161F30` em `22%` de opacidade
* **Série Principal em Gráficos:** Coral `#F24E1E` (curva principal) e Navy `#161F30` (séries comparativas)

---

## 3. Tipografia e Hierarquia

### 3.1. Famílias Tipográficas
* **UI, Títulos e Marca (`--font-display` / `--font-sans`):** `Plus Jakarta Sans` (fallbacks: `Segoe UI Variable Display`, `SF Pro Display`, `-apple-system`, `sans-serif`).
* **Números, Cargas, Reps e Métricas (`--font-numeric`):** `Space Grotesk` (fallbacks: `Bahnschrift`, `DIN Alternate`, `Segoe UI Variable Display`) — **sempre** com `font-variant-numeric: tabular-nums` para evitar tremor horizontal durante contagens.

### 3.2. Escala Oficial
| Elemento | Família | Tamanho | Peso | Tracking |
| :--- | :--- | :--- | :--- | :--- |
| **Números Hero (`Reps`, `Kg/Placas`, `Min`)** | `--font-numeric` | `52px` (`leading-none`) | `600` (SemiBold) | `-0.04em` |
| **Nome do Exercício Ativo** | `--font-display` | `25px` (`27px` vazio) | `700` (`600` vazio) | `-0.035em` |
| **Nome do Treino (`Push`)** | `--font-display` | `18px` | `700` (Bold) | `-0.025em` |
| **Unidades (`Reps`, `Kg`, `Placas`)** | `--font-display` | `17px` | `600` (SemiBold) | `+0.01em` |
| **Placeholder de Treino** | `--font-display` | `16.5px` (itálico) | `500` (Medium) | `-0.01em` |
| **Assinatura Rodapé (`Notrofia`)** | `--font-display` | `15px` | `700` (Bold) | `-0.03em` |
| **Data no Cabeçalho** | `--font-display` | `14.5px` | `500` (Medium) | `-0.01em` |
| **Pílula de Série (`Série 2/3`)** | `--font-display` + `--font-numeric` | `13px` | `600` / `700` | `+0.01em` |
| **CTA Principal (`Registrar Série`)** | `--font-display` | `13px` | `600` (SemiBold) | `-0.01em` |

---

## 4. Grid, Centralização Óptica e Ergonomia (`100dvh`)

### 4.1. Eixo Óptico Central Único (50%)
Toda a tela principal obedece a um **único eixo vertical de simetria rigorosa** para que nenhum elemento "puxe" o olhar para um lado:
* **Estrutura Raiz:** `grid grid-rows-[auto_1fr_auto] h-[100dvh]` sem scroll vertical em uso normal.
* **Cabeçalho Superior:** `grid grid-cols-[48px_1fr_48px] items-center` — trava a **Data** no centro exato.
* **Seletor de Treino e Exercício:** grades simétricas `inline-grid grid-cols-[28px_auto_28px]` / `grid-cols-[32px_auto_32px]` — os chevrons têm pesos simétricos à esquerda e direita.
* **Palco Central:** `flex flex-col items-center justify-center -translate-y-2` (ajuste óptico de ~48% da altura da tela).
* **Seletor `Reps × Carga`:** `grid grid-cols-[1fr_28px_1fr] items-start max-w-[300px]` — trava o multiplicador geométrico **`×`** exatamente nos 50% horizontais.
* **Rodapé:** `grid grid-cols-[1fr_auto_1fr] items-center` — garante que **`Notrofia`** fique rigorosamente alinhada abaixo da pílula `Série`, do `×`, do Exercício, do Treino e da Data, mesmo com o botão `Registrar Série` sendo mais largo que o botão de Técnicas.

### 4.2. Zona do Polegar (Uso com 1 Mão)
* Ações frequentes (`Registrar Série`, `Técnicas Avançadas`, ajuste `^`/`v` e arraste vertical) posicionadas na metade inferior da tela com áreas de toque generosas (`≥ 48px` de altura/largura).

---

## 5. Iconografia e Harmonia dos 4 Cantos

### 5.1. Linguagem Ilustrada Coesa (3 Cantos Icônicos)
Todos os 3 botões icônicos pertencem à **mesma família visual editorial** (tinta Navy `#161F30` + papel/cerâmica `#FFFFFF` + acento Coral `#F24E1E`). É **proibido** misturar ícones genéricos monocromáticos de biblioteca com os ícones autorais nos 3 cantos principais:
1. **Canto Superior Esquerdo (`48×48px`, `rounded-full`):** **Logo Oficial Finalista A** (`public/logo.png`) + badge circular coral contador de séries da sessão no topo direito (`18×18px`, anel `#FAF9F5`). Abre o **Módulo de Logs, Gráficos & Configurações**.
2. **Canto Superior Direito (`48×48px`, `rounded-full`):** **Prancheta/Ficha de Treino em Camadas** (folha traseira `#DCE3EC`, ficha branca inclinada com clipe navy e linhas de séries) + **seta dinâmica curva em Coral `#F24E1E`**. Abre o **Importador de Planilha (DSL)**.
3. **Canto Inferior Esquerdo (`54×54px`, `rounded-[18px]`):** **3 Anilhas Olímpicas em Perspectiva Decrescente** (simbolizando *Drop-set*) cortadas por um **Raio Coral `#F24E1E`** + micro-badge circular coral com raio quando uma técnica estiver armada. Abre o **Popover de Técnicas de Intensidade**.

### 5.2. Regra do Botão Primário (Canto Inferior Direito)
* **NUNCA substituir `Registrar Série` por ícone puro.**
* A pílula laranja sólida com texto curto cria a **assimetria intencional** que ancora o olhar e o polegar direito em `< 0,2s`, eliminando qualquer ambiguidade sob fadiga física (diferenciando claramente "gravar 1 série" de "encerrar treino").

### 5.3. Setas e Marcadores Geométricos Customizados
* **Navegação Horizontal (`NavChevron`):** Chevrons vetoriais limpos (`stroke-width: 2.2`, `linecap: round`), cor `#161B26/50`, acendendo em `#F24E1E` no toque/hover. Nunca usar caracteres brutos `<` / `>`.
* **Incremento/Decremento Vertical (`StepperChevron`):** Setas curvas esculturais largas (`44×16`), `#9498A1` em repouso → `#F24E1E` com deslocamento tátil no toque.
* **Linha Tracejada Editável:** SVG hairline (`stroke-dasharray: 4.5 6.5`, `stroke-width: 2.2`), `#252B36` em repouso → `#F24E1E` durante edição direta ou arraste vertical.
* **Multiplicador (`MultiplyMark`):** `×` geométrico vetorial (`16×16px`), nunca letra `"x"` de texto.

---

## 6. Semântica de Opacidade e Interações de Entrada

### 6.1. Os 3 Níveis Estritos de Opacidade
| Opacidade | Estado Semântico | Comportamento |
| :--- | :--- | :--- |
| **`35%` (`opacity-35`)** | **Vazio / Primeiro Uso** | Placeholders (*"Qual é o treino de hoje?"*, *"Digite o exercício"*). Ao tocar, abre edição imediata em `100%`. |
| **`60%` (`opacity-60`)** | **Herdado / Ghost State** | Valores trazidos da série anterior ou da semana passada (`7 × 30,0`). Permite confirmar em 1 toque no `Registrar Série` sem editar nada. |
| **`100%` (`opacity-100`)** | **Editado / Ativo** | Ao alterar **qualquer** campo (`Reps`, `Kg/Placas` ou `+ kg`), **apenas aquele campo** sobe imediatamente para `100%`. Após clicar em `Registrar Série`, ambos retornam a `60%` para a próxima série. |

### 6.2. Ergonomia Híbrida dos Seletores Numéricos
Cada coluna numérica (`Reps`, `Kg`/`Placas`, ou `Min` em Cardio) deve suportar simultaneamente:
1. **Toque direto no número:** Abre teclado nativo (`inputMode="numeric"` ou `"decimal"`), destaca a linha tracejada em `#F24E1E` e seleciona o texto.
2. **Arraste vertical sobre o número:** Rola suavemente para cima/baixo (`16px` por passo), com micro-vibração háptica (`6ms`) e animação *odometer tick*.
3. **Toque ou Press-and-Hold (`^` / `v`):** Clique simples ajusta 1 passo; segurar (`320ms` delay, `85ms` intervalo) repete continuamente com fluidez.
4. **Swipe Horizontal (`> 36px`):** Arrastar horizontalmente sobre o nome do Treino ou do Exercício avança/recua na fila com a mesma animação das setas.

### 6.3. Alternador Minimalista `Kg` ↔ `Placas` e Peso Composto (`Polia + Halter`)
* **Zero switches adicionais na tela:** O próprio label **`Kg`** abaixo da carga (com sublinhado pontilhado discreto `border-dotted border-[#1E2430]/30`) alterna em 1 toque para **`Placas`**.
* **Persistência por Exercício:** A unidade (`weightUnit: 'kg' | 'plates'`) é gravada em `UserExercise` e restaurada automaticamente nas próximas sessões daquele exercício.
* **Micro-aditivo `+ halter / kg`:**
  * **100% oculto** no modo `Kg`.
  * Quando em **`Placas`**, exibe sob o label (em posição absoluta para **zero deslocamento do eixo central**) o gatilho discreto `+ halter / kg` (`opacity-40`).
  * Ao tocar, converte-se na micro-pílula inline `− +2 kg +` (`bg-[#F24E1E]/10 text-[#E04315]`), persistida em `SetLog.extraWeightKg` e `UserExercise.lastExtraWeightKg`.

### 6.4. Modo Cardio (Mesmo Vocabulário Minimalista)
* Quando o exercício ativo for do tipo `cardio`, o palco central substitui `Reps × Kg` mantendo **100% da estética limpa sem caixas**:
  * **Coluna central única de Tempo (`Min`)** com as mesmas setas esculturais `^`/`v`, dígito `52px` `--font-numeric` (`20`), linha tracejada e label `Min`.
  * **Slider hairline coral** (`5 min` a `120 min`) logo abaixo + presets rápidos discretos em texto (`15m · 20m · 30m · 45m`).
  * **Micro-aditivo opcional `+ km / intensidade`** no mesmo padrão do `+ halter / kg`.

---

## 7. Sistema de Movimento (Motion Design & Coreografias)

Todas as transições usam física responsiva (`cubic-bezier`) sem nunca travar cliques rápidos do usuário:

| Evento | Coreografia Oficial | Duração & Curva |
| :--- | :--- | :--- |
| **1. Pré-Carregamento (`SplashPreloader`)** | Composição sequencial em 4 beats da Logo Finalista A: **(1)** Barra diagonal cresce → **(2)** 4 anilhas deslizam e travam pelas extremidades (internas → externas) → **(3)** Bloco branco entra por cima com mola + 3 argolas/furos estalam em cascata → **(4)** `N` coral é escrito ao vivo via SVG `<mask>` (`pathLength="100"`) → `Notrofia.` revela e cortina sobe. | `~2.1s` total (`exit 350ms`) |
| **2. Troca de Treino (`< Push >`)** | **Arco Orbital de Relógio (`transform-origin: 50% 132px`):** Ao avançar (`>`), treino antigo sai simultaneamente em curva **sentido anti-horário** (`0° → -36°`, `scale 0.86`, `opacity 0`) enquanto o novo entra em arco pela direita (`+36° → -2.5° → 0°`). Espelho exato ao voltar (`<`). | `370–400ms` (`cubic-bezier(0.22, 1.15, 0.36, 1)`) |
| **3. Troca de Exercício (Seta, Swipe, Dot ou Auto-Advance)** | **Box Slide 3D (`perspective: 950px`):** Card antigo desliza para fora (`translateX ∓106%`, `rotateY ∓14deg`, `scale 0.9`) enquanto o próximo desliza colado entrando pelo lado oposto. Uma superfície translúcida `bg-white/75 rounded-3xl` aparece **apenas durante os 430ms do deslize** e volta a ser transparente ao pousar. Acionado também **automaticamente** `420ms` após registrar a última série aprendida (`setNumber >= targetSets`), exceto se `Drop-set`/`Rest-Pause` estiver armado. | `410–430ms` (`cubic-bezier(0.22, 1.06, 0.36, 1)`) |
| **4. Registrar Série (`Série X → X+1`)** | **Destaque Hero Sincronizado:** **(a)** Pílula `Série` expande (`scale 1.24`), acende em **coral sólido `#F24E1E`** com texto branco + **anel expansivo** + **4 micro-faíscas geométricas**; **(b)** Dígito antigo `X` sobe (`translateY -135%`) enquanto `X+1` entra de baixo com mola; **(c)** Eco fantasma (`✓ 7 × 30,0 kg`) flutua acima dos números; **(d)** CTA faz onda coral e morph breve para navy `✓ Registrada`; **(e)** Logo do topo esquerdo dá pulo elástico atualizando o badge; **(f)** Pílula discreta **`Desfazer`** surge acima do rodapé por `3.8s`. | `480–760ms` (não bloqueante) |
| **5. Ajuste Numérico & Popovers** | Micro-tick vertical (`±8px`, `170ms`) a cada incremento; popover de técnicas entra com spring (`origin: bottom left`, `210ms`); badges entram com `badgePop` (`300ms`). | `170–300ms` |

---

## 8. Padrões de Extensão — Estética Editorial *Canvas-First*

Todas as telas secundárias (modais/overlays acessados pelos cantos superiores e folhas de resumo) seguem rigorosamente a mesma linguagem editorial da Tela Principal: **papel limpo `#FAF9F5`, divisórias por filetes sutis (`1px` `rgba(22, 31, 48, 0.08)`), abas *underline* com acento coral `#F24E1E`, tipografia forte e zero textos explicativos genéricos ou "sopa de cards" brancos arredondados.**

### 8.1. Interações Avançadas na Tela Principal
* **Tema Claro, Escuro & Sistema (`Claro | Escuro | Sistema`):** Modo escuro nativo no mesmo ethos editorial (`#111622` Obsidian Navy como canvas principal, tipografia `#FAF9F5` off-white e acento coral `#FF5A28` / `#F24E1E`), controlado via `data-theme="dark"` e variáveis semânticas `--nf-*`.
* **Botão Dinâmico do Canto Superior Direito (Importar ↔ Streak):** Enquanto não há rotina configurada, o botão exibe `Upload` (`Importar`). Assim que o usuário possui treinos salvos, o botão transforma-se no emblema de **Streak** (chama + contador de dias em sequência, com animação ao completar a sessão do dia), abrindo o `StreakPopover` com mini tira de 7 dias, `Recorde` e acesso ao calendário mensal e ao importador.
* **Opção Excepcional `Só Cardio` no Seletor de Treino:** Última órbita no carrossel de treinos do topo (`< Treino >`) permite registrar apenas uma sessão de cardio (`isCardioOnly: true`) em dias de recuperação ou indisposição sem alterar a fila cíclica dos treinos de força, preservando a streak.
* **Swipe Full-Stage Anti-Toque Acidental (*Intent Lock*):** Arrastar horizontalmente em qualquer ponto do palco principal navega entre exercícios; exige intenção direcional (`Δx > 16px`, `Δx > 1.45 × Δy`, distância mínima de commit `54px` ou flick rápido) e trava automaticamente se um input, popover ou scroll de reps/peso estiver ativo.
* **Pílula `Série X` Clicável (Edição Retroativa):** Cada toque na pílula `Série` volta 1 série da sessão atual (`Série 3 → 2 → 1 → fronteira`), carregando os valores reais gravados em opacidade `100%` e convertendo o CTA para **`Atualizar Série`**.
* **Press-and-Hold de 2s para Série Extra (`4/3`):** Segurar o botão `Registrar Série` por `2 segundos` na última série planejada de um exercício exibe barra orgânica de preenchimento no CTA e cria uma série extra excepcional apenas para aquele dia (ex: `Série 4/3 · Extra`), sem alterar o template original.
* **Técnicas Avançadas Fiéis & Observações:** Retenção de fila (`Drop-set`, `Rest-Pause`, `Cluster`) exibe sempre o rótulo exato da técnica escolhida na pílula, no CTA (`Registrar Rest-Pause`, `Registrar Cluster`, `Registrar Drop`) e no histórico, além de permitir notas rápidas inline por série.
* **Quadro Comparativo (`WorkoutComparisonSheet`) & `Compartilhar treino` (`WorkoutShareModal`):** Ao registrar a última série planejada do último exercício do treino, surge folha editorial comparando a sessão atual contra a anterior do mesmo treino (Volume total + `Δ%`, Séries, evolução de **`Força est.`** estimada e comparativo exercício a exercício com contagem de séries `3× · ...`, ocultando métricas irrelevantes de `%` ou `0 kg` em treinos `Só Cardio`). O modal **`Compartilhar treino`** gera PNG `9:16` (`1080×1920`) em **3 layouts selecionáveis (`Editorial` | `Pôster` | `Ficha`)**, com tema claro ou escuro e fundo sólido ou foto anexada.

### 8.2. Modal de Importação (`Rotina` & `Histórico`)
* **Acesso:** Pelo botão `Importar` no topo direito (onboarding) ou dentro de `Ajustes → Rotina e Treinos` e `Ajustes → Backup & Dados` quando a rotina já está configurada.
* **Formato:** *Sheet* editorial em `--nf-canvas` com abas *underline* **`Rotina`** | **`Histórico`**.
* **Aba Rotina:**
  * Alternância de agenda (`Cíclico` vs `Dia da Semana`) respeitada em todos os fluxos, incluindo o botão **`Exemplo`** (com ícone de **Halter**, nunca estrelinhas) e visualização direta da grade semanal (`Dom` a `Sáb`) quando em `Dia da Semana`.
  * Leitura nativa de **`.xlsx` / `.xls`** (SheetJS), **`.json`**, `.csv` e texto livre.
  * Downloads de **Modelo `.xlsx`** e **Modelo `.json`** + botão 1-toque **`Prompt IA`** para formatar fichas externas em JSON.
* **Aba Histórico:**
  * Importação via `.xlsx`, `.json` amigável ou backup completo `.json` do Notrofia, com **Modelo `.xlsx`**, **Modelo `.json`** e **`Prompt IA`** próprio.

### 8.3. Dashboard de Logs, Evolução & Ajustes (Canto Superior Esquerdo)
* **Formato:** *Overlay Screen* em `--nf-canvas` com abas *underline* **`Relatórios`** | **`Histórico`** | **`Ajustes`** e seções separadas por filetes finos diretamente sobre o canvas.
* **Aba Relatórios:**
  1. **KPIs Tipográficos no Topo:** `Sequência` (atual + `rec.`), `Treinos no mês` e `Volume mês`.
  2. **Calendário Mensal de Consistência (`MonthlyConsistencyCalendar`):** Visão de mês calendário (`1–31`) com navegação mensal e toque em qualquer dia registrado para abrir diretamente **`Compartilhar treino`**.
  3. **Gráfico de Progressão por Exercício (`ProgressionChart`):** Filtros `30d` | `90d` | `Tudo`, seleção do treino (`Push`, `Pull`, `Legs`) plotando **todos os exercícios individuais desse treino sobrepostos no mesmo gráfico** (`Δ%` em relação à marca base com linha de referência em `0%`). Tocar em um exercício isola sua curva para inspecionar `Força est.`, `Máx kg` e `Volume`.
  4. **Mais Pulados (`SkippedTracker`) & Cardio (14 dias):** Exibição condicional dos mais pulados + barras em `#F24E1E` para minutos de cardio.
* **Aba Histórico (+ Lazy Linking):**
  * Banner sutil no topo para vinculação em 1 toque ao catálogo PT-BR, filtros por treino/tipo e lista agrupada por mês com acordeão mostrando série, técnica exata e notas.
* **Aba Ajustes (Sub-views Limpas `menu | routine | plates | data`):**
  * Raiz enxuta com seletor **`Aparência`** (`Claro | Escuro | Sistema`), alternância rápida de **`Agenda`** (`Dia da Semana | Cíclico`) e linhas de navegação com chevron para **`Rotina e Treinos`** (editor inline + atalho para importar), **`Kg por Placa`** e **`Backup & Dados`** (`.json`, importar histórico, seção recolhível `Ambiente de teste` e exclusão com confirmação em 2 passos).

### 8.4. Autocomplete de Exercícios (Durante a Edição na Tela Principal)
* Ao tocar em *"Digite o exercício"* ou editar o nome ativo, exibe um **popover flutuante branco (`rounded-2xl`)** logo abaixo do campo com até 5 sugestões instantâneas do catálogo local (+895 exercícios PT-BR + exercícios do usuário), mostrando o grupo muscular discreto e tag `Cardio` quando aplicável — **nunca impedindo digitação livre**.

### 8.5. Biblioteca de Treinos, Performance & PWA iOS
* **Arquitetura Modular *Lazy-First* (`0 KB` de peso morto na abertura):**
  * Modais secundários (`LogsDashboardModal`, `PlanImporterModal`, `WorkoutComparisonSheet`, `WorkoutShareModal`, `WorkoutLibraryModal`), `recharts`, `xlsx` (SheetJS via `import()` dinâmico) e o catálogo `workoutPresets.ts` só são baixados e executados quando o usuário abre a tela ou função correspondente.
  * Índice de busca `Fuse.js` cacheado em memória e seed do catálogo PT-BR disparado em segundo plano sem bloquear a renderização inicial.
* **Retomada Instantânea no iOS (`index.html` + `App.tsx`):**
  * Script inline no `<head>` aplica imediatamente `data-theme` e cor de fundo (`#FAF9F5` claro / `#111622` escuro) junto a um App Shell SVG mínimo no `#root`, eliminando tela preta durante o parse no iPhone.
  * `SplashPreloader` inteligente: roda apenas em aberturas frias (>3h de inatividade / nova sessão) e pode ser pulado em 1 toque, sendo ignorado (`0ms`) ao alternar rapidamente entre apps durante o treino. Cache *runtime* dedicado para Google Fonts e `/banners/*.jpg`.
* **Biblioteca de Treinos (`WorkoutLibraryModal`):**
  * Curadoria offline organizada por categorias (`Essenciais`, `Glúteos`, `Lendas`, `Prehab`) e prioridades (`Iniciante`, `Hipertrofia`, `Glúteos`, `Alta Intensidade`, `Só Hoje`, `Prehab`).
  * Lendas & programas clássicos (*Arnold Split*, *Leg Day Tom Platz*, *Back Day Dorian Yates*, *Heavy Duty Mike Mentzer*, *CBUM Classic Physique*, *Strong Curves*) contam com banners editoriais comprimidos (`640×320px` JPEG, ~16–35 KB cada em `public/banners/`, carregados sob demanda).
  * Dois modos de ativação: **`Adotar como minha rotina`** (`Substituir` ou `Adicionar aos atuais`) e **`Fazer só hoje`** (`isGuestPreset: true` com `guestItems`), permitindo executar treinos avulsos sem alterar a rotina fixa nem deslocar o ciclo de força.

---

## 9. Anti-Padrões (Estritamente Proibidos)

1. **NUNCA** exibir cronômetro de descanso, alerta sonoro ou modal bloqueante após `Registrar Série` normal (apenas o quadro comparativo ao finalizar a última série do treino).
2. **NUNCA** colocar caixas, bordas ou fundos preenchidos atrás dos seletores `Reps` e `Kg/Placas` em estado de repouso.
3. **NUNCA** empilhar cards brancos arredondados (`rounded-3xl bg-white ring-1`) com subtítulos genéricos em todas as seções das telas secundárias — preferir o canvas `#FAF9F5` limpo com tipografia e filetes divisórios.
4. **NUNCA** adicionar switches/toggles extras na tela principal para trocar `Kg`/`Placas` — usar exclusivamente o toque no label da unidade + micro-aditivo sob demanda.
5. **NUNCA** exibir `"Notas + Hipertrofia"` como slogan em nenhuma tela da interface.
6. **NUNCA** usar ícone de estrelinhas (`Sparkles`) em botões de exemplo — usar ícone de **Halter (`Dumbbell`)**.
7. **NUNCA** substituir `Registrar Série` por ícone puro sem texto.
8. **NUNCA** forçar o usuário a selecionar um exercício do catálogo para poder registrar uma série (sempre aceitar nome livre e oferecer *Lazy Linking* apenas no pós-treino).
