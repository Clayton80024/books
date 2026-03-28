// Docs: https://www.instantdb.com/docs/permissions

import type { InstantRules } from "@instantdb/core";
import { SUPER_ADMIN_EMAILS } from "./lib/super-admin";

/** CEL: role admin or allowlisted email (see lib/super-admin.ts). */
const isSuperAdminByEmail = SUPER_ADMIN_EMAILS.map(
  (e) => `auth.email == '${e}'`,
).join(" || ");
const isAdmin = `auth.ref('$user.role')[0] == 'admin' || ${isSuperAdminByEmail}`;

/** Members may only edit their display name + avatar; admins may edit anything (e.g. role). */
const selfProfileFieldsOnly = `request.modifiedFields.all(field, field in ['displayName', 'avatarEmoji'])`;

const rules = {
  $users: {
    allow: {
      /** All signed-in users can see basic directory info for chat. */
      view: "auth.id != null",
      update: `auth.id != null && ((${isAdmin}) || (auth.id == data.id && ${selfProfileFieldsOnly}))`,
    },
  },
  messages: {
    allow: {
      view: `auth.id != null && (auth.id in data.ref('sender.id') || auth.id in data.ref('recipient.id'))`,
      create: `auth.id != null && auth.id in data.ref('sender.id')`,
      update: "false",
      delete: `auth.id != null && auth.id in data.ref('sender.id')`,
    },
  },
} satisfies InstantRules;

export default rules;
