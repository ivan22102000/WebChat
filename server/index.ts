import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Middleware de logging para /api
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
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        try {
          logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
        } catch {
          // Ignorar si la respuesta no es serializable
        }
      }
      if (logLine.length > 80) logLine = logLine.slice(0, 79) + "…";
      log(logLine);
    }
  });

  next();
});

(async () => {
  try {
    // Registra tus rutas y obtiene el servidor HTTP (por ejemplo, http.createServer)
    const server = await registerRoutes(app);

    // Manejador de errores al final de la cadena de middlewares
    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";
      res.status(status).json({ message });
      // Opcional: registra el error, evita relanzarlo en producción si no quieres tumbar el proceso
      log(`Error ${status}: ${message}`);
    });

    // Solo montar Vite en desarrollo, luego de las rutas, para no interferir
    const isDev = app.get("env") === "development";
    if (isDev) {
      await setupVite(app, server);
    } else {
      serveStatic(app);
    }

    // Configuración de escucha compatible con Windows (IPv4) y sin reusePort
    const port = Number(process.env.PORT) || 5000;
    const host = process.env.HOST || "127.0.0.1"; // fuerza IPv4 en Windows

    server.listen(port, host, () => {
      log(`serving on http://${host}:${port}`);
    });
  } catch (err: any) {
    console.error("Fatal server error:", err?.stack || err);
    process.exit(1);
  }
})();
