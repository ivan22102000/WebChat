// server/index.ts

// 1️⃣ Carga de variables de entorno antes de cualquier otro import
import "dotenv/config";

import express, { type Request, Response, NextFunction } from "express";
import cors from "cors";

import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();

// 2️⃣ Middlewares de body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// 3️⃣ Configuración de CORS para tu frontend en dev y prod
app.use(
  cors({
    origin: [
      "http://localhost:5173",          // Vite en desarrollo
      process.env.FRONTEND_URL || "",    // Dominio de Vercel en producción
    ].filter(Boolean),
    credentials: true,
  })
);

// 4️⃣ Middleware de logging para rutas /api
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined;

  const originalResJson = res.json.bind(res);
  (res as Response).json = function (bodyJson: any, ...args: any[]) {
    capturedJsonResponse = bodyJson;
    return originalResJson(bodyJson, ...args);
  };

  res.on("finish", () => {
    if (path.startsWith("/api")) {
      const duration = Date.now() - start;
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        try {
          logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
        } catch {
          // Ignorar si no se puede serializar
        }
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }
      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    // 5️⃣ Registrar todas las rutas y obtener el HTTP server
    const server = await registerRoutes(app);

    // 6️⃣ Manejador de errores global
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      res.status(status).json({ message });
      log(`Error ${status}: ${message}`);
    });

    // 7️⃣ Montar Vite en desarrollo o servir estáticos en producción
    const isDev = app.get("env") === "development";
    if (isDev) {
      await setupVite(app, server);
    } else {
      serveStatic(app);
    }

    // 8️⃣ Escuchar en el puerto indicado (IPv4)
    const port = Number(process.env.PORT) || 5000;
    const host = process.env.HOST || "127.0.0.1";

    server.listen(port, host, () => {
      log(`serving on http://${host}:${port}`);
    });
  } catch (err: any) {
    console.error("Fatal server error:", err?.stack || err);
    process.exit(1);
  }
})();
