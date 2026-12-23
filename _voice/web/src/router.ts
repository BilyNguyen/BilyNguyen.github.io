import { useSyncExternalStore } from "react";
import type { Game } from "./api/client";

export type Route =
  | { page: "home" }
  | { page: "game"; game: Game; code?: string }
  | { page: "room"; game: Game; roomId: string };

export function parseRoute(hash: string): Route {
  const [game, kind, value] = hash.replace(/^#\/?/, "").split("/");
  if (game !== "pvtk1" && game !== "pvtk2") return { page: "home" };
  if (kind === "room" && value) return { page: "room", game, roomId: value };
  if (kind === "join" && value) return { page: "game", game, code: value };
  return { page: "game", game };
}

export function inviteLink(href: string, game: Game, code: string) {
  const url = new URL(href);
  url.search = "";
  url.hash = `/${game}/join/${code}`;
  return url.href;
}

export const go = (path: string) => void (location.hash = path);

const subscribe = (onChange: () => void) => {
  addEventListener("hashchange", onChange);
  return () => removeEventListener("hashchange", onChange);
};

export const useRoute = () => parseRoute(useSyncExternalStore(subscribe, () => location.hash));
