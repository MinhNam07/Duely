import { defineConfig, loadEnv, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// Chạy /api/health và /api/sync trực tiếp trên Vite dev server khi phát triển cục bộ
function localApiDevPlugin(): Plugin {
  return {
    name: "duely-local-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const urlPath = (req.url || "").split("?")[0];
        if (urlPath !== "/api/health" && urlPath !== "/api/sync") {
          next();
          return;
        }
        try {
          const modPath = urlPath === "/api/health" ? "/api/health.ts" : "/api/sync.ts";
          const mod = (await server.ssrLoadModule(modPath)) as {
            default: (req: unknown, res: unknown) => Promise<void>;
          };
          await mod.default(req, res);
        } catch (err) {
          next(err);
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  if (!process.env.TURSO_DATABASE_URL && env.TURSO_DATABASE_URL) {
    process.env.TURSO_DATABASE_URL = env.TURSO_DATABASE_URL;
  }
  if (!process.env.TURSO_AUTH_TOKEN && env.TURSO_AUTH_TOKEN) {
    process.env.TURSO_AUTH_TOKEN = env.TURSO_AUTH_TOKEN;
  }
  return {
    plugins: [
      localApiDevPlugin(),
      VitePWA({
      filename: "sw.js",
      registerType: "autoUpdate",
      injectRegister: "auto",
      includeAssets: ["icon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png"],
      manifest: {
        id: "./",
        name: "Lịch Deadline",
        short_name: "Deadline",
        description: "Lịch theo dõi deadline cá nhân ngoại tuyến",
        lang: "vi",
        start_url: "./",
        scope: "./",
        display: "standalone",
        background_color: "#F7F7F5",
        theme_color: "#F7F7F5",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
        ],
        shortcuts: [
          {
            name: "Thêm deadline",
            short_name: "Thêm",
            url: "./?action=new",
            icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }],
          },
          {
            name: "Hôm nay",
            short_name: "Hôm nay",
            url: "./?action=today",
            icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }],
          },
        ],
        share_target: {
          action: "./",
          method: "GET",
          params: {
            title: "title",
            text: "text",
            url: "url",
          },
        },
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,webmanifest}"],
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: "index.html",
        navigateFallbackDenylist: [/^\/api\//],
        ignoreURLParametersMatching: [/^action$/, /^title$/, /^text$/, /^url$/],
        runtimeCaching: [
          {
            urlPattern: /^\/api\//,
            handler: "NetworkOnly",
          },
        ],
      },
      }),
    ],
  };
});
