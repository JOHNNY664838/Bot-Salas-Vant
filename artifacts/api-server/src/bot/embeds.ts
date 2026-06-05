import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  type APIEmbed,
} from "discord.js";
import { GAME_MODES, type GameMode, type Room, type UserBalance } from "./data.js";

export function buildModeSelectEmbed(): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle("Escolha o modo de jogo...")
    .setColor(0x2b2d31)
    .setDescription(
      GAME_MODES.map((m) => `${m.emoji} **${m.name}**\n${m.description}`).join("\n\n"),
    );
}

export function buildModeSelectMenu(userId: string): ActionRowBuilder<StringSelectMenuBuilder> {
  const select = new StringSelectMenuBuilder()
    .setCustomId(`select_mode:${userId}`)
    .setPlaceholder("Selecione o modo de jogo...")
    .addOptions(
      GAME_MODES.map((m) =>
        new StringSelectMenuOptionBuilder()
          .setLabel(m.name)
          .setDescription(m.description)
          .setValue(m.id)
          .setEmoji(m.emoji),
      ),
    );
  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);
}

export function buildConfirmEmbed(mode: GameMode, balance: UserBalance): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle(":white_check_mark::two: Confirmar Criação")
    .setDescription(
      `Você está prestes a criar uma sala **${mode.name}**.\n\n` +
        `:moneybag: **Saldo atual**\n${balance.balance} salas\n` +
        `${mode.emoji} **Custo**\n${mode.cost} sala\n` +
        `:cloud: **Saldo após**\n${balance.balance - mode.cost} salas`,
    )
    .setColor(0x2b2d31);
}

export function buildConfirmButtons(userId: string, modeId: string): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`confirm_room:${userId}:${modeId}`)
      .setLabel("✅ Confirmar")
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(`cancel_room:${userId}`)
      .setLabel("❌ Cancelar")
      .setStyle(ButtonStyle.Danger),
  );
}

export function buildRoomPanelEmbed(room: Room): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle("Painel da Sala - Vortex")
    .setDescription(
      `✅ **Sala criada!**\n\nSala criada com sucesso! Use os botões abaixo para gerenciar.\n\n` +
        `:information_source: **Informações da Sala**\n` +
        `• **ID da Sala:** ${room.roomId}\n` +
        `• **Senha:** ${room.password}\n` +
        `• **Modo:** ${room.mode.name}\n` +
        `• **Início Automático:** em alguns minuto(s)\n\n` +
        `_Última atualização • agora_`,
    )
    .setColor(0x5865f2)
    .setThumbnail(
      "https://cdn.discordapp.com/attachments/placeholder/vortex.png",
    )
    .setFooter({ text: `Criado por solicitação • ID: ${room.id}` });
}

export function buildRoomPanelButtons(roomId: string): ActionRowBuilder<ButtonBuilder>[] {
  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`room_start:${roomId}`)
      .setLabel("▶ Iniciar Sala")
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(`room_kick:${roomId}`)
      .setLabel("🗑 Expulsar")
      .setStyle(ButtonStyle.Danger),
  );
  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`room_send:${roomId}`)
      .setLabel("📤 Enviar Sala")
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`room_credentials:${roomId}`)
      .setLabel("🔑 ID E SENHA")
      .setStyle(ButtonStyle.Secondary),
  );
  return [row1, row2];
}

export function buildSelectedModeEmbed(mode: GameMode): EmbedBuilder {
  return new EmbedBuilder()
    .setTitle("Escolha o modo:")
    .setDescription(`${mode.emoji} ${mode.name}`)
    .setColor(0x2b2d31);
}
