<p align="center">
  <img src="public/logo.svg" alt="Notrofia" width="112" />
</p>

<h1 align="center">Notrofia.</h1>

<p align="center">
  <strong>Registro de cargas <em>zero-friction</em> para musculação e cardio — 100% offline-first PWA.</strong>
</p>

<p align="center">
  <a href="https://notrofia.netlify.app/">
    <img src="https://img.shields.io/badge/Acessar_App-notrofia.netlify.app-F24E1E?style=for-the-badge&logo=netlify&logoColor=FFFFFF" alt="Acessar Notrofia" />
  </a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-161F30?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-161F30?style=flat-square&logo=typescript&logoColor=3178C6" alt="TypeScript 5.7" />
  <img src="https://img.shields.io/badge/Vite-6-161F30?style=flat-square&logo=vite&logoColor=646CFF" alt="Vite 6" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-161F30?style=flat-square&logo=tailwindcss&logoColor=38BDF8" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/PWA-Offline--First-F24E1E?style=flat-square" alt="PWA Offline-First" />
  <img src="https://img.shields.io/badge/IndexedDB-Dexie.js-161F30?style=flat-square" alt="IndexedDB Dexie" />
</p>

---

Velocidade de bloco de notas durante o treino, inteligência analítica e estética editorial no pós-treino. O **Notrofia** roda diretamente no navegador ou instalado na tela inicial do celular (iOS e Android), persistindo todos os treinos localmente em **IndexedDB** sem exigir conta, login ou servidor externo.

## Telas do App

<div align="center">
  <table>
    <tr>
      <td align="center" width="33%">
        <img src="docs/screenshots/logger-light.png" alt="Tela principal do Notrofia no Modo Claro" width="230" />
        <br />
        <sub><strong>Registro diário (Modo Claro)</strong></sub>
      </td>
      <td align="center" width="33%">
        <img src="docs/screenshots/logger-dark.png" alt="Tela principal do Notrofia no Modo Escuro Obsidian Navy" width="230" />
        <br />
        <sub><strong>Modo Escuro (Obsidian Navy)</strong></sub>
      </td>
      <td align="center" width="33%">
        <img src="docs/screenshots/library-legends.png" alt="Biblioteca de Treinos e fichas das Lendas" width="230" />
        <br />
        <sub><strong>Biblioteca de Treinos &amp; Lendas</strong></sub>
      </td>
    </tr>
    <tr>
      <td align="center" width="33%">
        <img src="docs/screenshots/dashboard-reports.png" alt="Dashboard de Relatórios, Calendário Mensal e Progressão" width="230" />
        <br />
        <sub><strong>Relatórios &amp; Consistência</strong></sub>
      </td>
      <td align="center" width="33%">
        <img src="docs/screenshots/share-card.png" alt="Estúdio de compartilhamento 9:16 no Modo Escuro" width="230" />
        <br />
        <sub><strong>Estúdio de Cards 9:16</strong></sub>
      </td>
      <td align="center" width="33%">
        <img src="docs/screenshots/onboarding-tour.png" alt="Tutorial guiado com destaque em spotlight para novos usuários" width="230" />
        <br />
        <sub><strong>Tutorial Guiado (Onboarding)</strong></sub>
      </td>
    </tr>
  </table>
</div>

## Principais Recursos

- **Registro em 1 toque & *Ghost State*:** abre direto no treino do dia (agendamento semanal ou cíclico), pré-preenche a última carga e repetições realizadas em opacidade reduzida e registra séries sem cronômetros invasivos nem telas intermediárias.
- **Ergonomia real de academia:** alternância direta entre **`Kg`** e **`Placas`** com micro-aditivo **`+ halter / kg`** (`3 pl + 2 kg`), estágio dedicado para **Cardio** com opção limpa de **pular cardio** ou usar o modo excepcional **Só Cardio**, edição em tempo real ao tocar na pílula `Série X` e **série extra excepcional** (`4/3`) segurando `Registrar Série` por 2 segundos na última série.
- **Biblioteca de Treinos & Lendas:** 13 fichas curadas em PT-BR — de divisões essenciais (`Push/Pull/Legs`, `Upper/Lower`, `Full Body`, `ABCDE`), foco em glúteos/inferiores e prevenção (`Prehab` e `McGill Big 3`) até treinos clássicos de **Arnold Schwarzenegger**, **Tom Platz**, **Dorian Yates**, **Mike Mentzer** e **CBUM** — com repetições de referência e opção de adotar na rotina ou treinar **Só Hoje**.
- **Técnicas avançadas & observações:** suporte a `Drop-set`, `Rest-Pause`, `Cluster`, `Parciais` e `Até a Falha`, com retenção inteligente de fila conforme a técnica selecionada e notas rápidas por série.
- **Tutorial guiado & Tema editorial:** *tour* simples de 3 passos para iniciantes logo na estreia do app (pulável a qualquer momento e reexibível em **Ajustes**) e temas **Claro**, **Escuro (Obsidian Navy)** e **Sistema**.
- **Catálogo local PT-BR & importação flexível:** **895 exercícios** em português com busca instantânea (`Fuse.js`), suporte a digitação livre com *Lazy Linking* e importação de rotinas e históricos via **`.xlsx`**, **`.json`**, texto livre ou **Prompt de IA** pronto para copiar.
- **Relatórios, Consistência & Compartilhamento `9:16`:** calendário mensal de consistência e sequência (*streak*), gráfico de progressão por exercício (`Δ%`), comparativo pós-treino ao encerrar a sessão, exportação/restauração local em `.json` e geração de cards verticais (`1080×1920`) nos layouts **Editorial**, **Pôster** e **Ficha**.

## Arquitetura & Performance PWA

- **100% Local & Privado:** todos os treinos, rotinas, séries e métricas ficam armazenados no dispositivo via **IndexedDB** (`Dexie.js`).
- **Carregamento sob demanda (*code-splitting*):** biblioteca de treinos, relatórios (`Recharts`), importador Excel (`SheetJS`), estúdio de compartilhamento (`Canvas 2D`) e tutorial guiado são carregados em *chunks* separados apenas quando abertos.
- **Instalação móvel otimizada:** `vite-plugin-pwa` com Workbox para cache offline de assets, fontes e banners, *boot shell* imediato e retomada rápida sem repetir tela de carregamento em sessões recentes.

## Stack Técnica

| Camada | Tecnologias |
| :--- | :--- |
| **Interface & Estilo** | React 19, TypeScript, Tailwind CSS v4, Lucide Icons |
| **Persistência & Busca** | Dexie.js (IndexedDB), Fuse.js |
| **Relatórios & Arquivos** | Recharts, SheetJS (`xlsx`), Canvas 2D |
| **Build & PWA** | Vite 6, `vite-plugin-pwa` (Workbox) |

## Estrutura do Projeto

```text
Notrofia/
├── public/
│   ├── banners/            # Banners dos treinos da Biblioteca
│   ├── data/               # Catálogo local PT-BR (exercises_catalog.json)
│   └── icons/              # Ícones PWA e Apple Touch Icon
├── scripts/
│   └── build-exercises-catalog.mjs
├── src/
│   ├── components/         # Logger principal, ícones, onboarding, biblioteca, importador e dashboard
│   ├── data/               # Presets curados de treinos (carregamento lazy)
│   ├── db/                 # Schema Dexie.js e seed inicial em background
│   ├── hooks/              # Estado ativo do treino, busca fuzzy e tema
│   ├── services/           # Motor analítico, streak, parser, scheduler, backup e renderizador 9:16
│   └── types/              # Contratos TypeScript de domínio
└── vite.config.ts
```

## Como Rodar Localmente e Gerar Produção

```bash
# 1. Instalar dependências
npm install

# 2. Subir servidor de desenvolvimento
npm run dev

# 3. Gerar build de produção + Service Worker PWA em dist/
npm run build

# 4. Pré-visualizar o build de produção localmente
npm run preview
```

> **Opcional:** Para regenerar o catálogo local de exercícios em `public/data/exercises_catalog.json`:
> ```bash
> npm run build:catalog
> ```

O comando `npm run build` gera em `dist/` uma aplicação estática pronta para publicação direta em qualquer hospedagem HTTPS com suporte a SPA/PWA (como **Vercel**, **Netlify** ou **Cloudflare Pages**).
