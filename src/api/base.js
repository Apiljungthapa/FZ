// The backend's address. In dev, vite.config.js proxies /api to the local backend, so the same
// origin is right. In a build it is not: the frontend (forthzen.com, on cPanel) and the backend
// (Render) are different origins, and calling the frontend's own origin makes the static host
// answer /api/... with index.html. Anything but localhost therefore defaults to the live backend.
// VITE_API_BASE overrides both, for a staging backend or a local production build.
const LIVE_BACKEND = 'https://zenbackend-hf7r.onrender.com'
const local = ['localhost', '127.0.0.1'].includes(location.hostname)

export const API_BASE = import.meta.env.VITE_API_BASE || (local ? '' : LIVE_BACKEND)
