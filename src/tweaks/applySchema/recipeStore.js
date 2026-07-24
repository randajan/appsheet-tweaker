const STORE_KEY = "appsheetTweaker.applySchema.recipes.v1";
const VERSION = 1;

function emptyStore() {
    return { version: VERSION, activeId: null, recipes: [] };
}

function createId() {
    const randomId = globalThis.crypto?.randomUUID?.();

    if (randomId) {
        return randomId;
    }

    return `recipe-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function cleanName(name) {
    const value = String(name || "").trim();

    if (!value) {
        throw new Error("Schema name is required.");
    }

    return value;
}

function nameKey(name) {
    return String(name).trim().toLowerCase();
}

function normalizeRecipe(value) {
    if (!value || typeof value !== "object") {
        return null;
    }

    const id = String(value.id || "");
    const name = String(value.name || "").trim();

    if (!id || !name) {
        return null;
    }

    return {
        id,
        name,
        text: String(value.text || ""),
        updatedAt: Number(value.updatedAt) || 0
    };
}

function normalizeStore(value) {
    const recipes = Array.isArray(value?.recipes)
        ? value.recipes.map(normalizeRecipe).filter(Boolean)
        : [];
    const activeId = recipes.some(recipe => {
        return recipe.id === value?.activeId;
    }) ? value.activeId : null;

    return { version: VERSION, activeId, recipes };
}

function persist(store) {
    const normalized = normalizeStore(store);

    try {
        localStorage.setItem(STORE_KEY, JSON.stringify(normalized));
    } catch {
        throw new Error("Saved schemas could not be written to localStorage.");
    }

    return normalized;
}

export function loadRecipeStore() {
    try {
        return normalizeStore(JSON.parse(localStorage.getItem(STORE_KEY)));
    } catch {
        return emptyStore();
    }
}

export function findRecipe(store, id) {
    return normalizeStore(store).recipes.find(recipe => {
        return recipe.id === id;
    }) || null;
}

export function findActiveRecipe(store) {
    const normalized = normalizeStore(store);

    return findRecipe(normalized, normalized.activeId);
}

export function setActiveRecipe(store, id) {
    const normalized = normalizeStore(store);

    return persist({ ...normalized, activeId: id || null });
}

export function saveRecipe(store, data) {
    const normalized = normalizeStore(store);
    const name = cleanName(data.name);
    const id = data.id || createId();
    const duplicate = normalized.recipes.find(recipe => {
        return recipe.id !== id && nameKey(recipe.name) === nameKey(name);
    });

    if (duplicate) {
        throw new Error(`Schema "${name}" already exists.`);
    }

    const recipe = { id, name, text: String(data.text || ""), updatedAt: Date.now() };
    const exists = normalized.recipes.some(item => {
        return item.id === id;
    });
    const recipes = exists
        ? normalized.recipes.map(item => {
            return item.id === id ? recipe : item;
        })
        : [...normalized.recipes, recipe];

    return { store: persist({ version: VERSION, activeId: id, recipes }), recipe };
}

export function deleteRecipe(store, id) {
    const normalized = normalizeStore(store);
    const recipes = normalized.recipes.filter(recipe => {
        return recipe.id !== id;
    });

    return persist({ version: VERSION, activeId: null, recipes });
}
