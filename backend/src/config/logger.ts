
import pino from "pino";

let usePretty = false;
if (process.env.NODE_ENV !== "production") {
  try {
    require.resolve("pino-pretty");
    usePretty = true;
  } catch {
    usePretty = false;
  }
}

export const logger = pino({
  level: process.env.NODE_ENV === "production" ? "info" : "debug",
  transport: usePretty
    ? {
        target: "pino-pretty",
        options: {
          colorize: true
        }
      }
    : undefined
});
