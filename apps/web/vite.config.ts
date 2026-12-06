import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { p507ExperimentAssets } from "./p507-e1-server";
import { p507R5Assets } from "./p507-r5-server";
// Local development only; API_PROXY_TARGET is a Node-side setting, never embedded in VITE_*.
const target = process.env.API_PROXY_TARGET || "http://127.0.0.1:8000";
export default defineConfig(({ mode }) => ({
    plugins: [
        react(),
        ...(mode === "guest-preview" ? [{
            name: "airc-guest-preview",
            enforce: "pre",
            resolveId(source, importer) {
                // XR store has an optional emulator import even with emulate: false.
                if (source === "./emulate.js" && importer?.replaceAll("\\", "/").endsWith("/@pmndrs/xr/dist/store.js")) {
                    return "\0airc-guest-no-emulator";
                }
            },
            load(id) {
                if (id === "\0airc-guest-no-emulator") {
                    return 'export function emulate() { throw new Error("XR emulation is disabled in Guest Preview"); }';
                }
            },
            transformIndexHtml() {
                return [{ tag: "meta", attrs: { name: "airc-profile", content: "guest-preview" } }];
            },
        } satisfies Plugin] : [p507ExperimentAssets(), p507R5Assets()]),
    ],
    // Owner-local previews in public/ are only for DEV, including the standalone E1 comparison.
    build: { copyPublicDir: false, manifest: mode === "guest-preview" },
    server: {
        host: "127.0.0.1",
        fs: { deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.local/**"] },
        proxy: { "/api": { target }, "/ws": { target, ws: true, changeOrigin: false } },
    },
    preview: { host: "127.0.0.1", proxy: { "/api": { target }, "/ws": { target, ws: true, changeOrigin: false } } },
}));
