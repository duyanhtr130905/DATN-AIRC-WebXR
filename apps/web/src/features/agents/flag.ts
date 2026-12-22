export const agentsEnabled = import.meta.env.VITE_AIRC_AGENTS === "1" &&
  import.meta.env.MODE !== "guest-preview" && typeof window !== "undefined" &&
  ["127.0.0.1", "localhost", "[::1]"].includes(window.location.hostname);
