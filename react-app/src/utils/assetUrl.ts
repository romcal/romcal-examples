// Vite preserves a missing trailing slash in BASE_URL (e.g. --base=/demo).
const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');

export const assetUrl = (file: string) => new URL(base + file, document.baseURI).href;
