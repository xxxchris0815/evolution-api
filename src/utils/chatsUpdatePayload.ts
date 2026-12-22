export type ChatUpdateLike = {
  id?: string;
  archived?: boolean | null;
  pinned?: number | boolean | null;
  unreadCount?: number | null;
};

/** Forward archive, pin and unread state so webhook consumers see phone-side chat changes. */
export function buildChatsUpdatePayload(chat: ChatUpdateLike, instanceId: string) {
  return {
    remoteJid: chat.id,
    instanceId,
    ...(typeof chat.archived === 'boolean' ? { archived: chat.archived } : {}),
    // Baileys sends the pin timestamp, or null when the chat is unpinned.
    ...('pinned' in chat ? { pinned: Number(chat.pinned ?? 0) } : {}),
    ...(typeof chat.unreadCount === 'number' ? { unreadCount: chat.unreadCount } : {}),
  };
}
