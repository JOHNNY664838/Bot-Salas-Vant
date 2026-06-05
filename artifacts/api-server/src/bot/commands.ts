import {
  SlashCommandBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  type ChatInputCommandInteraction,
  type StringSelectMenuInteraction,
  type ButtonInteraction,
  type ModalSubmitInteraction,
  MessageFlags,
} from "discord.js";
import {
  GAME_MODES,
  getBalance,
  deductBalance,
  addBalance,
  createRoom,
  getRoom,
  generateRoomCredentials,
} from "./data.js";
import {
  buildModeSelectEmbed,
  buildModeSelectMenu,
  buildConfirmEmbed,
  buildConfirmButtons,
  buildRoomPanelEmbed,
  buildRoomPanelButtons,
  buildSelectedModeEmbed,
  buildCredentialsAnnouncementEmbed,
} from "./embeds.js";

export const commands = [
  new SlashCommandBuilder()
    .setName("criar")
    .setDescription("Cria uma nova sala de jogo"),
  new SlashCommandBuilder()
    .setName("saldo")
    .setDescription("Verifica seu saldo de salas"),
  new SlashCommandBuilder()
    .setName("addsaldo")
    .setDescription("Adiciona saldo a um usuário (Admin)")
    .addUserOption((opt) =>
      opt.setName("usuario").setDescription("Usuário alvo").setRequired(true),
    )
    .addIntegerOption((opt) =>
      opt
        .setName("quantidade")
        .setDescription("Quantidade de salas")
        .setRequired(true),
    ),
].map((c) => c.toJSON());

export async function handleCriar(interaction: ChatInputCommandInteraction) {
  const userId = interaction.user.id;
  const guildId = interaction.guildId!;
  const balance = getBalance(userId, guildId);

  if (balance.balance <= 0) {
    await interaction.reply({
      content: "❌ Você não tem saldo suficiente para criar uma sala.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.reply({
    embeds: [buildModeSelectEmbed()],
    components: [buildModeSelectMenu(userId)],
    flags: MessageFlags.Ephemeral,
  });
}

export async function handleSaldo(interaction: ChatInputCommandInteraction) {
  const userId = interaction.user.id;
  const guildId = interaction.guildId!;
  const balance = getBalance(userId, guildId);

  await interaction.reply({
    content: `💰 **Seu saldo:** ${balance.balance} salas`,
    flags: MessageFlags.Ephemeral,
  });
}

export async function handleAddSaldo(interaction: ChatInputCommandInteraction) {
  const member = interaction.member as any;
  const isAdmin =
    member?.permissions?.has?.("Administrator") ||
    member?.permissions?.has?.("ManageGuild");

  if (!isAdmin) {
    await interaction.reply({
      content: "❌ Você não tem permissão para usar este comando.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const target = interaction.options.getUser("usuario", true);
  const amount = interaction.options.getInteger("quantidade", true);
  const guildId = interaction.guildId!;

  addBalance(target.id, guildId, amount);
  const newBalance = getBalance(target.id, guildId);

  await interaction.reply({
    content: `✅ Adicionado **${amount}** salas para ${target}. Novo saldo: **${newBalance.balance}** salas.`,
    flags: MessageFlags.Ephemeral,
  });
}

export async function handleSelectMode(interaction: StringSelectMenuInteraction) {
  const [, ownerId] = interaction.customId.split(":");

  if (interaction.user.id !== ownerId) {
    await interaction.reply({
      content: "❌ Este menu não é para você.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const modeId = interaction.values[0]!;
  const mode = GAME_MODES.find((m) => m.id === modeId);
  if (!mode) return;

  const userId = interaction.user.id;
  const guildId = interaction.guildId!;
  const balance = getBalance(userId, guildId);

  await interaction.update({
    embeds: [buildSelectedModeEmbed(mode)],
    components: [],
  });

  await interaction.followUp({
    embeds: [buildConfirmEmbed(mode, balance)],
    components: [buildConfirmButtons(userId, modeId)],
    flags: MessageFlags.Ephemeral,
  });
}

export async function handleConfirmRoom(interaction: ButtonInteraction) {
  const parts = interaction.customId.split(":");
  const ownerId = parts[1]!;
  const modeId = parts[2]!;

  if (interaction.user.id !== ownerId) {
    await interaction.reply({
      content: "❌ Este botão não é para você.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const mode = GAME_MODES.find((m) => m.id === modeId);
  if (!mode) return;

  const userId = interaction.user.id;
  const guildId = interaction.guildId!;

  const success = deductBalance(userId, guildId, mode.cost);
  if (!success) {
    await interaction.update({
      content: "❌ Saldo insuficiente!",
      embeds: [],
      components: [],
    });
    return;
  }

  const { roomId, password } = generateRoomCredentials();

  const room = createRoom({
    roomId,
    password,
    mode,
    createdBy: userId,
    guildId,
    channelId: interaction.channelId,
    active: true,
  });

  await interaction.update({
    content: "✅ Sala criada com sucesso!",
    embeds: [],
    components: [],
  });

  const panelMsg = await interaction.followUp({
    embeds: [buildRoomPanelEmbed(room)],
    components: buildRoomPanelButtons(room.id),
    flags: MessageFlags.Ephemeral,
  });

  room.panelMessageId = panelMsg.id;
}

export async function handleCancelRoom(interaction: ButtonInteraction) {
  const parts = interaction.customId.split(":");
  const ownerId = parts[1]!;

  if (interaction.user.id !== ownerId) {
    await interaction.reply({
      content: "❌ Este botão não é para você.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.update({
    content: "❌ Criação de sala cancelada.",
    embeds: [],
    components: [],
  });
}

export async function handleRoomStart(interaction: ButtonInteraction) {
  const roomId = interaction.customId.split(":")[1]!;
  const room = getRoom(roomId);

  if (!room) {
    await interaction.reply({ content: "❌ Sala não encontrada.", flags: MessageFlags.Ephemeral });
    return;
  }

  if (room.createdBy !== interaction.user.id) {
    await interaction.reply({
      content: "❌ Apenas o criador pode iniciar a sala.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.reply({
    content: `▶️ **Sala iniciada!**\n\n🔢 **ID:** \`${room.roomId}\`\n🔑 **Senha:** \`${room.password}\`\n🎮 **Modo:** ${room.mode.name}`,
    flags: MessageFlags.Ephemeral,
  });
}

export async function handleRoomKick(interaction: ButtonInteraction) {
  const roomId = interaction.customId.split(":")[1]!;
  const room = getRoom(roomId);

  if (!room) {
    await interaction.reply({ content: "❌ Sala não encontrada.", flags: MessageFlags.Ephemeral });
    return;
  }

  if (room.createdBy !== interaction.user.id) {
    await interaction.reply({
      content: "❌ Apenas o criador pode expulsar jogadores.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.reply({
    content: "🗑️ Use este ID para expulsar um jogador da sala: `" + room.roomId + "`",
    flags: MessageFlags.Ephemeral,
  });
}

export async function handleRoomSend(interaction: ButtonInteraction) {
  const roomId = interaction.customId.split(":")[1]!;
  const room = getRoom(roomId);

  if (!room) {
    await interaction.reply({ content: "❌ Sala não encontrada.", flags: MessageFlags.Ephemeral });
    return;
  }

  if (room.createdBy !== interaction.user.id) {
    await interaction.reply({
      content: "❌ Apenas o criador pode enviar a sala.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.reply({
    content:
      `📤 **Sala enviada para o canal!**\n\n` +
      `🎮 **Modo:** ${room.mode.name}\n` +
      `🔢 **ID:** \`${room.roomId}\`\n` +
      `🔑 **Senha:** \`${room.password}\`\n\n` +
      `_Marque os 2 jogadores para informar as credenciais._`,
  });
}

// Opens a modal where the user types the real room ID and password
export async function handleRoomCredentials(interaction: ButtonInteraction) {
  const roomId = interaction.customId.split(":")[1]!;
  const room = getRoom(roomId);

  if (!room) {
    await interaction.reply({ content: "❌ Sala não encontrada.", flags: MessageFlags.Ephemeral });
    return;
  }

  if (room.createdBy !== interaction.user.id) {
    await interaction.reply({
      content: "❌ Apenas o criador pode definir as credenciais.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const modal = new ModalBuilder()
    .setCustomId(`modal_credentials:${roomId}`)
    .setTitle("🔑 Informar ID e Senha da Sala");

  const idInput = new TextInputBuilder()
    .setCustomId("sala_id")
    .setLabel("ID da Sala (Free Fire)")
    .setStyle(TextInputStyle.Short)
    .setPlaceholder("Ex: 721904")
    .setValue(room.roomId)
    .setRequired(true)
    .setMaxLength(20);

  const senhaInput = new TextInputBuilder()
    .setCustomId("sala_senha")
    .setLabel("Senha da Sala")
    .setStyle(TextInputStyle.Short)
    .setPlaceholder("Ex: 1234")
    .setValue(room.password)
    .setRequired(true)
    .setMaxLength(20);

  modal.addComponents(
    new ActionRowBuilder<TextInputBuilder>().addComponents(idInput),
    new ActionRowBuilder<TextInputBuilder>().addComponents(senhaInput),
  );

  await interaction.showModal(modal);
}

// Handles the modal submission — sends a public announcement embed in the channel
export async function handleCredentialsModalSubmit(interaction: ModalSubmitInteraction) {
  const roomId = interaction.customId.split(":")[1]!;
  const room = getRoom(roomId);

  if (!room) {
    await interaction.reply({ content: "❌ Sala não encontrada.", flags: MessageFlags.Ephemeral });
    return;
  }

  const newRoomId = interaction.fields.getTextInputValue("sala_id").trim();
  const newPassword = interaction.fields.getTextInputValue("sala_senha").trim();

  // Update the stored credentials
  room.roomId = newRoomId;
  room.password = newPassword;

  await interaction.reply({
    content: "✅ Credenciais atualizadas! Enviando anúncio no canal...",
    flags: MessageFlags.Ephemeral,
  });

  // Send a beautiful public embed in the channel
  const channel = interaction.channel;
  if (channel && "send" in channel && typeof channel.send === "function") {
    await (channel as any).send({
      embeds: [buildCredentialsAnnouncementEmbed(room, interaction.user)],
    });
  }
}
