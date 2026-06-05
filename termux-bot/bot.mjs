import "dotenv/config";
import {
  Client,
  GatewayIntentBits,
  Events,
  REST,
  Routes,
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  MessageFlags,
} from "discord.js";

// ─────────────────────────────────────────
// MODOS DE JOGO
// ─────────────────────────────────────────
const GAME_MODES = [
  { id: "4v4_padrao",      name: "4v4 Padrão Apostado", description: "O clássico 4v4 com regras de aposta.", emoji: "💥", cost: 1 },
  { id: "1v1_gel_infinito",name: "1v1 Gel Infinito",    description: "Duelo 1v1 com gelo ilimitado.",        emoji: "❄️", cost: 1 },
  { id: "tatico",          name: "Tático",              description: "Modo focado em estratégia e times.",   emoji: "🛡️", cost: 1 },
  { id: "full_capa",       name: "Full Capa",           description: "Modo Full Capa especial.",             emoji: "🌿", cost: 1 },
];

// ─────────────────────────────────────────
// DADOS EM MEMÓRIA
// ─────────────────────────────────────────
const balances = new Map();
const rooms    = new Map();

function getBalance(userId, guildId) {
  const key = `${guildId}:${userId}`;
  if (!balances.has(key)) balances.set(key, { userId, guildId, balance: 10 });
  return balances.get(key);
}
function deductBalance(userId, guildId, cost) {
  const b = getBalance(userId, guildId);
  if (b.balance < cost) return false;
  b.balance -= cost;
  return true;
}
function addBalance(userId, guildId, amount) {
  getBalance(userId, guildId).balance += amount;
}
function createRoom(data) {
  const id = Math.random().toString(36).substring(2, 10).toUpperCase();
  const room = { ...data, id, createdAt: new Date() };
  rooms.set(id, room);
  return room;
}
function getRoom(id) { return rooms.get(id); }
function generateCredentials() {
  return {
    roomId:   Math.floor(100000 + Math.random() * 900000).toString(),
    password: Math.floor(10     + Math.random() * 90    ).toString(),
  };
}

// ─────────────────────────────────────────
// SLASH COMMANDS
// ─────────────────────────────────────────
const commands = [
  new SlashCommandBuilder().setName("criar").setDescription("Cria uma nova sala de jogo"),
  new SlashCommandBuilder().setName("saldo").setDescription("Verifica seu saldo de salas"),
  new SlashCommandBuilder()
    .setName("addsaldo")
    .setDescription("Adiciona saldo a um usuário (Admin)")
    .addUserOption(o => o.setName("usuario").setDescription("Usuário alvo").setRequired(true))
    .addIntegerOption(o => o.setName("quantidade").setDescription("Quantidade de salas").setRequired(true)),
].map(c => c.toJSON());

// ─────────────────────────────────────────
// EMBEDS & COMPONENTES
// ─────────────────────────────────────────
function modeSelectEmbed() {
  return new EmbedBuilder()
    .setTitle("Escolha o modo de jogo...")
    .setColor(0x2b2d31)
    .setDescription(GAME_MODES.map(m => `${m.emoji} **${m.name}**\n${m.description}`).join("\n\n"));
}

function modeSelectMenu(userId) {
  const select = new StringSelectMenuBuilder()
    .setCustomId(`select_mode:${userId}`)
    .setPlaceholder("Selecione o modo de jogo...")
    .addOptions(GAME_MODES.map(m =>
      new StringSelectMenuOptionBuilder()
        .setLabel(m.name).setDescription(m.description).setValue(m.id).setEmoji(m.emoji)
    ));
  return new ActionRowBuilder().addComponents(select);
}

function confirmEmbed(mode, balance) {
  return new EmbedBuilder()
    .setTitle("✅ Confirmar Criação")
    .setColor(0x2b2d31)
    .setDescription(
      `Você está prestes a criar uma sala **${mode.name}**.\n\n` +
      `:moneybag: **Saldo atual**\n${balance.balance} salas\n\n` +
      `${mode.emoji} **Custo**\n${mode.cost} sala\n\n` +
      `:cloud: **Saldo após**\n${balance.balance - mode.cost} salas`
    );
}

function confirmButtons(userId, modeId) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`confirm_room:${userId}:${modeId}`).setLabel("✅ Confirmar").setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId(`cancel_room:${userId}`).setLabel("❌ Cancelar").setStyle(ButtonStyle.Danger),
  );
}

function panelEmbed(room) {
  const now = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return new EmbedBuilder()
    .setTitle("🎮 Painel da Sala — Vortex")
    .setColor(0x5865f2)
    .setDescription(
      `Sala criada com sucesso! Use os botões abaixo para gerenciar.\n\n` +
      `:information_source: **Informações da Sala**\n` +
      `• **ID da Sala:** \`${room.roomId}\`\n` +
      `• **Senha:** \`${room.password}\`\n` +
      `• **Modo:** ${room.mode.emoji} ${room.mode.name}\n` +
      `• **Início Automático:** em alguns minuto(s)\n\n` +
      `_Última atualização • ${now}_`
    )
    .setFooter({ text: `Painel da Sala • ID interno: ${room.id}` });
}

function panelButtons(roomId) {
  const r1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`room_start:${roomId}`).setLabel("▶ Iniciar Sala").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId(`room_kick:${roomId}`).setLabel("🗑 Expulsar").setStyle(ButtonStyle.Danger),
  );
  const r2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId(`room_send:${roomId}`).setLabel("📤 Enviar Sala").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId(`room_credentials:${roomId}`).setLabel("🔑 ID E SENHA").setStyle(ButtonStyle.Secondary),
  );
  return [r1, r2];
}

function announcementEmbed(room, user) {
  const now = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return new EmbedBuilder()
    .setTitle(`${room.mode.emoji} Sala Disponível — ${room.mode.name}`)
    .setColor(0x57f287)
    .setDescription(
      `> Uma nova sala foi criada e está pronta para entrar!\n\n` +
      `🔢 **ID da Sala**\n\`\`\`${room.roomId}\`\`\`` +
      `🔑 **Senha**\n\`\`\`${room.password}\`\`\`` +
      `🎮 **Modo de Jogo**\n${room.mode.emoji} ${room.mode.name}\n> ${room.mode.description}\n\n` +
      `👤 **Criado por:** <@${user.id}>\n` +
      `🕐 **Horário:** ${now}`
    )
    .setFooter({ text: "Salas Bot Vortex • Entre rápido antes que encha!" })
    .setTimestamp();
}

// ─────────────────────────────────────────
// HANDLERS
// ─────────────────────────────────────────
async function onCriar(i) {
  const bal = getBalance(i.user.id, i.guildId);
  if (bal.balance <= 0) {
    return i.reply({ content: "❌ Você não tem saldo suficiente.", flags: MessageFlags.Ephemeral });
  }
  await i.reply({ embeds: [modeSelectEmbed()], components: [modeSelectMenu(i.user.id)], flags: MessageFlags.Ephemeral });
}

async function onSaldo(i) {
  const bal = getBalance(i.user.id, i.guildId);
  await i.reply({ content: `💰 **Seu saldo:** ${bal.balance} salas`, flags: MessageFlags.Ephemeral });
}

async function onAddSaldo(i) {
  const perms = i.member?.permissions;
  if (!perms?.has("Administrator") && !perms?.has("ManageGuild")) {
    return i.reply({ content: "❌ Sem permissão.", flags: MessageFlags.Ephemeral });
  }
  const target = i.options.getUser("usuario", true);
  const amount = i.options.getInteger("quantidade", true);
  addBalance(target.id, i.guildId, amount);
  const newBal = getBalance(target.id, i.guildId);
  await i.reply({ content: `✅ **+${amount}** salas para <@${target.id}>. Novo saldo: **${newBal.balance}** salas.`, flags: MessageFlags.Ephemeral });
}

async function onSelectMode(i) {
  const [, ownerId] = i.customId.split(":");
  if (i.user.id !== ownerId) return i.reply({ content: "❌ Este menu não é para você.", flags: MessageFlags.Ephemeral });

  const modeId = i.values[0];
  const mode = GAME_MODES.find(m => m.id === modeId);
  if (!mode) return;

  const bal = getBalance(i.user.id, i.guildId);
  await i.update({ embeds: [new EmbedBuilder().setTitle("Escolha o modo:").setDescription(`${mode.emoji} ${mode.name}`).setColor(0x2b2d31)], components: [] });
  await i.followUp({ embeds: [confirmEmbed(mode, bal)], components: [confirmButtons(i.user.id, modeId)], flags: MessageFlags.Ephemeral });
}

async function onConfirmRoom(i) {
  const [, ownerId, modeId] = i.customId.split(":");
  if (i.user.id !== ownerId) return i.reply({ content: "❌ Este botão não é para você.", flags: MessageFlags.Ephemeral });

  const mode = GAME_MODES.find(m => m.id === modeId);
  if (!mode) return;

  if (!deductBalance(i.user.id, i.guildId, mode.cost)) {
    return i.update({ content: "❌ Saldo insuficiente!", embeds: [], components: [] });
  }

  const { roomId, password } = generateCredentials();
  const room = createRoom({ roomId, password, mode, createdBy: i.user.id, guildId: i.guildId, channelId: i.channelId, active: true });

  await i.update({ content: "✅ Sala criada com sucesso!", embeds: [], components: [] });
  await i.followUp({ embeds: [panelEmbed(room)], components: panelButtons(room.id), flags: MessageFlags.Ephemeral });
}

async function onCancelRoom(i) {
  const [, ownerId] = i.customId.split(":");
  if (i.user.id !== ownerId) return i.reply({ content: "❌ Este botão não é para você.", flags: MessageFlags.Ephemeral });
  await i.update({ content: "❌ Criação cancelada.", embeds: [], components: [] });
}

async function onRoomStart(i) {
  const room = getRoom(i.customId.split(":")[1]);
  if (!room) return i.reply({ content: "❌ Sala não encontrada.", flags: MessageFlags.Ephemeral });
  if (room.createdBy !== i.user.id) return i.reply({ content: "❌ Apenas o criador pode iniciar.", flags: MessageFlags.Ephemeral });
  await i.reply({ content: `▶️ **Sala iniciada!**\n🔢 **ID:** \`${room.roomId}\`\n🔑 **Senha:** \`${room.password}\`\n🎮 **Modo:** ${room.mode.name}`, flags: MessageFlags.Ephemeral });
}

async function onRoomKick(i) {
  const room = getRoom(i.customId.split(":")[1]);
  if (!room) return i.reply({ content: "❌ Sala não encontrada.", flags: MessageFlags.Ephemeral });
  if (room.createdBy !== i.user.id) return i.reply({ content: "❌ Apenas o criador pode expulsar.", flags: MessageFlags.Ephemeral });
  await i.reply({ content: `🗑️ ID da sala para expulsar: \`${room.roomId}\``, flags: MessageFlags.Ephemeral });
}

async function onRoomSend(i) {
  const room = getRoom(i.customId.split(":")[1]);
  if (!room) return i.reply({ content: "❌ Sala não encontrada.", flags: MessageFlags.Ephemeral });
  if (room.createdBy !== i.user.id) return i.reply({ content: "❌ Apenas o criador pode enviar.", flags: MessageFlags.Ephemeral });
  await i.reply({
    content: `📤 **Sala enviada!**\n🎮 **Modo:** ${room.mode.name}\n🔢 **ID:** \`${room.roomId}\`\n🔑 **Senha:** \`${room.password}\`\n_Marque os 2 jogadores._`,
  });
}

async function onRoomCredentials(i) {
  const room = getRoom(i.customId.split(":")[1]);
  if (!room) return i.reply({ content: "❌ Sala não encontrada.", flags: MessageFlags.Ephemeral });
  if (room.createdBy !== i.user.id) return i.reply({ content: "❌ Apenas o criador pode definir as credenciais.", flags: MessageFlags.Ephemeral });

  const modal = new ModalBuilder()
    .setCustomId(`modal_credentials:${room.id}`)
    .setTitle("🔑 Informar ID e Senha da Sala")
    .addComponents(
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId("sala_id").setLabel("ID da Sala (Free Fire)")
          .setStyle(TextInputStyle.Short).setPlaceholder("Ex: 721904").setValue(room.roomId).setRequired(true).setMaxLength(20)
      ),
      new ActionRowBuilder().addComponents(
        new TextInputBuilder().setCustomId("sala_senha").setLabel("Senha da Sala")
          .setStyle(TextInputStyle.Short).setPlaceholder("Ex: 1234").setValue(room.password).setRequired(true).setMaxLength(20)
      ),
    );

  await i.showModal(modal);
}

async function onCredentialsModal(i) {
  const room = getRoom(i.customId.split(":")[1]);
  if (!room) return i.reply({ content: "❌ Sala não encontrada.", flags: MessageFlags.Ephemeral });

  room.roomId   = i.fields.getTextInputValue("sala_id").trim();
  room.password = i.fields.getTextInputValue("sala_senha").trim();

  await i.reply({ content: "✅ Credenciais atualizadas! Enviando anúncio...", flags: MessageFlags.Ephemeral });

  if (i.channel && typeof i.channel.send === "function") {
    await i.channel.send({ embeds: [announcementEmbed(room, i.user)] });
  }
}

// ─────────────────────────────────────────
// INICIALIZAÇÃO
// ─────────────────────────────────────────
const TOKEN     = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.DISCORD_CLIENT_ID;

if (!TOKEN || !CLIENT_ID) {
  console.error("❌ Configure DISCORD_TOKEN e DISCORD_CLIENT_ID no arquivo .env");
  process.exit(1);
}

// Registrar slash commands
const rest = new REST().setToken(TOKEN);
try {
  console.log("📡 Registrando slash commands...");
  await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
  console.log("✅ Slash commands registrados com sucesso!");
} catch (err) {
  console.error("❌ Erro ao registrar comandos:", err.message);
}

// Iniciar bot
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
});

client.once(Events.ClientReady, c => {
  console.log(`✅ Bot online como ${c.user.tag}`);
  console.log(`📌 Servers: ${c.guilds.cache.size}`);
});

client.on(Events.InteractionCreate, async interaction => {
  try {
    if (interaction.isChatInputCommand()) {
      if (interaction.commandName === "criar")    await onCriar(interaction);
      if (interaction.commandName === "saldo")    await onSaldo(interaction);
      if (interaction.commandName === "addsaldo") await onAddSaldo(interaction);
    } else if (interaction.isStringSelectMenu()) {
      if (interaction.customId.startsWith("select_mode:")) await onSelectMode(interaction);
    } else if (interaction.isButton()) {
      const id = interaction.customId;
      if (id.startsWith("confirm_room:"))    await onConfirmRoom(interaction);
      else if (id.startsWith("cancel_room:"))     await onCancelRoom(interaction);
      else if (id.startsWith("room_start:"))      await onRoomStart(interaction);
      else if (id.startsWith("room_kick:"))       await onRoomKick(interaction);
      else if (id.startsWith("room_send:"))       await onRoomSend(interaction);
      else if (id.startsWith("room_credentials:"))await onRoomCredentials(interaction);
    } else if (interaction.isModalSubmit()) {
      if (interaction.customId.startsWith("modal_credentials:")) await onCredentialsModal(interaction);
    }
  } catch (err) {
    console.error("Erro na interação:", err);
  }
});

await client.login(TOKEN);
