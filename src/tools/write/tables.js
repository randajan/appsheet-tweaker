import { getSchemaBindings } from "../../meta/binding/schemaBindings.js";
import { withTableSettingsDialog } from "../interact/tables.js";
import {
    applyBindings,
    hasBindingValues
} from "./bindings.js";

export async function applyTableBindings(schema, tableName, options = {}) {
    const bindings = getSchemaBindings("table");

    if (!hasBindingValues(schema, bindings)) {
        return;
    }

    await withTableSettingsDialog(async function writeTableProps(dialog) {
        await applyBindings(dialog, schema, bindings, {
            tableName,
            options
        });
    }, options);
}
