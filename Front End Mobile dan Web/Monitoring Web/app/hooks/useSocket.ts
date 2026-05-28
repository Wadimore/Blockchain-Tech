"use client";

/**
 * useSocket.ts
 * Lokasi file: app/hooks/useSocket.ts
 *
 * Versi realtime stabil:
 * - Socket dibuat sekali untuk seluruh aplikasi.
 * - Listener dilepas saat component unmount.
 * - Socket TIDAK di-disconnect saat pindah section, agar realtime tetap hidup.
 */

import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "";

let sharedSocket: Socket | null = null;

function getSocket(): Socket | null {
  if (!SOCKET_URL) return null;

  console.log("[socket hook version] NO_AUTO_DISCONNECT_V2");

  if (!sharedSocket) {
    console.log("[socket] creating socket to:", SOCKET_URL);

    sharedSocket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      autoConnect: true,
    });

    sharedSocket.on("connect", () => {
      console.log("[socket] connected:", sharedSocket?.id);
    });

    sharedSocket.on("disconnect", (reason) => {
      console.log("[socket] disconnected:", reason);
    });

    sharedSocket.on("connect_error", (err) => {
      console.error("[socket] connect_error:", err.message);
    });

    sharedSocket.on("socket:connected", (payload) => {
      console.log("[socket] server hello:", payload);
    });
  }

  return sharedSocket;
}

export function useSocket(
  handlers: Record<string, () => void>,
  options?: {
    onConnect?: () => void;
    onDisconnect?: () => void;
  }
): void {
  const handlersRef = useRef(handlers);
  const optionsRef = useRef(options);

  useEffect(() => {
    handlersRef.current = handlers;
    optionsRef.current = options;
  });

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const wrapped: Array<[string, () => void]> = Object.keys(
      handlersRef.current
    ).map((event) => {
      const fn = () => {
        console.log("[socket] event received:", event);
        handlersRef.current[event]?.();
      };

      return [event, fn];
    });

    wrapped.forEach(([event, fn]) => {
      socket.on(event, fn);
    });

    const onConnect = () => {
      optionsRef.current?.onConnect?.();
    };

    const onDisconnect = () => {
      optionsRef.current?.onDisconnect?.();
    };

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);

    return () => {
      wrapped.forEach(([event, fn]) => {
        socket.off(event, fn);
      });

      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);

      console.log("[socket] cleanup listeners only");

      // Jangan panggil socket.disconnect() di sini.
      // Socket harus tetap hidup selama aplikasi/browser masih terbuka.
    };
  }, []);
}
