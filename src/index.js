import { startTweaker } from "./interface/index.js";
import addSchemaVirtualCols from "./tweaks/addSchemaVirtualCols/index.js";
import hideSchemaCols from "./tweaks/hideSchemaCols/index.js";

startTweaker([
    hideSchemaCols,
    addSchemaVirtualCols
]);
