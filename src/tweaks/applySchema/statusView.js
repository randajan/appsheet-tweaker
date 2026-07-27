export function upsertResult(results, next) {
    const index = results.value.findIndex(item => {
        return item.table === next.table;
    });

    if (index === -1) {
        results.value = [...results.value, next];
        return;
    }

    results.value = results.value.map((item, itemIndex) => {
        return itemIndex === index ? next : item;
    });
}

function formatMatch(match) {
    if (Array.isArray(match)) {
        return match.join(", ");
    }

    return String(match);
}

export function summarizeRecipe(recipe) {
    return [
        { label: "Match", value: formatMatch(recipe.match) },
        { label: "Columns", value: recipe.columns.length },
        { label: "Actions", value: recipe.actions.length },
        { label: "Views", value: recipe.views.length },
        {
            label: "Security",
            value: Object.hasOwn(recipe, "security") ? "yes" : "no"
        }
    ];
}
