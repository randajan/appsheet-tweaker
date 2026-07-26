import pupa from "pupa";

export function renderTemplate(value, tableName) {
    if (value === null) {
        return "";
    }

    return pupa(String(value), { tableName });
}

export function normalizeExpressionValue(value) {
    let output = "";
    let pendingSpace = false;
    let inString = false;
    const text = String(value || "").trim();

    for (let index = 0; index < text.length; index++) {
        const char = text[index];

        if (char === '"') {
            if (pendingSpace && output) {
                output += " ";
            }
            output += char;
            pendingSpace = false;
            if (inString && text[index + 1] === '"') {
                output += text[++index];
            } else {
                inString = !inString;
            }
        } else if (inString) {
            output += char;
        } else if (/\s/.test(char)) {
            pendingSpace = Boolean(output);
        } else {
            if (pendingSpace && output) {
                output += " ";
            }
            output += char;
            pendingSpace = false;
        }
    }

    return output.trim();
}

export function expressionValuesMatch(actual, expected) {
    return normalizeExpressionValue(actual) === normalizeExpressionValue(expected);
}
