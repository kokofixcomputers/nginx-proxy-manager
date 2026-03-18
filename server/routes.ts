import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import https from "https";
import http from "http";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Proxy all /api requests to Flask backend on port 5001
  // We forward the raw body (already buffered by express.json rawBody)
  app.use("/api", (req: any, res: Response) => {
    const targetPath = "/api" + req.url;
    const body = req.rawBody;
    
    const options = {
      hostname: "127.0.0.1",
      port: 5001,
      path: targetPath,
      method: req.method,
      headers: {
        ...req.headers,
        host: "127.0.0.1:5001",
        "content-length": body ? Buffer.byteLength(body) : 0,
      },
    };

    const proxyReq = http.request(options, (proxyRes) => {
      res.writeHead(proxyRes.statusCode || 200, proxyRes.headers);
      proxyRes.pipe(res);
    });

    proxyReq.on("error", (err) => {
      console.error("Flask proxy error:", err.message);
      if (!res.headersSent) {
        res.status(502).json({ error: "Flask backend unavailable" });
      }
    });

    if (body) {
      proxyReq.write(body);
    }
    proxyReq.end();
  });

  return httpServer;
}
