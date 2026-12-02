export const CONFIGS = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || "/api",

  ENDPOINTS: {
    AUTH: {
      LOGIN: '/auth/login',
      START_REGISTRATION: '/auth/start-registration',
      VERIFY_CODE: '/auth/verify-code',
      COMPLETE_REGISTRATION: '/auth/complete-registration',
    },
    SERVERS: {
      USER_SERVERS: '/servers/user-servers',
      CREATE: '/servers',
      CREATE_CHAT: (serverId: number) =>
        `/servers/${serverId}/create-chat`,
      GET_CHATS: (serverId: number) =>
        `/servers/${serverId}/get-chats`,
      GET_CHAT_MESSAGES: (serverId: number, chatId: number) =>
        `/servers/${serverId}/chats/${chatId}/messages`,
      GET_MEMBERS_IDS:(serverId: number) =>
        `/servers/${serverId}/member-ids`,
      INVITE: (serverId: number, friendId: string) =>
        `/server-invite/${serverId}/send/${encodeURIComponent(friendId)}`,

      JOIN: (code: string) =>
        `/server-invite/join/${encodeURIComponent(code)}`,
      CREATE_VOICE_CHANNEL: (serverId: number) =>
        `/api/servers/${serverId}/voice-channels`,

      GET_VOICE_CHANNELS: (serverId: number) =>
        `/api/servers/${serverId}/voice-channels`,
    },
    FRIENDS: {
      BASE: '/friends'
    },
    FRIEND_REQUESTS: {
      SEND: '/friend-requests/send',
      INCOMING: '/friend-requests/incoming',
      OUTGOING: '/friend-requests/outgoing',
      ACCEPT: (requestId: number) =>
        `/friend-requests/${requestId}/accept`,
      DECLINE: (requestId: number) =>
        `/friend-requests/${requestId}/decline`,
    },
    DIRECT_MESSAGES: {
      GET_CONVERSATION: (friendId: string) =>
        `/direct-messages/get-conversation/${friendId}`,
    },
    SEARCH: '/users/search',
  },

  STORAGE_KEYS: {
    TOKEN: 'discord_app_token',
  },
} as const;
