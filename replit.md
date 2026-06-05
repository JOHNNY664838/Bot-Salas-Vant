# Bot Salas Vortex

Bot do Discord para gerenciamento de salas de jogo, com sistema de saldo, modos de jogo selecionáveis e painel de controle interativo.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server + Discord bot (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- Required env: `DISCORD_TOKEN`, `DISCORD_CLIENT_ID`

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- Discord: discord.js v14
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server/src/bot/` — toda a lógica do bot
  - `data.ts` — dados em memória: saldos, salas, modos de jogo
  - `commands.ts` — handlers de slash commands e interações
  - `embeds.ts` — builders de embeds e componentes Discord
  - `index.ts` — inicialização do client Discord e roteamento de eventos

## Architecture decisions

- Bot e API Express rodam no mesmo processo para simplicidade
- Dados em memória (Map) — reiniciar o servidor zera saldos/salas. Adicionar DB se necessário.
- Slash commands registrados globalmente no boot (pode demorar até 1h para propagar em novos servidores)
- Cada sala tem ID único interno + ID/senha do jogo gerados aleatoriamente

## Product

- `/criar` — abre menu de seleção de modo de jogo (efêmero)
- `/saldo` — mostra saldo atual em "salas"
- `/addsaldo @user quantidade` — admin adiciona saldo a um usuário
- Fluxo: selecionar modo → confirmar com preview de custo → painel da sala com botões (Iniciar, Expulsar, Enviar Sala, ID E SENHA)
- Novos usuários começam com 10 salas de saldo

## User preferences

- Bot em português (pt-BR)
- Interface inspirada no "Salas Bot Vortex" original

## Gotchas

- Slash commands globais podem demorar até 1h para aparecer em servidores novos
- Para testar instantaneamente: use comandos de guild (trocar `applicationCommands(clientId)` por `applicationGuildCommands(clientId, guildId)`)
- Dados são perdidos ao reiniciar — adicionar PostgreSQL para persistência

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
