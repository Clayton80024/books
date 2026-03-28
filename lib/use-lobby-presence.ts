"use client";

import { useMemo } from "react";
import { db } from "@/lib/instant";

/**
 * Lobby room presence: who’s “online” for chat + total count (you + peers).
 */
export function useLobbyPresence() {
  const user = db.useUser();
  const lobbyRoom = useMemo(() => db.room("lobby", "main"), []);

  const { data: meData } = db.useQuery({
    $users: {
      $: { where: { id: user.id } },
    },
  });
  const me = meData?.$users?.[0];

  db.rooms.useSyncPresence(
    lobbyRoom,
    {
      email: user.email ?? "",
      userId: user.id,
      displayName: me?.displayName?.trim() ?? "",
      avatarEmoji: me?.avatarEmoji?.trim() ?? "",
    },
    [user.email, user.id, me?.displayName, me?.avatarEmoji],
  );

  const { peers: presencePeers, isLoading: presenceLoading } =
    db.rooms.usePresence(lobbyRoom, {
      keys: ["email", "userId", "displayName", "avatarEmoji"],
    });

  /**
   * Unique **people** in the lobby (not browser tabs). Only `userId` from
   * presence counts — never `peerId`. Session ids were mixing with user ids and
   * could double-count one person (e.g. one tab with `userId` + another tab
   * still on `peerId` only → two Set entries). We also ignore peers whose
   * `userId` is the current user (extra tabs / duplicate self entries).
   */
  const onlineUserIds = useMemo(() => {
    const ids = new Set<string>();
    const peers = presencePeers ?? {};
    const selfId = user.id?.trim() ?? "";

    for (const p of Object.values(peers)) {
      const uid = p.userId && String(p.userId).trim();
      if (!uid || uid === selfId) continue;
      ids.add(uid);
    }
    return ids;
  }, [presencePeers, user.id]);

  const onlineTotalCount = useMemo(() => {
    if (presenceLoading) return null;
    return onlineUserIds.size + 1;
  }, [presenceLoading, onlineUserIds]);

  return {
    onlineUserIds,
    presenceLoading,
    onlineTotalCount,
  };
}
