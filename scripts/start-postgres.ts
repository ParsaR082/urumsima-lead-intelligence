import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const workspaceRoot = path.resolve(__dirname, "..");
const pgDataDir = path.join(workspaceRoot, ".pg_data");
const postgresExe = "C:\\Program Files\\PostgreSQL\\18\\bin\\postgres.exe";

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

async function main() {
  const isOpen = await isPortOpen(5432);
  if (isOpen) {
    console.log("\x1b[32m✔ [PostgreSQL] Already running on port 5432.\x1b[0m");
    const interval = setInterval(async () => {
      const healthy = await isPortOpen(5432);
      if (!healthy) {
        console.warn("\x1b[33m⚠ [PostgreSQL] Lost connection on port 5432.\x1b[0m");
      }
    }, 15000);

    const cleanExit = () => {
      clearInterval(interval);
      process.exit(0);
    };
    process.on("SIGINT", cleanExit);
    process.on("SIGTERM", cleanExit);
    return;
  }

  // Remove stale pid file if server is not listening
  const pidFile = path.join(pgDataDir, "postmaster.pid");
  if (fs.existsSync(pidFile)) {
    try {
      fs.unlinkSync(pidFile);
    } catch {}
  }

  if (!fs.existsSync(postgresExe)) {
    console.error(`\x1b[31m✖ [PostgreSQL] Executable not found at: ${postgresExe}\x1b[0m`);
    process.exit(1);
  }

  console.log(`\x1b[33m⚡ [PostgreSQL] Starting engine on port 5432...\x1b[0m`);

  const pgProc = spawn(postgresExe, ["-D", pgDataDir], {
    stdio: "inherit",
  });

  pgProc.on("error", (err) => {
    console.error("\x1b[31m✖ [PostgreSQL Error]\x1b[0m", err);
  });

  pgProc.on("exit", (code) => {
    if (code !== 0 && code !== null) {
      console.log(`[PostgreSQL] Process exited with code ${code}`);
    }
  });

  const stopPg = () => {
    try {
      pgProc.kill("SIGINT");
    } catch {}
  };

  process.on("SIGINT", stopPg);
  process.on("SIGTERM", stopPg);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
