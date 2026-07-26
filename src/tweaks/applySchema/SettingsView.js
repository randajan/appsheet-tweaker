import { h } from "preact";
import { FeedbackPopup } from "../../interface/FeedbackPopup.js";
import { RecipeToolbar } from "./RecipeToolbar.js";

const TEXTAREA_STYLE = {
    width: "100%",
    minHeight: "min(620px, calc(100vh - 260px))",
    resize: "vertical",
    fontFamily: "monospace",
    fontSize: "12px"
};

const DELAY_STYLE = {
    width: "88px"
};

function StepDelay(props) {
    return h("label", { className: "tm-note" }, [
        "Step delay ",
        h("input", {
            type: "number",
            min: "0",
            step: "100",
            value: props.stepDelay.value,
            disabled: props.running.value,
            onInput(event) {
                props.stepDelay.value = event.currentTarget.value;
            },
            style: DELAY_STYLE
        }),
        " ms"
    ]);
}

function ActionButtons(props) {
    return h("div", { className: "tm-actions" }, [
        h(StepDelay, {
            stepDelay: props.stepDelay,
            running: props.running
        }),
        h("button", {
            type: "button",
            className: "tm-button",
            disabled: props.running.value,
            onClick: props.onValidate
        }, "Validate"),
        h("button", {
            type: "button",
            className: "tm-button tm-button-primary",
            disabled: props.running.value,
            onClick: props.onApply
        }, "Apply")
    ]);
}

export function Settings(props) {
    const isRunning = props.running.value;

    return h("div", { className: "tm-stack" }, [
        !isRunning && h(RecipeToolbar, {
            store: props.recipeStore,
            activeId: props.activeId,
            name: props.recipeName,
            disabled: props.running.value,
            onSelect: props.onRecipeSelect,
            onNew: props.onRecipeNew,
            onSave: props.onRecipeSave,
            onDelete: props.onRecipeDelete
        }),
        !isRunning && h("textarea", {
            value: props.text.value,
            onInput(event) {
                props.text.value = event.currentTarget.value;
            },
            placeholder: "{\n  \"columns\": {}\n}",
            style: TEXTAREA_STYLE
        }),
        !isRunning && h(ActionButtons, props),
        h(FeedbackPopup, {
            feedback: props.feedback,
            results: props.results,
            onClose: props.onFeedbackClose
        })
    ]);
}
