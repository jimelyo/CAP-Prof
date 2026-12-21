/// <reference types="vite/client" />

declare module '*.png?inline' {
  const src: string;
  export default src;
}

export interface UpdateCheckResult {
  status: 'not-available' | 'available' | 'unsupported' | 'error';
  version?: string;
  message?: string;
}

export interface CapDesktopBridge {
  isDesktop: boolean;
  platform: string;
  checkUpdate: () => Promise<UpdateCheckResult>;
  savePdf: (name: string, data: Uint8Array) => Promise<{ ok: boolean; canceled?: boolean; path?: string; error?: string }>;
  saveMany: (files: { name: string; data: Uint8Array }[]) => Promise<{ ok: boolean; canceled?: boolean; dir?: string; saved?: string[]; error?: string }>;
}

declare global {
  interface Window {
    capDesktop?: CapDesktopBridge;
  }
}
