export type RoomShellMode = "dashboard" | "standalone";
export type RoomCriticality = "p0" | "p1" | "p2" | "isolated";

export type RoomManifestEntry = {
  roomId: string;
  skinId: string;
  dataLane: string;
  shellMode: RoomShellMode;
  criticality: RoomCriticality;
  paths: string[];
};

export const ROOM_MANIFEST: RoomManifestEntry[] = [
  { roomId: "order-control", skinId: "order-control", dataLane: "canonical-orders", shellMode: "dashboard", criticality: "p0", paths: ["/orders", "/order-editor", "/order-buckets", "/daily-order-summary", "/order-performance"] },
  { roomId: "chat-hub", skinId: "chat-hub", dataLane: "meta-chat", shellMode: "dashboard", criticality: "p0", paths: ["/chats"] },
  { roomId: "mobile-inbox", skinId: "mobile-inbox", dataLane: "meta-chat", shellMode: "standalone", criticality: "isolated", paths: ["/mobile-inbox"] },
  { roomId: "telegram", skinId: "telegram", dataLane: "telegram", shellMode: "dashboard", criticality: "p0", paths: ["/telegram-delivery", "/andromeda", "/telegram-sent-history"] },
  { roomId: "parcel-mapping", skinId: "parcel-mapping", dataLane: "tracking-parcel", shellMode: "dashboard", criticality: "p0", paths: ["/parcel-mapping", "/mapping-dashboard"] },
  { roomId: "operations", skinId: "operations", dataLane: "operations", shellMode: "dashboard", criticality: "p1", paths: ["/line-chat", "/alert-room", "/blackbox", "/vagabond", "/close-job-history", "/stock-room", "/order-history"] },
  { roomId: "admin", skinId: "admin", dataLane: "vault-admin", shellMode: "dashboard", criticality: "p2", paths: ["/", "/appearance-control", "/control-room", "/secret-gallery", "/secret-gallery/images", "/secret-gallery/connect", "/connect", "/script-atelier", "/system-manual", "/daily-chat-summary"] },
];

export const DEFAULT_ROOM: RoomManifestEntry = {
  roomId: "unknown",
  skinId: "unknown",
  dataLane: "unknown",
  shellMode: "dashboard",
  criticality: "p2",
  paths: [],
};

export function roomForPath(pathname: string): RoomManifestEntry {
  const cleanPath = pathname.split("?", 1)[0] || "/";
  return ROOM_MANIFEST.find(entry => entry.paths.includes(cleanPath)) ?? DEFAULT_ROOM;
}
