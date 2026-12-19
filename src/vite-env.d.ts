/// <reference types="vite/client" />

export interface CapDesktopBridge {
  isDesktop: boolean;
  platform: string;
  savePdf: (name: string, data: Uint8Array) => Promise<{ ok: boolean; canceled?: boolean; path?: string; error?: string }>;
  saveMany: (files: { name: string; data: Uint8Array }[]) => Promise<{ ok: boolean; canceled?: boolean; dir?: string; saved?: string[]; error?: string }>;
}

declare global {
  interface Window {
    capDesktop?: CapDesktopBridge;
  }
}
