import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import net from "node:net";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const workspaceRoot = path.resolve(__dirname, "..");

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

async function waitForPort(port: number, timeoutMs = 35000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isPortOpen(port)) {
      return true;
    }
    await new Promise((r) => setTimeout(r, 600));
  }
  return false;
}

function openBrowser(url: string) {
  try {
    const startCmd = process.platform === "win32" ? "start" : process.platform === "darwin" ? "open" : "xdg-open";
    execSync(`${startCmd} ${url}`, { stdio: "ignore" });
  } catch {}
}

async function main() {
  const isProd = process.argv.includes("--prod");

  console.log("\x1b[36m==================================================================\x1b[0m");
  console.log("\x1b[1m\x1b[36m      URUMSIMA LEAD INTELLIGENCE - ALL-IN-ONE RUNNER            \x1b[0m");
  console.log("\x1b[33m      سامانه جامع هوشمند کشف، آنالیز و آماده‌سازی لیدها          \x1b[0m");
  console.log("\x1b[36m==================================================================\x1b[0m");
  console.log(`\x1b[90mحالت اجرا: ${isProd ? "پروداکشن (PRODUCTION)" : "توسعه (DEVELOPMENT)"}\x1b[0m\n`);

  console.log("\x1b[90mراهنمای رنگ‌بندی لاگ‌ها:\x1b[0m");
  console.log("  \x1b[33m[DB]\x1b[0m     پایگاه‌داده PostgreSQL 18");
  console.log("  \x1b[35m[REDIS]\x1b[0m  حافظه موقت و صف‌های Redis 8");
  console.log("  \x1b[36m[WORKER]\x1b[0m پردازشگر پس‌زمینه BullMQ (کشف، بازرسی وبسایت، هوش مصنوعی Gemini)");
  console.log("  \x1b[34m[WEB]\x1b[0m    وب‌سرویس و داشبورد Next.js 15\n");

  const webCmd = isProd ? "npm run start" : "npm run dev";
  const concurrentlyBin = path.join(workspaceRoot, "node_modules", ".bin", "concurrently.cmd");

  const child = spawn(
    concurrentlyBin,
    [
      "-k",
      "--prefix-colors",
      "yellow,magenta,cyan,blue",
      "--names",
      "DB,REDIS,WORKER,WEB",
      "npm run pg:start",
      "npm run redis:start",
      "npm run worker",
      webCmd,
    ],
    {
      cwd: workspaceRoot,
      stdio: "inherit",
      shell: true,
    }
  );

  // Monitor Web server readiness and open browser
  (async () => {
    const ready = await waitForPort(3000, 45000);
    if (ready) {
      console.log("\n\x1b[32m==================================================================\x1b[0m");
      console.log("\x1b[32m✔ تمام سرویس‌ها با موفقیت بالا آمدند و سامانه آماده استفاده است!\x1b[0m");
      console.log("\x1b[1m  ➜ آدرس داشبورد:     http://localhost:3000\x1b[0m");
      console.log("  ➜ ایمیل ورود ادمین: admin@urumsima.local");
      console.log("  ➜ کلمه عبور:        AdminUrumSima2026!");
      console.log("\x1b[32m==================================================================\x1b[0m\n");
      openBrowser("http://localhost:3000");
    }
  })();

  const cleanExit = () => {
    try {
      child.kill();
    } catch {}
    process.exit(0);
  };

  process.on("SIGINT", cleanExit);
  process.on("SIGTERM", cleanExit);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
