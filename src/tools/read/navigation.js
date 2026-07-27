import { queryElement } from "./index.js";
import { SELECTORS } from "./selectors.js";

export function isMainNavigationAvailable() {
    return Boolean(
        queryElement(SELECTORS.navDataColumns) ||
        queryElement(SELECTORS.navActions) ||
        queryElement(SELECTORS.navViews)
    );
}
