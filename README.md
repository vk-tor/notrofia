<p align="center">
  <img src="public/logo.svg" alt="Notrofia" width="112" />
</p>

<h1 align="center">Notrofia.</h1>

<p align="center">
  <strong>Registro de cargas <em>zero-friction</em> para musculação e cardio — 100% offline-first PWA.</strong>
</p>

---

Velocidade de bloco de notas durante o treino, inteligência analítica e estética editorial no pós-treino. O **Notrofia** roda diretamente no navegador ou instalado na tela inicial do celular (iOS/Android), persistindo todos os treinos localmente em IndexedDB sem exigir login obrigatório.

## Principais Recursos

- **Registro em 1 toque & *Ghost State*:** Abre direto no treino do dia (semanal ou cíclico), pré-preenche a última carga/repetições em 60% de opacidade e registra séries sem cronômetros invasivos nem telas intermediárias.
- **Ergonomia real de academia:** Alternância direta entre **`Kg`** e **`Placas`** com micro-aditivo **`+ halter / kg`** (`3 pl + 2kg`), além de estágio dedicado para **Cardio** com opção limpa de **pular cardio** sem registrar minuto falso.
- **Edição e séries extras sem atrito:** Toque na pílula `Série X` para voltar e corrigir séries da sessão atual em tempo real; pressione e segure `Registrar Série` por 2 segundos na última série para criar uma série extra excepcional (`4/3`).
- **Técnicas avançadas & observações:** Suporte completo a `Drop-set`, `Rest-Pause`, `Cluster`, `Parciais` e `Até a Falha`, com retenção de fila fiel à técnica selecionada e campo rápido de observações por série.
- **Catálogo local PT-BR & aprendizado de rotina:** 895 exercícios em português para autocomplete instantâneo (com suporte a digitação livre e *Lazy Linking*) e aprendizado automático de treinos feitos no modo livre.
- **Importação flexível (`.xlsx`, `.json`, texto & Prompt IA):** Importe rotinas e históricos por planilha Excel, arquivo JSON, texto livre do WhatsApp ou com modelos e prompts de IA prontos para copiar, além de editor inline completo em Ajustes.
- **Dashboard Editorial:** Heatmap de consistência (12 semanas), gráfico de progressão sobreposta (`Δ%`) comparando individualmente cada exercício de um treino, detector de exercícios mais pulados, histórico expansível e backup local `.json`.
- **Comparativo pós-treino & Compartilhamento `9:16`:** Ao concluir o último exercício do treino, exibe o comparativo da sessão atual com a anterior e gera cards verticais `1080×1920` (cor sólida claro/escuro ou sobre foto de fundo) prontos para Instagram Stories e GymRats.

## Stack Técnica

- **Interface:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons
- **Banco Local & Busca:** Dexie.js (IndexedDB), Fuse.js
- **Visualização & Planilhas:** Recharts, SheetJS (`xlsx`), Canvas 2D
- **Offline / PWA:** `vite-plugin-pwa` (Workbox)

## Como Rodar Localmente

```bash
# 1. Instalar dependências
npm install

# 2. Subir servidor de desenvolvimento
npm run dev

# 3. Gerar build de produção e Service Worker PWA
npm run build
```

> **Opcional:** Para reconstruir o catálogo local de exercícios em `public/data/exercises_catalog.json`:
> ```bash
> npm run build:catalog
> ```

## Estrutura e Documentação

- [Especificação Técnica.md](./Especificação%20Técnica.md) — Arquitetura de dados, reconciliador de sessões e regras do agendador.
- [Design System e Diretrizes UI-UX - Notrofia.md](./Design%20System%20e%20Diretrizes%20UI-UX%20-%20Notrofia.md) — Paleta editorial, tipografia, coreografias de animação e padrões *Canvas-First*.
- [Plano de Produto - Notrofia.md](./Plano%20de%20Produto%20-%20Notrofia.md) — Posicionamento, roadmap em fases, go-to-market e estratégia de monetização.
