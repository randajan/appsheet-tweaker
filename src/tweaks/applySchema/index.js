import { h, render as renderPreact } from "preact";
import { signal } from "@preact/signals";
import { applySchemaRecipe, isAvailable } from "./dom.js";
import { createFeedbackApi } from "./feedback.js";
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
import { readStepDelay, setCompact } from "./view.js";

function render(container, api) {
    const initialStore = loadRecipeStore();
    const activeRecipe = findActiveRecipe(initialStore);
    const text = signal(activeRecipe?.text || DEFAULT_TEXT);
    const feedback = signal({ open: false, status: "idle" });
    const running = signal(false);
    const results = signal([]);
    const stepDelay = signal("0");
    const recipeStore = signal(initialStore);
    const activeId = signal(activeRecipe?.id || "");
    const recipeName = signal(activeRecipe?.name || "");
    const feedbackApi = createFeedbackApi(feedback);

    function validate({ showValid = true } = {}) {
        try {
            const recipe = readRecipe(text.value);
            if (showValid) {
                feedbackApi.validRecipe(recipe);
            }

            return recipe;
        } catch (err) {
            feedbackApi.invalidRecipe(err);
            throw err;
        }
    }

    function check() {
        feedbackApi.validatingRecipe();
        try { validate(); } catch {}
    }

    function setStore(nextStore) {
        recipeStore.value = nextStore;
        activeId.value = nextStore.activeId || "";
    }

    function writeStore(callback) {
        try {
            setStore(callback());
            return true;
        } catch (err) {
            feedbackApi.error("Storage error", err);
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
            feedbackApi.error(
                "Storage error",
                new Error("Saved schema was not found.")
            );
            return;
        }

        if (!writeStore(() => {
            return setActiveRecipe(recipeStore.value, recipe.id);
        })) {
            return;
        }

        text.value = recipe.text;
        recipeName.value = recipe.name;
    }

    function newStoredRecipe() {
        if (!writeStore(() => {
            return setActiveRecipe(recipeStore.value, null);
        })) {
            return;
        }

        recipeName.value = "";
    }

    function saveStoredRecipe() {
        try { validate({ showValid: false }); } catch { return; }
        try {
            const result = saveRecipe(recipeStore.value, {
                id: activeId.value,
                name: recipeName.value,
                text: text.value
            });

            recipeName.value = result.recipe.name;
            setStore(result.store);
            feedbackApi.show({
                status: "done",
                title: "Schema saved",
                message: `Saved ${result.recipe.name}.`
            });
        } catch (err) {
            feedbackApi.error("Save failed", err);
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
        feedbackApi.show({
            status: "done",
            title: "Schema deleted",
            message: `Deleted ${recipe.name}.`
        });
    }

    async function apply() {
        results.value = [];

        let recipe;

        try {
            recipe = validate({ showValid: false });
        } catch {
            return;
        }

        running.value = true;
        feedbackApi.applyingRecipe(recipe);
        setCompact(container, true);

        try {
            await applySchemaRecipe(recipe, item => {
                upsertResult(results, item);
                feedbackApi.applyingItem(item);
            }, { delay: readStepDelay(stepDelay.value) });
            feedbackApi.appliedRecipe(recipe, results.value);
            api.refresh();
        } catch (err) {
            feedbackApi.error("Apply failed", err);
        } finally {
            running.value = false;
            setCompact(container, false);
        }
    }

    renderPreact(h(Settings, {
        text, feedback, running, results, stepDelay,
        recipeStore, activeId, recipeName,
        onValidate: check,
        onApply: apply,
        onFeedbackClose: feedbackApi.close,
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
