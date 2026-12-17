// Static file URL. The offline single-file build injects every file as a data URL in window.__ASSETS.
const map = (globalThis as unknown as { __ASSETS?: Record<string, string> }).__ASSETS;
export const asset = (path: string) => map?.[path] ?? path;
