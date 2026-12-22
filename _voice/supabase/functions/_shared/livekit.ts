import type { LiveKit } from "./voice.ts";

export interface LiveKitEnv {
  url: string;
  key: string;
  secret: string;
}

/** Bỏ qua lỗi "không tìm thấy": người đó hoặc phòng đó không có cuộc thoại đang diễn ra. */
async function ignoreMissing(action: Promise<unknown>) {
  try {
    await action;
  } catch (error) {
    const { code, status } = error as { code?: string; status?: number };
    if (code !== "not_found" && status !== 404) throw error;
  }
}

/** `sdk` là livekit-server-sdk, truyền vào để dùng được cả trên Deno và khi kiểm thử. */
// deno-lint-ignore no-explicit-any
export function createLiveKit(sdk: any, env: LiveKitEnv): LiveKit {
  const rooms = new sdk.RoomServiceClient(env.url.replace(/^ws/, "http"), env.key, env.secret);
  return {
    url: env.url,
    sign(grant) {
      // Token chỉ cần sống đủ lâu để kết nối.
      const token = new sdk.AccessToken(env.key, env.secret, { identity: grant.identity, name: grant.display_name, ttl: "2m" });
      token.addGrant({
        room: grant.livekit_room,
        roomJoin: true,
        canSubscribe: true,
        canPublish: grant.can_speak,
        canPublishSources: [sdk.TrackSource.MICROPHONE],
        canPublishData: false,
      });
      return token.toJwt();
    },
    removeParticipant: (room, identity) => ignoreMissing(rooms.removeParticipant(room, identity)),
    setCanSpeak: (room, identity, canSpeak) =>
      ignoreMissing(
        rooms.updateParticipant(room, identity, {
          permission: { canSubscribe: true, canPublish: canSpeak, canPublishSources: [sdk.TrackSource.MICROPHONE], canPublishData: false },
        }),
      ),
    deleteRoom: (room) => ignoreMissing(rooms.deleteRoom(room)),
  };
}
