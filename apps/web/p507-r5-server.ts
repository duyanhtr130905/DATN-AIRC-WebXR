import type { Plugin, ViteDevServer } from "vite";
import type { IncomingMessage } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const files = new Set(["P507_R5_PROPOSAL.glb", "asset-manifest.json"]);
const addresses = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const hosts = new Set(["127.0.0.1", "localhost", "[::1]"]);

function isLoopbackRequest(req: IncomingMessage): boolean {
    try {
        return hosts.has(new URL("http://" + req.headers.host).hostname) &&
            addresses.has(req.socket.remoteAddress ?? "");
    } catch {
        return false;
    }
}

function mountAssets(middlewares: ViteDevServer["middlewares"]) {
    middlewares.use("/p507-r5-assets/", async (req, res) => {
        const name = req.url?.replace(/^\//, "");
        const notFound = () => { res.statusCode = 404; res.end("R5 asset is unavailable"); };
        if (req.method !== "GET" || !isLoopbackRequest(req) || !name || !files.has(name)) return notFound();
        const path = fileURLToPath(new URL("../../.local/p507-r5/served/" + name, import.meta.url));
        try {
            const size = (await stat(path)).size;
            res.setHeader("Content-Type", name.endsWith(".glb") ? "model/gltf-binary" : "application/json");
            res.setHeader("Content-Length", size);
            res.setHeader("Cache-Control", "no-store");
            const stream = createReadStream(path);
            stream.on("error", () => { if (res.headersSent) res.destroy(); else notFound(); });
            res.on("close", () => stream.destroy());
            stream.pipe(res);
        } catch {
            notFound();
        }
    });
}

export function p507R5Assets(): Plugin {
    return {
        name: "p507-r5-dev-assets",
        apply: "serve",
        configureServer(server) { mountAssets(server.middlewares); },
        configurePreviewServer(server) {
            if (server.config.mode !== "p507-local") return;
            if (server.config.preview.host !== "127.0.0.1") throw new Error("P507 preview requires 127.0.0.1");
            for (const proxy of Object.values(server.config.preview.proxy ?? {})) {
                const target = new URL(typeof proxy === "string" ? proxy : String(proxy.target));
                if (target.protocol !== "http:" || !hosts.has(target.hostname) || target.username || target.password) {
                    throw new Error("P507 preview requires an HTTP loopback API target");
                }
            }
            server.middlewares.use((req, res, next) => {
                if (isLoopbackRequest(req)) return next();
                res.statusCode = 403;
                res.end("P507 preview requires loopback");
            });
            mountAssets(server.middlewares);
        },
    };
}
