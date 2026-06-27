export {};

declare global {
  interface Window {
    electronAPI?: {
      getServerPort: () => Promise<number>;
      openExternal: (url: string) => Promise<void>;
    };
  }
}
