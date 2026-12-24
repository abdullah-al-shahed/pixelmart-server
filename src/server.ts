import app from "./app";
import { bootstrap } from "./config/bootstrap";
import { env } from "./config/env";

bootstrap()
  .then(() => {
    app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port}`);
    });
  })
  .catch((err) => {
    console.error("Failed to start server", err);
    process.exit(1);
  });