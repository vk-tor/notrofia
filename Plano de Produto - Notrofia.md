# Plano de Produto, Go-to-Market e Monetização — Notrofia

> **Status:** MVP em produção (Netlify + PWA Offline no iPhone) · **Infraestrutura atual:** Custo R\$ 0/mês (*Local-First*)

---

## 1. Posicionamento e Proposta de Valor

### O Problema Real (especialmente no Brasil)
A maioria dos praticantes intermediários de musculação passa pelo mesmo ciclo:
1. Baixa apps tradicionais (**Hevy, Strong, SmartGym, MFIT**).
2. Desiste em 2 semanas por excesso de atrito: cadastro obrigatório, telas poluídas, limite de 3–4 treinos na versão grátis, cronômetros invasivos e falta de suporte real a máquinas de placas.
3. Volta para o **Bloco de Notas do celular** ou um **grupo no WhatsApp consigo mesmo** — rápido de anotar, mas impossível de medir evolução, volume, consistência ou gerar um resumo bonito para compartilhar.

### A Proposta do Notrofia
> **Velocidade de bloco de notas durante o treino. Inteligência e estética de app premium no pós-treino.**

### Diferenciais Reais (já construídos no produto)
| Pilar | Como o Notrofia vence os concorrentes |
| :--- | :--- |
| **Atrito Zero** | Abre direto no treino do dia, pré-preenche a última carga (*Ghost State* em 60%), 1 toque para registrar série, zero login obrigatório, 100% offline. |
| **Ergonomia de Academia Real** | Modo **`Placas + halter extra (kg)`** (ex: `3 pl + 2kg` na polia), edição de série em 1 clique na pílula, série extra por hold de 2s (`4/3`), pular cardio sem log falso e observações por série. |
| **Onboarding sem Dor** | Modo livre que **aprende sua rotina automaticamente** + importação via texto do WhatsApp, **Excel `.xlsx`**, **JSON** e **Prompt IA** pronto para copiar. |
| **Analytics que Realmente Importam** | Gráfico de **exercícios individuais sobrepostos (`Δ%`)** por treino, detector de **exercícios mais pulados**, heatmap de 12 semanas e comparativo automático ao fechar o treino. |
| **Viralidade Embutida** | Card `9:16` editorial pronto para **Instagram Stories e GymRats** (cor sólida claro/escuro ou sobre a foto do treino). |

---

## 2. Público-Alvo (ICP — *Ideal Customer Profile*)

- **Perfil primário:** Praticantes de musculação (18–38 anos, Brasil) que treinam de 3 a 6x/semana, já se importam com **progressão de carga**, usam **GymRats** ou postam check-in nos **Stories** e acham Strong/Hevy burocráticos ou caros em dólar.
- **Perfil secundário (orgânico):** Alunos que recebem ficha do personal trainer em texto/Excel/PDF e querem um lugar limpo para registrar cargas sem depender de app engessado da academia.

---

## 3. Fases do Produto (Roadmap Disciplinado)

```mermaid
flowchart LR
    F1["Fase 1: Validação Real\n(0 a 300 usuários ativos)\nPWA Grátis + Loop Stories"] --> F2["Fase 2: Retenção & Caixa\n(300 a 3.000 ativos)\nOferta Fundador / Pro"]
    F2 --> F3["Fase 3: Escala\n(3.000+ ativos)\nApp Store + Play Store\nSync + Assinatura"]
```

### Fase 1 — Validação de Hábito e Pré-lançamento (Semanas 1–4)
**Objetivo:** Provar que desconhecidos voltam na **Semana 2 e Semana 4** (sem depender de você lembrar).
**Checklist técnico essencial antes de divulgar (sem inchar o app):**
1. **Domínio próprio curto** (ex: `notrofia.app` ou `notrofia.com.br`) com meta tags Open Graph (`og:title`, `og:description`, `og:image`) para o link renderizar com cara de produto profissional no WhatsApp, Instagram e Reddit.
2. **Guia visual de instalação PWA** (1 banner discreto apenas quando aberto no Safari/Chrome fora do modo standalone: *"Toque em Compartilhar → Adicionar à Tela de Início para usar offline"*).
3. **Proteção de dados locais:** solicitar `navigator.storage.persist()` automaticamente e exibir um lembrete gentil de exportar backup `.json` a cada ~30 sessões.
4. **Telemetria anônima mínima** (ex: Plausible, Umami ou Cloudflare Web Analytics — sem cookies chatos e custo R\$ 0) para medir: visitas → instalações PWA → treinos concluídos → cliques em Compartilhar Card.
5. **Canal direto de feedback em `Ajustes`** (link simples para DM do Instagram ou formulário de 1 campo).

### Fase 2 — Conversão Inicial e Retenção (Meses 2–4)
**Objetivo:** Validar disposição real a pagar (*willingness to pay*) com investimento mínimo de infraestrutura.
- Manter o **core 100% gratuito e ilimitado** (nunca travar registro de treino nem número de rotinas).
- Introduzir **Sync na Nuvem opcional** (ex: Supabase Auth Magic Link/Apple + backup automático entre celular/troca de aparelho) **somente** quando houver demanda real dos usuários da Fase 1.
- Abrir **Plano Fundador / Pro** com pagamento nativo no Brasil (**Pix** + cartão via Stripe/Mercado Pago/AbacatePay).

### Fase 3 — Escala e Lojas Nativas (Meses 5+)
**Objetivo:** Capturar busca orgânica nas lojas e conversão em 1 clique via Apple Pay / Google Play.
- Empacotar o mesmo codebase React/Vite com **Capacitor** para **App Store** (US\$ 99/ano) e **Google Play** (US\$ 25 taxa única).
- Manter a versão PWA ativa como funil instantâneo ("teste sem baixar nada em 10 segundos").

---

## 4. Estratégia de Divulgação (Custo Zero de Mídia)

### 1. Loop Viral Nativo ("Efeito Strava" no GymRats e Stories)
O card `Stories & GymRats` já leva a marca **`Notrofia.`** e uma estética muito superior às tabelas feias dos apps concorrentes.
- **Ação:** Incentivar o uso em grupos de **GymRats** (onde dezenas de amigos veem os posts todos os dias e perguntam *"que app é esse?"*).
- **Micro-otimização futura de crescimento:** incluir discretamente `notrofia.app` no rodapé do card exportado para converter curiosidade em acesso imediato.

### 2. Conteúdo Curto Autêntico (TikTok / Instagram Reels / YouTube Shorts)
Narrativa de *indie maker* brasileiro treinando de verdade performa muito melhor do que anúncio comercial:
- **Ângulo 1 (Dor universal):** *"Cansei de anotar treino no Bloco de Notas e criei um app minimalista grátis e offline."*
- **Ângulo 2 (Detalhe que ninguém faz):** *"O único app de treino que finalmente deixa anotar polia por placas + halter de 2kg."*
- **Ângulo 3 (Magia do import):** *"Colei minha ficha do WhatsApp / planilha do Excel e o app montou o treino inteiro sozinho."*
- **Ângulo 4 (Espelho de verdade):** *"O app mostra em qual exercício eu realmente evolui e qual eu fico pulando (panturrilha 75%)."*

### 3. Distribuição em Comunidades Nichadas (Primeiros 100–300 usuários)
- **`r/Maromba` (Reddit Brasil):** post transparente pedindo feedback real de quem treina sério (comunidade muito receptiva a projetos indie úteis sem spam).
- **Grupos de GymRats, X/Twitter fitness e micro-influenciadores (5k–40k seguidores):** abordar 20–30 criadores que postam treino todo dia com acesso VIP/Fundador gratuito — basta 2 ou 3 começarem a postar o card nos Stories para gerar efeito cascata.

---

## 5. Modelo de Monetização (Alinhado ao DNA Zero-Friction)

### Regra de Ouro
**Nunca** colocar paywall no registro diário de séries, nem limitar a "3 rotinas grátis" (isso destrói o boca a boca e empurra o usuário de volta para o Bloco de Notas). O produto grátis precisa ser **tão bom que o usuário vira promotor orgânico**.

### Comparativo de Modelos

| Modelo | Preço sugerido (BR) | Prós | Contras |
| :--- | :--- | :--- | :--- |
| **1. Freemium + Pro Acessível** *(Recomendado na Fase 2/3)* | **R\$ 7,90–9,90/mês** ou **R\$ 59,90/ano** | Receita recorrente previsível; preço "cafézinho" no Brasil (bem abaixo do Hevy/Strong em dólar). | Exige entregar benefícios Pro claros (ex: Sync na nuvem). |
| **2. Passe Fundador (Compra Única)** *(Recomendado no Lançamento)* | **R\$ 39,90–59,90** via Pix (vitalício) | Apelo enorme anti-assinatura; gera caixa imediato sem precisar manter cobrança recorrente complexa. | Não gera recorrência de longo prazo (ideal com vagas limitadas, ex: primeiros 200 apoiadores). |
| **3. B2B2C (Personal Trainers)** *(Apenas Fase 3+)* | R\$ 49–99/mês por personal | Ticket alto e aquisição em lote (1 personal traz 20–50 alunos). | Exige painel web, login, suporte e muda o foco do produto. |

### Divisão Clara: Grátis vs Notrofia Pro

| Recurso | Grátis (Para Sempre) | Notrofia Pro |
| :--- | :---: | :---: |
| Registro ilimitado offline, Placas + extra kg, Técnicas & Notas | ✅ | ✅ |
| Rotinas ilimitadas, Aprendizado automático, Import `.xlsx`/`.json`/IA | ✅ | ✅ |
| Backup manual `.json`, Heatmap, Histórico e Comparativo pós-treino | ✅ | ✅ |
| Card Stories/GymRats (Claro/Escuro + Foto) com assinatura `notrofia.app` | ✅ | ✅ |
| **Sincronização automática em nuvem (multi-dispositivo + troca de celular)** | — | ✅ |
| **Histórico analítico completo multi-ano + filtros avançados de progressão** | Últimos 90 dias | Ilimitado |
| **Estilos extras de card Stories/GymRats + opção sem marca d'água** | — | ✅ |
| **Relatórios mensais/anuais ("Notrofia Wrapped" para compartilhar)** | — | ✅ |

---

## 6. Métricas que Realmente Importam

Antes de gastar energia com marketing pago ou App Store, acompanhar apenas **4 números**:

1. **Ativação:** % de visitantes que registram pelo menos **1 treino completo** (meta saudável: `> 25%`).
2. **Retenção D7 / D30:** % dos usuários ativados que registram treino na **semana 2** e na **semana 4** (meta saudável para app de treino: `D7 > 35%`, `D30 > 20%`).
3. **Taxa de Compartilhamento:** % de treinos concluídos em que o usuário abre e exporta o **card de Stories/GymRats** (mede o motor viral).
4. **Conversão Pro / Fundador:** % de usuários ativos com 4+ treinos que pagam pelo Pro/Fundador (meta saudável: `3% a 8%`).

---

## 7. Próximos Passos Práticos (Ordem Recomendada)

1. **Usar pessoalmente por 7–14 dias completos na academia** (continuar pegando micro-atritos reais como o do cardio).
2. **Fechar o pacote de pré-lançamento PWA** (domínio próprio + Open Graph + banner de instalação iOS/Android + `storage.persist()` + analytics leve + link de feedback).
3. **Beta fechado com 15–30 pessoas reais** (amigos de academia / grupo de GymRats) para validar retenção D7 e coletar objeções reais.
4. **Lançamento público orgânico** (Reels/TikTok + `r/Maromba` + GymRats) medindo ativação, retenção e taxa de compartilhamento.
5. **Com retenção provada**, ativar o **Passe Fundador / Notrofia Pro** (Sync na nuvem + extras de Stories/Analytics) e avaliar empacotamento via **Capacitor** para App Store e Play Store.
