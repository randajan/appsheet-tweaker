import { h, render as renderPreact } from "preact";
import { signal } from "@preact/signals";
import { applySchemaRecipe, isAvailable } from "./dom.js";
import { DEFAULT_TEXT, readRecipe } from "./recipe.js";
import {
    deleteRecipe,
    findActiveRecipe,
    findRecipe,
    loadRecipeStore,
    saveRecipe,
    setActiveRecipe
} from "./recipeStore.js";
import { Settings } from "./SettingsView.js";
import { upsertResult } from "./statusView.js";

function setCompact(container, compact) {
    const modal = container.closest("#tm-appsheet-tweaker-modal");
    const window = container.closest(".tm-modal-window");

    modal?.classList.toggle("tm-modal-compact", compact);
    window?.classList.toggle("tm-modal-window-compact", compact);
}

function readStepDelay(value) {
    const delay = Number(value);

    return Number.isFinite(delay) && delay > 0 ? delay : 0;
}

function render(container, api) {
    const initialStore = loadRecipeStore();
    const activeRecipe = findActiveRecipe(initialStore);
    const text = signal(activeRecipe?.text || DEFAULT_TEXT);
    const status = signal("");
    const error = signal("");
    const running = signal(false);
    const results = signal([]);
    const stepDelay = signal("0");
    const recipeStore = signal(initialStore);
    const activeId = signal(activeRecipe?.id || "");
    const recipeName = signal(activeRecipe?.name || "");

    function validate() {
        try {
            const recipe = readRecipe(text.value);
            status.value = `${recipe.columns.length} columns validated.`;
            error.value = "";
            return recipe;
        } catch (err) {
            error.value = err.message;
            throw err;
        }
    }

    function check() { try { validate(); } catch {} }

    function setStore(nextStore) {
        recipeStore.value = nextStore;
        activeId.value = nextStore.activeId || "";
    }

    function writeStore(callback) {
        try {
            setStore(callback());
            return true;
        } catch (err) {
            error.value = err.message;
            return false;
        }
    }

    function selectStoredRecipe(id) {
        if (!id) {
            newStoredRecipe();
            return;
        }

        const recipe = findRecipe(recipeStore.value, id);

        if (!recipe) {
            error.value = "Saved schema was not found.";
            return;
        }

        if (!writeStore(() => {
            return setActiveRecipe(recipeStore.value, recipe.id);
        })) {
            return;
        }

        text.value = recipe.text;
        recipeName.value = recipe.name;
        error.value = "";
        status.value = `Loaded ${recipe.name}.`;
    }

    function newStoredRecipe() {
        if (!writeStore(() => {
            return setActiveRecipe(recipeStore.value, null);
        })) {
            return;
        }

        recipeName.value = "";
        error.value = "";
        status.value = "New unsaved schema.";
    }

    function saveStoredRecipe() {
        try {
            validate();

            const result = saveRecipe(recipeStore.value, {
                id: activeId.value,
                name: recipeName.value,
                text: text.value
            });

            recipeName.value = result.recipe.name;
            setStore(result.store);
            error.value = "";
            status.value = `Saved ${result.recipe.name}.`;
        } catch (err) {
            error.value = err.message;
        }
    }

    function deleteStoredRecipe() {
        const recipe = findRecipe(recipeStore.value, activeId.value);

        if (!recipe || !confirm(`Delete "${recipe.name}"?`)) {
            return;
        }

        if (!writeStore(() => {
            return deleteRecipe(recipeStore.value, recipe.id);
        })) {
            return;
        }

        text.value = DEFAULT_TEXT;
        recipeName.value = "";
        error.value = "";
        status.value = `Deleted ${recipe.name}.`;
    }

    async function apply() {
        results.value = [];
        error.value = "";

        let recipe;

        try {
            recipe = validate();
        } catch {
            return;
        }

        running.value = true;
        status.value = "Applying schema...";
        setCompact(container, true);

        try {
            await applySchemaRecipe(recipe, item => {
                upsertResult(results, item);
            }, { delay: readStepDelay(stepDelay.value) });
            status.value = "Schema applied.";
            api.refresh();
        } catch (err) {
            error.value = err.message;
        } finally {
            running.value = false;
            setCompact(container, false);
        }
    }

    renderPreact(h(Settings, {
        text, status, error, running, results, stepDelay,
        recipeStore, activeId, recipeName,
        onValidate: check,
        onApply: apply,
        onRecipeSelect: selectStoredRecipe,
        onRecipeNew: newStoredRecipe,
        onRecipeSave: saveStoredRecipe,
        onRecipeDelete: deleteStoredRecipe
    }), container);
    return () => {
        setCompact(container, false);
        renderPreact(null, container);
    };
}

export default {
    id: "apply-schema",
    title: "Apply schema",
    description: "Apply schema props to one or more tables.",
    closeOnOutside: false, closeOnEscape: false,
    isAvailable,
    render
};
