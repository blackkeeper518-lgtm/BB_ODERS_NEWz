import { useEffect } from "react";
import { useLocation } from "wouter";
import { roomForPath } from "./room-manifest";

export function RoomRuntime({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const room = roomForPath(location);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".global-theme-runtime");
    if (!root) return;
    root.dataset.room = room.roomId;
    root.dataset.skin = room.skinId;
    root.dataset.dataLane = room.dataLane;
    root.dataset.shellMode = room.shellMode;
    root.dataset.roomCriticality = room.criticality;
    return () => {
      delete root.dataset.room;
      delete root.dataset.skin;
      delete root.dataset.dataLane;
      delete root.dataset.shellMode;
      delete root.dataset.roomCriticality;
    };
  }, [room]);

  return children;
}
