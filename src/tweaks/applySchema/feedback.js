import { countProcessItems } from "../../interface/feedbackData.js";
import { summarizeRecipe } from "./statusView.js";

export function createFeedbackApi(feedback) {
    function show(next) {
        feedback.value = { open: true, ...next };
    }

    function close() {
        feedback.value = { ...feedback.value, open: false };
    }

    function error(title, err) {
        show({
            status: "error",
            title,
            message: err.message,
            details: err.message
        });
    }

    function invalidRecipe(err) {
        show({
            status: "invalid",
            title: "Recipe invalid",
            message: "Fix recipe JSON or schema.",
            details: err.message
        });
    }

    function validRecipe(recipe) {
        show({
            status: "valid",
            title: "Recipe valid",
            message: "Ready to apply.",
            summary: summarizeRecipe(recipe)
        });
    }

    function validatingRecipe() {
        show({
            status: "validating",
            title: "Validating recipe",
            message: "Reading JSON and schema."
        });
    }

    function applyingRecipe(recipe) {
        show({
            status: "running",
            title: "Applying schema",
            message: "Starting.",
            summary: summarizeRecipe(recipe)
        });
    }

    function applyingItem(item) {
        feedback.value = {
            ...feedback.value,
            status: "running",
            title: "Applying schema",
            message: item.message || "Applying."
        };
    }

    function appliedRecipe(recipe, items) {
        const counts = countProcessItems(items);

        show({
            status: counts.error ? "error" : "done",
            title: counts.error ? "Schema applied with errors" : "Schema applied",
            message: `${counts.ok} ok, ${counts.error} errors, ` +
                `${counts.pending} pending.`,
            summary: summarizeRecipe(recipe)
        });
    }

    return {
        appliedRecipe,
        applyingItem,
        applyingRecipe,
        close,
        error,
        invalidRecipe,
        show,
        validRecipe,
        validatingRecipe
    };
}
