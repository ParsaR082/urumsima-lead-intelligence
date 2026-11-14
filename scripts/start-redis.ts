import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const workspaceRoot = path.resolve(__dirname, "..");
const redisDataDir = path.join(workspaceRoot, ".redis_data");
if (!fs.existsSync(redisDataDir)) {
  fs.mkdirSync(redisDataDir, { recursive: true });
}

function isPortOpen(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(800);
    socket.on("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.on("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.on("error", () => {
      resolve(false);
    });
    socket.connect(port, "127.0.0.1");
  });
}

function locateRedis(): string {
  try {
    const whereOutput = execSync("where.exe redis-server", { encoding: "utf-8" }).trim();
    if (whereOutput) {
      return whereOutput.split(/\r?\n/)[0];
    }
  } catch {}

  const localAppData = process.env.LOCALAPPDATA || "";
  const wingetPkg = path.join(
    localAppData,
    "Microsoft",
    "WinGet",
    "Packages",
    "taizod1024.redis-windows-fork_Microsoft.Winget.Source_8wekyb3d8bbwe",
    "redis-server.exe"
  );
  if (fs.existsSync(wingetPkg)) {
    return wingetPkg;
  }

  return "redis-server";
}

async function main() {
  const isOpen = await isPortOpen(6379);
  if (isOpen) {
    console.log("\x1b[35m✔ [Redis] Already running and ready on port 6379.\x1b[0m");
    // Keep process alive so concurrently doesn't exit, periodically checking health
    const interval = setInterval(async () => {
      const healthy = await isPortOpen(6379);
      if (!healthy) {
        console.warn("\x1b[33m⚠ [Redis] Lost connection to Redis on port 6379.\x1b[0m");
      }
    }, 15000);

    process.on("SIGINT", () => {
      clearInterval(interval);
      process.exit(0);
    });
    process.on("SIGTERM", () => {
      clearInterval(interval);
      process.exit(0);
    });
    return;
  }

  const redisBin = locateRedis();
  console.log(`\x1b[35m⚡ [Redis] Starting Redis on port 6379 from: ${redisBin}\x1b[0m`);

  const redisProc = spawn(redisBin, ["--dir", redisDataDir, "--port", "6379"], {
    stdio: "inherit",
  });

  redisProc.on("error", (err) => {
    console.error("\x1b[31m✖ [Redis Error]\x1b[0m", err);
  });

  redisProc.on("exit", (code) => {
    if (code !== 0 && code !== null) {
      console.log(`[Redis] Process exited with code ${code}`);
    }
  });

  process.on("SIGINT", () => redisProc.kill());
  process.on("SIGTERM", () => redisProc.kill());
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
