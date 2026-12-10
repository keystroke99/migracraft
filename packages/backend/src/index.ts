import pino from "pino";
import { buildApp } from "./app";
import { httpPort } from "./config";

async function main(): Promise<void> {
  const app = await buildApp({
    logger: pino({ level: process.env.LOG_LEVEL ?? "info" }),
  });
  try {
    await app.listen({ port: httpPort(), host: "0.0.0.0" });
  } catch (error) {
    app.log.error(error);
    process.exitCode = 1;
  }
}

void main();
