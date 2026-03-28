// Docs: https://www.instantdb.com/docs/modeling-data

import { i } from "@instantdb/core";

const _schema = i.schema({
  entities: {
    $files: i.entity({
      path: i.string().unique().indexed(),
      url: i.string(),
    }),
    $streams: i.entity({
      abortReason: i.string().optional(),
      clientId: i.string().unique().indexed(),
      done: i.boolean().optional(),
      size: i.number().optional(),
    }),
    $users: i.entity({
      email: i.string().unique().indexed().optional(),
      imageURL: i.string().optional(),
      type: i.string().optional(),
      /** "admin" can manage user roles in Instant; book catalog lives in Airtable. */
      role: i.string().indexed().optional(),
      /** Shown in chat and directory (WhatsApp-style). */
      displayName: i.string().optional(),
      /** Single emoji from the in-app picker. */
      avatarEmoji: i.string().optional(),
    }),
    /** Direct messages between two users; dmKey = sorted user ids joined by _. */
    messages: i.entity({
      text: i.string(),
      createdAt: i.number().indexed(),
      dmKey: i.string().indexed(),
    }),
  },
  links: {
    messageSender: {
      forward: {
        on: "messages",
        has: "one",
        label: "sender",
        onDelete: "cascade",
      },
      reverse: {
        on: "$users",
        has: "many",
        label: "sentMessages",
      },
    },
    messageRecipient: {
      forward: {
        on: "messages",
        has: "one",
        label: "recipient",
        onDelete: "cascade",
      },
      reverse: {
        on: "$users",
        has: "many",
        label: "receivedMessages",
      },
    },
    $streams$files: {
      forward: {
        on: "$streams",
        has: "many",
        label: "$files",
      },
      reverse: {
        on: "$files",
        has: "one",
        label: "$stream",
        onDelete: "cascade",
      },
    },
    $usersLinkedPrimaryUser: {
      forward: {
        on: "$users",
        has: "one",
        label: "linkedPrimaryUser",
        onDelete: "cascade",
      },
      reverse: {
        on: "$users",
        has: "many",
        label: "linkedGuestUsers",
      },
    },
  },
  rooms: {
    /** Global presence for “who’s online” in the app. */
    lobby: {
      presence: i.entity({
        email: i.string().optional(),
        userId: i.string().optional(),
        displayName: i.string().optional(),
        avatarEmoji: i.string().optional(),
      }),
    },
    /** Per-DM room (id = dmKey) for typing indicators between the two participants. */
    dm: {
      presence: i.entity({
        isTyping: i.boolean().optional(),
      }),
    },
  },
});

// This helps TypeScript display nicer intellisense
type _AppSchema = typeof _schema;
interface AppSchema extends _AppSchema {}
const schema: AppSchema = _schema;

export type { AppSchema };
export default schema;
