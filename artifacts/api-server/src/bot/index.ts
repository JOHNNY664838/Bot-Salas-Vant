import {
  Client,
  GatewayIntentBits,
  Events,
  REST,
  Routes,
  type ChatInputCommandInteraction,
  type StringSelectMenuInteraction,
  type ButtonInteraction,
  type ModalSubmitInteraction,
} from "discord.js";
import { logger } from "../lib/logger.js";
import { commands } from "./commands.js";
import {
  handleCriar,
  handleSaldo,
  handleAddSaldo,
  handleSelectMode,
  handleConfirmRoom,
  handleCancelRoom,
  handleRoomStart,
  handleRoomKick,
  handleRoomSend,
  handleRoomCredentials,
  handleCredentialsModalSubmit,
} from "./commands.js";

export async function startBot() {
  const token = process.env["DISCORD_TOKEN"];
  const clientId = process.env["DISCORD_CLIENT_ID"];

  if (!token || !clientId) {
    logger.error("DISCORD_TOKEN and DISCORD_CLIENT_ID are required");
    return;
  }

  const rest = new REST().setToken(token);
  try {
    logger.info("Registering slash commands...");
    await rest.put(Routes.applicationCommands(clientId), { body: commands });
    logger.info("Slash commands registered successfully");
  } catch (err) {
    logger.error({ err }, "Failed to register slash commands");
  }

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
    ],
  });

  client.once(Events.ClientReady, (c) => {
    logger.info({ tag: c.user.tag }, "Bot is ready");
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    try {
      if (interaction.isChatInputCommand()) {
        const cmd = interaction as ChatInputCommandInteraction;
        if (cmd.commandName === "criar") await handleCriar(cmd);
        else if (cmd.commandName === "saldo") await handleSaldo(cmd);
        else if (cmd.commandName === "addsaldo") await handleAddSaldo(cmd);
      } else if (interaction.isStringSelectMenu()) {
        const sel = interaction as StringSelectMenuInteraction;
        if (sel.customId.startsWith("select_mode:")) await handleSelectMode(sel);
      } else if (interaction.isButton()) {
        const btn = interaction as ButtonInteraction;
        const id = btn.customId;
        if (id.startsWith("confirm_room:")) await handleConfirmRoom(btn);
        else if (id.startsWith("cancel_room:")) await handleCancelRoom(btn);
        else if (id.startsWith("room_start:")) await handleRoomStart(btn);
        else if (id.startsWith("room_kick:")) await handleRoomKick(btn);
        else if (id.startsWith("room_send:")) await handleRoomSend(btn);
        else if (id.startsWith("room_credentials:")) await handleRoomCredentials(btn);
      } else if (interaction.isModalSubmit()) {
        const modal = interaction as ModalSubmitInteraction;
        if (modal.customId.startsWith("modal_credentials:")) {
          await handleCredentialsModalSubmit(modal);
        }
      }
    } catch (err) {
      logger.error({ err }, "Error handling interaction");
    }
  });

  await client.login(token);
}
