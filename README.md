# DUPLA DA TROPA

> **DOIS JOGADORES. UMA EQUIPE. UMA MISSÃO.**

Jogo arcade de corrida cooperativo online para **2 jogadores em Pixel Art 16-bit**, pertencente ao universo **A Grande Família**, desenvolvido em repositório e ciclo de deploy independentes.

---

## Arquitetura do Projeto

```text
/dupla-da-tropa
├── public/
│   ├── index.html                  # Telas: Menu, Entrar em Sala, Lobby, Partida, Resultado, Ranking
│   ├── css/style.css               # Tema Arcade 16-bit escuro (roxo/azul/neon) e responsivo
│   └── js/
│       ├── shared/GameConfig.js    # Catálogo dos 15 personagens, metas e PRNG determinístico
│       ├── game/
│       │   ├── audio/RetroAudio.js             # Sintetizador 16-bit Web Audio API
│       │   ├── characters/PixelSpriteGenerator.js  # Spritesheets 32x48 (7 estados)
│       │   └── CoopGameEngine.js               # Motor 2 faixas compartilhadas + skills
│       ├── multiplayer/CoopSocketClient.js     # Cliente WebSocket + reconexão + ping
│       └── ui/AppController.js                 # Orquestração das telas, HUD e controles
├── server/
│   ├── database/Database.js                    # Persistência SQLite (node:sqlite)
│   ├── rooms/CoopRoomManager.js                # Salas 2 vagas, códigos, prontidão e grace 30s
│   ├── sessions/CoopSessionManager.js          # Identidade persistente, rate limit e handoff RUN
│   ├── ranking/CoopRankingManager.js           # Ranking cooperativo exclusivo e validação
│   └── websocket/CoopWebSocketManager.js       # Eventos WebSocket em tempo real
├── tests/run-tests.js              # Testes automatizados HTTP + WebSocket + SQLite
├── server.js                       # Servidor Express + WebSocket
├── package.json
├── render.yaml                     # Configuração pronta para deploy no Render
└── .env.example
```

---

## Como Executar Localmente

Pré-requisito: **Node.js >= 22.5.0** (testado com Node v24.19.0).

```bash
# 1. Instalar dependências
npm install

# 2. Iniciar o servidor
npm start

# 3. Rodar os testes automatizados (HTTP + WebSocket + SQLite)
npm test
```

Acesse no navegador: `http://localhost:3000`
Para testar o multiplayer online localmente, abra **duas abas ou dois navegadores diferentes**, crie uma sala em um e entre com o código no outro.

---

## Variáveis de Ambiente

Veja `.env.example`:

| Variável | Padrão | Descrição |
| --- | --- | --- |
| `PORT` | `3000` | Porta HTTP/WebSocket do servidor |
| `NODE_ENV` | `development` | Ambiente (`development` ou `production`) |
| `DB_PATH` | `./data/dupla_da_tropa.db` | Caminho do banco SQLite |
| `ROOM_EXPIRE_MS` | `300000` | Tempo de expiração de salas ociosas (ms) |
| `RECONNECT_GRACE_MS` | `30000` | Janela de reconexão em partida ativa (30s) |
| `RUN_INTEGRATION_SECRET` | `change-me-in-production` | Segredo HMAC-SHA256 para futura integração com o RUN |

---

## Publicação no Render

1. Suba este repositório no GitHub.
2. No painel do Render, clique em **New + → Blueprint** (ou **Web Service**) e selecione o repositório.
3. O arquivo `render.yaml` já configura:
   - `buildCommand: npm install`
   - `startCommand: node server.js`
   - `healthCheckPath: /api/health`
   - Variáveis de ambiente e geração automática de `RUN_INTEGRATION_SECRET`.

---

## Integração Futura com A GRANDE FAMÍLIA RUN

1. **Primeira versão (atual):** No menu principal do *A Grande Família RUN*, adicione um botão **DUPLA DA TROPA** que abre a URL pública deste projeto em uma nova aba (`window.open('https://seu-dupla-da-tropa.onrender.com', '_blank', 'noopener')`).
2. **Futura integração de identidade:** O endpoint `POST /api/auth/run-handoff` já está preparado para receber um `handoffToken` assinado com HMAC-SHA256 pelo backend do RUN (nunca expondo `playerSecret` em URLs públicas).
