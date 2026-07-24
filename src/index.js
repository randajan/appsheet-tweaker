import { startTweaker } from "./interface/index.js";
import applySchema from "./tweaks/applySchema/index.js";
import hideSchemaCols from "./tweaks/hideSchemaCols/index.js";

startTweaker([
    hideSchemaCols,
    applySchema
]);
