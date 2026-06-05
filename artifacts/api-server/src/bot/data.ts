export interface GameMode {
  id: string;
  name: string;
  description: string;
  emoji: string;
  cost: number;
}

export const GAME_MODES: GameMode[] = [
  {
    id: "4v4_padrao",
    name: "4v4 Padrão Apostado",
    description: "O clássico 4v4 com regras de aposta.",
    emoji: "💥",
    cost: 1,
  },
  {
    id: "1v1_gel_infinito",
    name: "1v1 Gel Infinito",
    description: "Duelo 1v1 com gelo ilimitado.",
    emoji: "❄️",
    cost: 1,
  },
  {
    id: "tatico",
    name: "Tático",
    description: "Modo focado em estratégia e times.",
    emoji: "🛡️",
    cost: 1,
  },
  {
    id: "full_capa",
    name: "Full Capa",
    description: "Modo Full Capa especial.",
    emoji: "🌿",
    cost: 1,
  },
];

export interface Room {
  id: string;
  roomId: string;
  password: string;
  mode: GameMode;
  createdBy: string;
  guildId: string;
  channelId: string;
  messageId?: string;
  panelMessageId?: string;
  active: boolean;
  createdAt: Date;
}

export interface UserBalance {
  userId: string;
  guildId: string;
  balance: number;
}

const balances = new Map<string, UserBalance>();
const rooms = new Map<string, Room>();

export function getBalance(userId: string, guildId: string): UserBalance {
  const key = `${guildId}:${userId}`;
  if (!balances.has(key)) {
    balances.set(key, { userId, guildId, balance: 10 });
  }
  return balances.get(key)!;
}

export function setBalance(userId: string, guildId: string, amount: number): void {
  const key = `${guildId}:${userId}`;
  const bal = getBalance(userId, guildId);
  bal.balance = amount;
  balances.set(key, bal);
}

export function deductBalance(userId: string, guildId: string, cost: number): boolean {
  const bal = getBalance(userId, guildId);
  if (bal.balance < cost) return false;
  bal.balance -= cost;
  return true;
}

export function addBalance(userId: string, guildId: string, amount: number): void {
  const bal = getBalance(userId, guildId);
  bal.balance += amount;
}

export function createRoom(data: Omit<Room, "id" | "createdAt">): Room {
  const id = Math.random().toString(36).substring(2, 10).toUpperCase();
  const room: Room = { ...data, id, createdAt: new Date() };
  rooms.set(id, room);
  return room;
}

export function getRoom(id: string): Room | undefined {
  return rooms.get(id);
}

export function deleteRoom(id: string): void {
  rooms.delete(id);
}

export function getRoomByMessageId(messageId: string): Room | undefined {
  for (const room of rooms.values()) {
    if (room.panelMessageId === messageId) return room;
  }
  return undefined;
}

export function generateRoomCredentials(): { roomId: string; password: string } {
  const roomId = Math.floor(100000 + Math.random() * 900000).toString();
  const password = Math.floor(10 + Math.random() * 90).toString();
  return { roomId, password };
}
