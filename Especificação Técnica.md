# NOTROFIA (Notas + Hipertrofia)
**Documento de Especificação Técnica, Produto e Arquitetura (PRD & System Design)**  
**Versão:** 1.0  
**Destino:** Base de Conhecimento e Prompt de Engenharia (Argon / Antigravity 2.0)

---

## 1. Visão Geral e Filosofia do Produto
O **Notrofia** é um aplicativo de registro de cargas para musculação e cardio focado em **zero atrito de interação (Zero-Friction UX)**. 

### 1.1. O Problema
Aplicativos tradicionais de academia exigem dezenas de cliques, navegação por menus profundos, timers invasivos e configurações burocráticas entre as séries, momento em que o usuário está sob fadiga física e quer apenas anotar os dados e bloquear a tela do celular.

### 1.2. A Regra de Ouro
> *"Ter um sistema analítico completo nos bastidores por trás de uma interface de registro extremamente simples, limpa, intuitiva e imediata."*

O fluxo principal resume-se a: **Desbloquear o celular -> Confirmar/ajustar Reps e Carga (Kg) -> Clicar em Registrar Série -> Bloquear o celular** (tempo estimado de interação: `< 3 segundos`).

---

## 2. Contexto Operacional e Stack Tecnológica

### 2.1. Restrições de Ambiente e Custo
* **Ambiente de Desenvolvimento:** Notebook com Windows 11.
* **Dispositivo Principal de Uso/Teste:** Apple iPhone 13 (iOS).
* **Dispositivos Secundários de Teste:** Smartphone e Tablet Android.
* **Orçamento Inicial de Infraestrutura:** **R$ 0,00** (Sem custos de servidores em nuvem, bancos de dados gerenciados ou licença anual de US$ 99 do Apple Developer Program na fase inicial).

### 2.2. Arquitetura Escolhida: PWA Local-First
Para garantir execução nativa em tela cheia no iPhone 13 e Android com custo zero, funcionamento 100% offline dentro de academias e baixíssimo consumo de memória no Windows 11 durante o desenvolvimento:

* **Core & UI:** React 18+ com TypeScript + Vite.
* **Estilização:** Tailwind CSS v4 seguindo rigorosamente o padrão validado em `Design System e Diretrizes UI-UX - Notrofia.md` (Tema Editorial Minimalista Off-White `#FAF9F5`, Navy `#161F30`, Coral `#F24E1E`, tipografia `Plus Jakarta Sans` + `Space Grotesk` e animações coreografadas).
* **Ícones:** Família ilustrada autoral (`NotrofiaIcons.tsx` + Logo oficial `public/logo.png`) + Lucide React para utilitários secundários nos modais.
* **Banco de Dados Local (Offline-First):** **IndexedDB** gerenciado via **Dexie.js**. Todos os treinos, histórico de séries e base de +800 exercícios residem diretamente no armazenamento interno do dispositivo (latência de gravação `< 2ms`).
* **Capacidades PWA:** `vite-plugin-pwa` configurado com Web App Manifest (`display: standalone`, `orientation: portrait`) e Service Workers para cache integral de assets estáticos.
* **Visualização de Dados (Analytics):** Recharts (ou Visx) para gráficos de linha/barra + CSS Grid/SVG customizado para o Heatmap de Consistência.
* **Hospedagem e CI/CD:** Vercel ou Cloudflare Pages (Deploy automático via GitHub no plano gratuito).
* **Empacotamento Futuro (Roadmap):** Capacitor.js (permite gerar binários `.apk`/`.aab` para Android e projeto Xcode para iOS sem reescrever o código React).

---

## 3. Fluxo de Uso e Experiência do Usuário (UX/UI)

### 3.1. Estado 1: Primeiro Uso (Cold Start)
1. **Tela de Abertura:** Exibe a marca **Notrofia** de forma limpa e um único botão central de destaque: `[ Nova sessão de treino ]`.
2. Ao tocar no botão, o usuário avança diretamente para a **Tela Principal de Registro**.

### 3.2. Estado 2: Uso Recorrente (Com Rotina Definida)
* Se o usuário já possui treinos registrados ou uma planilha importada, o aplicativo **pula a tela de abertura** e abre diretamente na **Tela Principal de Registro**, já posicionado no **Treino do Dia** e no **1º Exercício da fila**.

### 3.3. Anatomia da Tela Principal de Registro
A tela é dividida em quatro zonas ergonômicas (pensadas para uso com uma única mão / polegar):

1. **Zona Superior (Header):**
   * **Canto Esquerdo:** Botão de ícone para abrir a tela de **Logs, Gráficos e Configurações**.
   * **Centro:** Input/Placeholder do **Treino de Hoje** (ex: *"Push A"*, *"Inferiores"*, *"Peito e Tríceps"*). Permite edição rápida ou troca do treino ativo.
   * **Canto Direito:** Botão de ícone para **Importação de Planilha de Treino**.
2. **Zona Central (Foco do Exercício):**
   * Campo de texto amplo para o **Nome do Exercício** (ou seleção da fila automática).
   * Indicador discreto de progresso da série atual (ex: `Série 2 de 3` ou `Série #2` em modo livre).
   * Autocomplete inteligente e não-intrusivo baseado no banco local `exercicios-bd-ptbr` (permite digitação livre caso o usuário não queira usar sugestão).
3. **Zona Intermediária (Inputs de Performance):**
   * **Se Exercício de Força/Musculação:** Dois seletores principais lado a lado ou empilhados: **Repetições (`Reps`)** e **Carga (`Kg`)**.
     * *Ergonomia Híbrida:* Permite toque direto para abrir teclado numérico nativo (`inputmode="decimal"`) OU botões táteis largos de decremento/incremento rápido (`-1 / +1 rep`, `-2.5 / +2.5 kg`) e rolagem suave.
   * **Se Exercício de Cardio:** O seletor muda automaticamente para uma **Barra/Seletor de Tempo (Minutos)** (ex: `5 min` a `120 min`) e um campo opcional secundário para distância/intensidade.
4. **Zona Inferior (Ações de Fechamento):**
   * **Esquerda:** Botão de **Técnicas de Intensidade/Flexibilização** (`Drop-set`, `Cluster`, `Rest-Pause`, `Reps Parciais`, `Até a Falha`).
   * **Direita (Maior Destaque):** Botão primário **`[ Registrar Série ]`**.

### 3.4. Comportamento de "Opacidade Reduzida" e Fila Automática
* **Sem Fila Pré-definida (Modo Livre):**
  * Ao clicar em `[ Registrar Série ]`, os dados são salvos no IndexedDB.
  * A tela reseta visualmente para a próxima série, mantendo o **Treino de Hoje** fixo.
  * O **Nome do Exercício** (e os valores anteriores de Reps/Kg) permanecem preenchidos, porém com **opacidade reduzida (ghost state, ex: `opacity-50`)**.
  * *Regra:* Se o usuário não tocar no nome do exercício para alterá-lo e apenas clicar em `[ Registrar Série ]` (ou ajustar apenas as reps/carga), o sistema assume automaticamente que se trata da **próxima série do mesmo exercício**. Se o usuário tocar no nome com opacidade reduzida, o campo limpa ou seleciona todo o texto para digitar o próximo exercício.
* **Com Fila Pré-definida (Planilha Importada ou Histórico Estruturado):**
  * Exemplo: *Agachamento (2 séries) -> Cadeira Extensora (2 séries)*.
  * Série 1 de Agachamento registrada -> Mantém *Agachamento* em opacidade reduzida para a Série 2.
  * Série 2 de Agachamento registrada -> O sistema avança automaticamente o campo central para **Cadeira Extensora (Série 1 de 2)** em opacidade reduzida/pré-carregada com a última carga utilizada naquele exercício.
  * *Exceção de Técnica Avançada:* Se na última série prevista o usuário ativar a tag `[Drop-set]` ou `[Rest-Pause]`, o app **retém** o usuário no mesmo exercício para o registro imediato do drop antes de avançar para o próximo exercício da fila.
* **Sem Cronômetro:** Não há disparo de cronômetros, modais de descanso ou alertas sonoros após o registro.

---

## 4. Inteligência de Agendamento e Importação de Planilhas

### 4.1. Dois Caminhos de Rotina
1. **Associação Automática por Dia da Semana (Implícita):**
   * Se o usuário abre o app em uma terça-feira e registra o treino *"Costas e Bíceps"*, o sistema vincula `dayOfWeek: 2 (Terça)` àquele template de treino. Na terça-feira da semana seguinte, o app abrirá já configurado com *"Costas e Bíceps"*.
2. **Associação Cíclica (Ex: Push -> Pull -> Legs -> Descanso):**
   * O app verifica qual foi a última sessão concluída no histórico (`lastCompletedWorkoutId`) e carrega automaticamente o próximo treino da fila cíclica, independentemente do dia da semana.

### 4.2. Interpretador de Planilha de Treino (Parser DSL / Texto / JSON)
Acessado pelo ícone no canto superior direito. Deve aceitar colagem de texto estruturado simples (fácil de digitar no bloco de notas ou copiar do WhatsApp) ou upload de arquivo `.txt`/`.csv`/`.json`.

**Formato Padrão do Script Interpretador (DSL Notrofia):**
```text
@mode: cyclic # ou 'weekly'
# Push (segunda)
Supino Reto Barra | 3
Desenvolvimento Halteres | 3
Elevação Lateral | 4
Tríceps Corda | 3
Esteira | cardio | 20min

# Pull (terca)
Puxada Frontal | 3
Remada Curvada | 3
Rosca Direta | 3

# Legs (quarta)
Agachamento Livre | 2
Cadeira Extensora | 2
Panturrilha em Pé | 4
```
* **Regras do Parser:**
  * `@mode`: Define se a progressão de dias será cíclica (`cyclic`) ou fixa por dia da semana (`weekly`).
  * `# Nome do Treino (dia_opcional)`: Cria um grupo de treino.
  * `Nome do Exercício | Número de Séries`: Define a fila e a transição automática de séries.
  * Tag `| cardio | Xmin`: Configura o exercício para renderizar a barra de tempo em vez de Reps/Kg.

---

## 5. Base de Dados de Exercícios e Vinculação Tardia (Lazy Linking)

### 5.1. Fontes de Dados Integradas
1. **Repositório Base (Inglês + Metadados + Imagens):** `https://github.com/yuhonas/free-exercise-db` (+800 exercícios com `id`, `name`, `primaryMuscles`, `secondaryMuscles`, `equipment`, `level`, `instructions`, `images`).
2. **Repositório Traduzido (PT-BR):** `https://github.com/gugeldev/exercicios-bd-ptbr` (tradução dos nomes e instruções em português).

### 5.2. Estratégia de Unificação e Uso Não-Bloqueante
* **Build-time Merge:** Um script de pré-processamento unifica os dois JSONs através do `id`/índice correspondente, gerando um arquivo estático enxuto (`exercises_catalog.json`) contendo: `id`, `name_pt`, `name_en`, `primaryMuscles`, `secondaryMuscles`, `category` e URL das imagens no GitHub raw.
* **Durante o Treino (Autocomplete):** O campo de exercício sugere nomes de `name_pt`, mas aceita qualquer nome customizado digitado pelo usuário (ex: *"Supino máquina hammer"*).
* **Pós-Treino (Vinculação Intencional / Recomendada):**
  * Na área de Logs/Exercícios, o sistema exibe um badge discreto nos exercícios criados manualmente pelo usuário que ainda não possuem vínculo com a base oficial.
  * Utilizando busca aproximada (*Fuzzy Matching* via `Fuse.js` ou similaridade de trigramas), a interface sugere: *"Vincular 'Supino máquina hammer' a 'Leverage Chest Press' (Peitoral, Tríceps, Ombros)?"*.
  * Ao confirmar com 1 clique, todo o histórico daquele exercício passa a contabilizar volume para os grupos musculares primários e secundários correspondentes.

---

## 6. Módulo de Logs, Dashboard e Analytics (Canto Superior Esquerdo)

### 6.1. Gráficos de Progressão de Carga (Multi-Granularidade)
1. **Visão Macro (Panorama Geral — Todos os Treinos):**
   * Gráfico de linhas cruzando a progressão global de cada treino (ex: linha *Push*, linha *Pull*, linha *Legs*) ao longo do tempo.
   * **Métrica Normalizada:** Eixo Y exibe o **Índice de Progressão Percentual (%)** relativo à sessão base de cada treino (evitando distorção de escala entre exercícios pesados e leves).
2. **Seletor de Filtro por Treino:**
   * Botões rápidos (`[ Todos ]`, `[ Push ]`, `[ Pull ]`, `[ Legs ]`). Ao clicar em um treino específico, o gráfico detalha a curva de evolução dos exercícios pertencentes àquele treino.
3. **Visão Micro (Por Exercício):**
   * Ao tocar em um exercício específico, alterna entre:
     * **Carga Máxima (Top Set Kg)** ao longo das sessões.
     * **Volume Total da Sessão** ($\text{Volume} = \sum (\text{Reps} \times \text{Carga})$).
     * **1RM Estimado** (Fórmula de Epley: $1\text{RM} = \text{Carga} \times (1 + \frac{\text{Reps}}{30})$).

### 6.2. Detector de Exercícios Pulados (Skipped Exercises Tracker)
* **Lógica de Detecção:** Sempre que uma sessão vinculada a um plano/planilha é encerrada (ou um novo dia se inicia), o sistema compara os exercícios planejados naquele template com os exercícios efetivamente registrados na sessão.
* Exercícios com `0 séries registradas` recebem automaticamente um registro de auditoria com `status: 'skipped'` (ex: *Panturrilha*, *Abdominal*).
* **Visualização no Dashboard:** Card dedicado **"Exercícios Mais Pulados"** mostrando a taxa de omissão (ex: *Panturrilha em Pé: pulado em 60% dos treinos de Pernas*) com barra de alerta visual.

### 6.3. Quadro de Frequência e Consistência (Heatmap de Quadradinhos)
Grade temporal inspirada no gráfico de contribuições do GitHub, com codificação visual adaptada para musculação:
* 🟩 **Verde Intenso:** Treino concluído integralmente conforme planejado.
* 🟨 **Verde Claro / Âmbar:** Treino realizado, porém com 1 ou mais exercícios pulados (`skipped`).
* 🟦 **Cinza Azulado (Neutro):** Dia de descanso planejado na planilha ou intervalo natural em rotina cíclica (não penaliza a leitura visual de consistência).
* 🟥 **Cinza Escuro Vazado / Borda Tracejada:** Ausência não planejada (havia treino fixo associado ao dia da semana e nenhuma série foi registrada).

### 6.4. Gráfico de Cardio
* Gráfico de **Barras Verticais** exibindo o tempo total de cardio (em minutos) realizado por dia e o acumulado semanal, separado dos gráficos de tonelagem de musculação.

---

## 7. Modelagem de Dados (Schema Dexie.js / IndexedDB)

A modelagem foi desenhada para garantir **latência de leitura/escrita `< 2ms`**, **recuperação instantânea de estado no iOS (WebKit Lifecycle)** mesmo quando o app é suspenso ao bloquear a tela entre as séries, e **consultas analíticas O(1)** sem necessidade de *full table scans*.

### 7.1. Interfaces TypeScript (`src/types/models.ts`)

```typescript
export type ExerciseType = 'strength' | 'cardio';
export type WeightUnit = 'kg' | 'plates';
export type SetTechnique = 'normal' | 'drop' | 'cluster' | 'rest-pause' | 'partials' | 'failure';
export type ScheduleMode = 'auto-weekly' | 'cyclic';
export type SessionCompletionStatus = 'in_progress' | 'full' | 'partial' | 'free';

// 1. Catálogo Base de Exercícios (Unificação free-exercise-db + exercicios-bd-ptbr)
export interface CatalogExercise {
  id: string;                 // ex: "Barbell_Bench_Press_-_Medium_Grip"
  namePt: string;             // ex: "Supino Reto com Barra"
  normalizedNamePt: string;   // ex: "supino reto com barra" (sem acentos/lowercase para busca rápida)
  nameEn: string;             // ex: "Barbell Bench Press - Medium Grip"
  primaryMuscles: string[];   // ex: ["chest"]
  secondaryMuscles: string[]; // ex: ["shoulders", "triceps"]
  equipment: string;          // ex: "barbell"
  category: 'strength' | 'cardio' | 'stretching';
  images: string[];           // Caminhos relativos para raw.githubusercontent
}

// 2. Exercícios do Usuário (Permite nomes livres + vínculo opcional tardio com o catálogo)
export interface UserExercise {
  id: string;                 // UUID
  customName: string;         // Nome exibido ao usuário (ex: "Supino máquina hammer")
  normalizedName: string;     // Chave normalizada única para evitar duplicatas na digitação/importação
  catalogExerciseId?: string; // FK opcional para CatalogExercise.id (Lazy Linking - Seção 5.2)
  lazyLinkDismissed?: boolean;// Se true, não sugere mais vínculo automático para este item
  type: ExerciseType;
  weightUnit: WeightUnit;     // Unidade memorizada por exercício ('kg' ou 'plates')
  kgPerPlate?: number;        // Fator opcional configurável nos Logs para estimar volume em máquinas de placas
  // Cache da última execução para preenchimento imediato em Ghost State (opacidade 60%):
  lastWeightKg?: number;      // Valor principal (kg ou quantidade de placas conforme weightUnit)
  lastExtraWeightKg?: number; // Aditivo opcional em kg (ex: halter pendurado na polia)
  lastReps?: number;
  lastDurationMin?: number;
  lastDistanceKm?: number;
  lastIntensity?: string;
  updatedAt: number;
}

// 3. Planos / Templates de Treino (Criados via Importador DSL ou aprendidos pelo uso)
export interface WorkoutTemplate {
  id: string;                 // UUID
  name: string;               // ex: "Push", "Treino A", "Costas e Bíceps"
  normalizedName: string;     // ex: "costas e biceps"
  source: 'imported' | 'auto-learned' | 'manual';
  assignedDaysOfWeek: number[]; // [0-6] (Domingo a Sábado) - usado se scheduleMode = 'auto-weekly'
  cycleOrder?: number;        // Ordem na fila (0, 1, 2...) - usado se scheduleMode = 'cyclic'
  items: WorkoutTemplateItem[];
  updatedAt: number;
}

export interface WorkoutTemplateItem {
  userExerciseId: string;     // FK para UserExercise
  exerciseName: string;       // Snapshot do nome
  targetSets: number;         // ex: 3 séries (controla o avanço automático da fila)
  type: ExerciseType;
  targetDurationMin?: number; // Meta opcional se cardio
  targetDistanceKm?: number;  // Meta opcional se cardio
  order: number;              // Posição na fila (0, 1, 2...)
}

// 4. Cursor de Persistência da Fila Ativa (Imune à suspensão de WebView no iOS ao bloquear a tela)
export interface ActiveQueueCursor {
  currentTemplateItemIndex: number; // Índice atual na fila do WorkoutTemplate
  currentUserExerciseId: string;    // Exercício atualmente em foco
  currentExerciseName: string;
  currentExerciseType: ExerciseType;
  currentSetNumber: number;         // Número da série atual (1, 2, 3...)
  targetSets?: number;              // Total previsto no template (se houver)
  isGhostState: boolean;            // Controla se os inputs estão em opacidade reduzida
  // Retenção de Técnica Avançada (Seção 3.4):
  // Se true, retém o usuário no mesmo exercício para registrar o Drop/Rest-Pause/Cluster
  retainForContinuation: boolean;
  parentSetIdForContinuation?: string;
}

// 5. Sessão de Treino (Agrupador diário e unidade de auditoria do Heatmap)
export interface WorkoutSession {
  id: string;                 // UUID
  date: string;               // Formato ISO local YYYY-MM-DD (Indexado para Heatmap)
  startedAt: number;          // Timestamp da 1ª série ou abertura
  lastActivityAt: number;     // Timestamp da última série registrada
  completedAt?: number;       // Preenchido ao concluir fila ou reconciliado na virada do dia
  templateId?: string;        // FK opcional para WorkoutTemplate
  workoutName: string;        // Nome do treino no dia (ex: "Push A")
  status: SessionCompletionStatus;
  // Auditoria de Consistência e Exercícios Pulados (Seções 6.2 e 6.3):
  plannedExerciseIds: string[];   // Exercícios previstos no templateId no momento da sessão
  completedExerciseIds: string[]; // Exercícios com >= 1 série registrada
  skippedExerciseIds: string[];   // Diferença (planned - completed) consolidada
  // Métricas pré-agregadas da sessão (acelera Visão Macro de Progressão % e Cardio):
  totalVolumeKg: number;          // Soma de (reps * weightKg) da sessão
  totalCardioMin: number;         // Soma de durationMin de cardio da sessão
  progressionIndexPct?: number;   // Índice normalizado (%) relativo à sessão base deste template
  activeCursor?: ActiveQueueCursor; // Estado vivo da sessão enquanto em andamento
}

// 6. Registro de Série Individual (A unidade atômica do Notrofia)
export interface SetLog {
  id: string;                 // UUID
  sessionId: string;          // FK para WorkoutSession
  date: string;               // YYYY-MM-DD (Desnormalizado para queries rápidas por período)
  userExerciseId: string;     // FK para UserExercise
  exerciseNameSnapshot: string;
  setNumber: number;          // 1, 2, 3... (Séries principais de trabalho)
  isSubSet?: boolean;         // true se for o registro imediato de um Drop-set / Rest-Pause / Cluster
  parentSetId?: string;       // FK opcional para a SetLog principal que originou o Drop/Cluster
  type: ExerciseType;
  // Campos para Musculação:
  reps?: number;
  weightUnit?: WeightUnit;    // 'kg' (padrão) ou 'plates' (máquinas de placas)
  weightKg?: number;          // Valor principal registrado (em kg ou número de placas)
  extraWeightKg?: number;     // Peso adicional opcional em kg (ex: +2 kg de halter na polia)
  technique?: SetTechnique;
  volumeKg?: number;          // Pré-calculado: reps * carga efetiva
  estimated1RM?: number;      // Pré-calculado (Epley): carga * (1 + reps / 30) — apenas séries normais/falha
  // Campos para Cardio (Seção 3.3):
  durationMin?: number;
  distanceKm?: number;        // Campo secundário opcional de distância
  intensity?: string;         // Campo secundário opcional de intensidade
  createdAt: number;          // Timestamp exato do clique em "Registrar Série"
}

// 7. Configurações Globais e Estado de Agendamento
export interface UserSettings {
  id: 'default';
  scheduleMode: ScheduleMode;       // 'auto-weekly' (padrão inicial) | 'cyclic'
  lastCompletedTemplateId?: string; // Referência para avanço da fila no modo 'cyclic'
  lastCompletedSessionDate?: string;// YYYY-MM-DD
  activeSessionId?: string;         // Ponteiro rápido para retomar sessão aberta no dia
  hasCompletedOnboarding: boolean;  // Controla exibição do Cold Start (Estado 1 vs Estado 2)
}
```

### 7.2. Índices do Banco Local (`src/db/database.ts`)

```typescript
// Definição de chaves primárias e índices compostos no Dexie.js:
db.version(1).stores({
  catalogExercises: 'id, normalizedNamePt, category, *primaryMuscles',
  userExercises: 'id, &normalizedName, catalogExerciseId, type, updatedAt',
  workoutTemplates: 'id, normalizedName, cycleOrder, *assignedDaysOfWeek, updatedAt',
  workoutSessions: 'id, date, templateId, status, [templateId+date], lastActivityAt',
  setLogs: 'id, sessionId, userExerciseId, date, [sessionId+userExerciseId], [userExerciseId+createdAt], createdAt',
  userSettings: 'id'
});
```

---

## 8. Estrutura de Diretórios e Arquitetura de Módulos (Vite + React + TS)

A arquitetura separa claramente **persistência e regras de domínio (`db/` e `services/`)** da **camada reativa de interface (`hooks/` e `components/`)**, garantindo manutenção limpa, pré-processamento estático do catálogo de exercícios e suporte integral aos requisitos das Seções 3 a 6.

```text
notrofia/
├── scripts/
│   └── build-exercises-catalog.mjs  # Script de Build-time Merge (free-exercise-db + exercicios-bd-ptbr)
├── public/
│   ├── data/
│   │   └── exercises_catalog.json   # Base estática unificada EN + PT-BR (+800 exercícios)
│   ├── icons/                       # Ícones PWA gerados a partir do Notrofia Logo (iOS & Android)
│   │   ├── apple-touch-icon.png     # 180x180 para tela de início do iPhone 13
│   │   ├── pwa-192x192.png
│   │   └── pwa-512x512.png
│   └── manifest.webmanifest         # Configuração display: standalone, portrait, theme colors
├── src/
│   ├── types/
│   │   └── models.ts                # Interfaces TypeScript do domínio e banco de dados
│   ├── db/
│   │   ├── database.ts              # Instância Dexie.js, definição de stores e índices compostos
│   │   └── seed.ts                  # Carga inicial assíncrona do catálogo e UserSettings padrão
│   ├── services/
│   │   ├── workoutScheduler.ts      # Motor de decisão: Treino do Dia (auto-weekly vs cyclic)
│   │   ├── sessionReconciler.ts     # Fechamento automático de sessões na virada do dia e cálculo de skipped
│   │   ├── workoutParser.ts         # Interpretador resiliente da DSL Notrofia (.txt, .csv, .json, colagem)
│   │   ├── fuzzyLinker.ts           # Busca aproximada (Fuse.js) para vinculação tardia (Lazy Linking)
│   │   ├── analyticsEngine.ts       # Cálculos de Progressão %, Epley 1RM, Top Set, Cardio e Heatmap
│   │   └── backupService.ts         # Exportação/Importação JSON zero-cost do banco local
│   ├── hooks/
│   │   ├── useActiveWorkout.ts      # Máquina de estados de registro (< 3s), Ghost State e fila de séries
│   │   ├── useAnalytics.ts          # Provedor reativo de métricas para o Dashboard (dexie-react-hooks)
│   │   └── useExerciseSearch.ts     # Autocomplete instantâneo combinando UserExercise + CatalogExercise
│   ├── components/
│   │   ├── onboarding/
│   │   │   └── ColdStartScreen.tsx  # Estado 1: Marca Notrofia + botão único "[ Nova sessão de treino ]"
│   │   ├── logger/
│   │   │   ├── ActiveSessionScreen.tsx # Tela Principal ergonômica (4 zonas para uso com 1 mão)
│   │   │   ├── SessionHeader.tsx       # Zona 1: Botão Logs (Esq), Treino de Hoje (Centro), Importar (Dir)
│   │   │   ├── GhostExerciseInput.tsx  # Zona 2: Input com opacidade reduzida, fila e autocomplete
│   │   │   ├── MetricPicker.tsx        # Zona 3: Seletor híbrido Reps/Kg (+/- táteis + teclado) ou Barra Cardio
│   │   │   ├── TechniqueSelector.tsx   # Zona 4 (Esq): Popover rápido (Drop-set, Cluster, Rest-Pause, etc.)
│   │   │   └── UndoSetToast.tsx        # Micro-feedback não-intrusivo para desfazer clique acidental
│   │   ├── importer/
│   │   │   └── PlanImporterModal.tsx   # Modal de colagem de planilha DSL / upload de arquivo
│   │   └── analytics/
│   │       ├── LogsDashboardModal.tsx  # Painel completo (Gráficos, Consistência, Vínculos e Histórico)
│   │       ├── ProgressionChart.tsx    # Gráfico Macro (% normalizado por treino) e Micro (Kg, Volume, 1RM)
│   │       ├── ConsistencyGrid.tsx     # Heatmap estilo GitHub (Verde, Âmbar, Azul Descanso, Falta)
│   │       ├── SkippedTracker.tsx      # Card de alerta "Exercícios Mais Pulados" (% de omissão)
│   │       ├── CardioBarChart.tsx      # Gráfico de barras verticais (minutos por dia / semana)
│   │       ├── LazyLinkerBanner.tsx    # Sugestão de 1 clique para vincular exercícios livres ao catálogo
│   │       └── SessionHistoryList.tsx  # Lista auditável de sessões passadas, configurações e backup
│   ├── App.tsx                      # Roteamento de estado (Cold Start vs Active Session) e modais
│   ├── index.css                    # Tema Tailwind + Variáveis da marca Notrofia (Dark OLED & Brand Coral)
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 9. Roadmap Futuro (Pós-MVP)
1. **Anatomia Muscular 3D:** Utilização dos metadados `primaryMuscles` e `secondaryMuscles` já vinculados via `CatalogExercise` para renderizar um modelo 3D interativo (Three.js / React Three Fiber) destacando em mapa de calor os músculos trabalhados no exercício ou acumulados na semana.
2. **Exportação/Backup Zero-Cost:** Botão para exportar/importar todo o banco IndexedDB em um arquivo `.json` local ou sincronização opcional em nuvem via Supabase Free Tier.
3. **Empacotamento Nativo:** Adição do `@capacitor/core` para publicação nas lojas caso a validação orgânica (TikTok/comunidade) justifique a monetização.