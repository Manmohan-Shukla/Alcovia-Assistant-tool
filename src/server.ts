
import { createApp } from "./app.js";

const PORT = Number(process.env.PORT ?? 3000);

const app = createApp();

const server = app.listen(PORT, () => {
  console.log(`Alcovia Assistant Tools running on port ${PORT}`);
  console.log(`Health: http://localhost:${PORT}/health`);
});

function shutdown() {
  server.close(() => {
    console.log("Server stopped.");
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
