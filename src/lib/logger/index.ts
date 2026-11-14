type LogLevel = "debug" | "info" | "warn" | "error";

const SENSITIVE_KEYS = [
  "password",
  "token",
  "secret",
  "apiKey",
  "api_key",
  "authorization",
  "gemini_api_key",
  "cookie",
];

function redactSensitiveData(obj: any): any {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === "string") {
    // Redact Bearer tokens and long base64/hex keys if detected
    return obj.replace(/(AIza[0-9A-Za-z-_]{35})/g, "AIza***[REDACTED]");
  }
  if (Array.isArray(obj)) {
    return obj.map(redactSensitiveData);
  }
  if (typeof obj === "object") {
    const cleaned: Record<string, any> = {};
    for (const [key, val] of Object.entries(obj)) {
      if (SENSITIVE_KEYS.some((sk) => key.toLowerCase().includes(sk.toLowerCase()))) {
        cleaned[key] = "[REDACTED]";
      } else {
        cleaned[key] = redactSensitiveData(val);
      }
    }
    return cleaned;
  }
  return obj;
}

export const logger = {
  log(level: LogLevel, message: string, context?: Record<string, any>) {
    const timestamp = new Date().toISOString();
    const redactedContext = context ? redactSensitiveData(context) : undefined;
    const logEntry = {
      timestamp,
      level,
      message,
      ...(redactedContext ? { context: redactedContext } : {}),
    };

    if (level === "error") {
      console.error(JSON.stringify(logEntry));
    } else if (level === "warn") {
      console.warn(JSON.stringify(logEntry));
    } else {
      console.log(JSON.stringify(logEntry));
    }
  },
  info(message: string, context?: Record<string, any>) {
    this.log("info", message, context);
  },
  warn(message: string, context?: Record<string, any>) {
    this.log("warn", message, context);
  },
  error(message: string, context?: Record<string, any>) {
    this.log("error", message, context);
  },
  debug(message: string, context?: Record<string, any>) {
    if (process.env.NODE_ENV === "development") {
      this.log("debug", message, context);
    }
  },
};

export default logger;

