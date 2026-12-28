import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  if (!env.BACKEND_URL || !env.FRONTEND_PORT) {
    throw new Error("Missing environment configuration");
  }

  const port = Number(env.FRONTEND_PORT);

  return {
    root: "dist",

    server: {
      host: "127.0.0.1",
      port,
      strictPort: true,

      proxy: {
        "/api": {
          target: env.BACKEND_URL,
          changeOrigin: true,

          configure(proxy) {
            proxy.on("proxyReq", (proxyReq, req) => {
              const origin = req.headers.origin;

              if (origin === `http://127.0.0.1:${port}`) {
                proxyReq.setHeader(
                  "Origin",
                  new URL(env.BACKEND_URL).origin
                );
              }
            });
          }
        }
      }
    }
  };
});
