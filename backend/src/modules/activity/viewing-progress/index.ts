import { listProgressRouter } from "./list/list.handler.js";
import { saveProgressRouter } from "./save/save.handler.js";
export const capability = { routes: [saveProgressRouter, listProgressRouter] };
