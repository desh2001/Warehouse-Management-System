import { app } from "./app";
import { env } from "./config/env";
import { logger } from "./config/logger";

app.listen(env.PORT, () => {
  logger.info(`WMS backend server running on port ${env.PORT} (${env.NODE_ENV})`);
});
