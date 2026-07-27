const OUTSIDE_ENTITIES = Object.freeze({
    "&amp;": "&",
    "&gt;": ">",
    "&lt;": "<"
});

function readOutsideEntity(text, index) {
    for (const [entity, value] of Object.entries(OUTSIDE_ENTITIES)) {
        if (text.startsWith(entity, index)) {
            return { value, next: index + entity.length };
        }
    }

    return null;
}

export function canonicalExpressionValue(value) {
    let output = "";
    let inString = false;
    const text = String(value || "").trim();

    for (let index = 0; index < text.length; index++) {
        const char = text[index];

        if (char === '"') {
            output += char;
            if (inString && text[index + 1] === '"') {
                output += text[++index];
            } else {
                inString = !inString;
            }
        } else if (inString) {
            output += char;
        } else if (/\s/.test(char)) {
            continue;
        } else {
            const entity = readOutsideEntity(text, index);

            if (entity) {
                output += entity.value;
                index = entity.next - 1;
            } else {
                output += char;
            }
        }
    }

    return output;
}

export function expressionValuesMatch(actual, expected) {
    return canonicalExpressionValue(actual) === canonicalExpressionValue(expected);
}

function shortValue(value) {
    const text = String(value || "");

    return text.length > 600 ? `${text.slice(0, 600)}...` : text;
}

export function formatExpressionMismatch(label, expected, actual) {
    return [
        `${label} expression value did not match.`,
        `Expected: ${shortValue(expected)}`,
        `Actual: ${shortValue(actual || "<empty>")}`,
        `Expected canonical: ${shortValue(canonicalExpressionValue(expected))}`,
        `Actual canonical: ${shortValue(canonicalExpressionValue(actual))}`
    ].join("\n");
}
