
import { createApp } from "./app.js";

import {
  DataRepository,
} from "./repositories/data.repository.js";

import {
  ActionRepository,
} from "./repositories/action.repository.js";

const PORT = Number(process.env.PORT || 3000);

const repository = new DataRepository();
const actions = new ActionRepository();

// Start each process with a clean evaluation state.
actions.clear();

const app = createApp(repository, actions);

const server = app.listen(PORT, () => {
  console.log(
    `Alcovia assistant tools running on port ${PORT}`
  );
});

function shutdown() {
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
