import { h } from "preact";

const BAR_STYLE = {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px",
    alignItems: "center"
};

const FIELD_STYLE = {
    flex: "1 1 150px",
    minWidth: "0",
    minHeight: "32px",
    padding: "5px 8px",
    border: "1px solid #dadce0",
    borderRadius: "6px",
    background: "white",
    color: "#202124",
    fontSize: "12px"
};

function optionList(recipes) {
    return [
        h("option", { key: "", value: "" }, "Unsaved schema"),
        ...recipes.map(recipe => {
            return h("option", { key: recipe.id, value: recipe.id }, recipe.name);
        })
    ];
}

export function RecipeToolbar(props) {
    const recipes = props.store.value.recipes;
    const disabled = props.disabled;

    return h("div", { style: BAR_STYLE }, [
        h("select", {
            value: props.activeId.value || "",
            disabled,
            style: FIELD_STYLE,
            onChange(event) {
                props.onSelect(event.currentTarget.value);
            }
        }, optionList(recipes)),
        h("input", {
            value: props.name.value,
            disabled,
            placeholder: "Schema name",
            style: FIELD_STYLE,
            onInput(event) {
                props.name.value = event.currentTarget.value;
            }
        }),
        h("div", { className: "tm-actions" }, [
            h("button", {
                type: "button",
                className: "tm-button",
                disabled,
                onClick: props.onNew
            }, "New"),
            h("button", {
                type: "button",
                className: "tm-button",
                disabled,
                onClick: props.onSave
            }, "Save"),
            h("button", {
                type: "button",
                className: "tm-button",
                disabled: disabled || !props.activeId.value,
                onClick: props.onDelete
            }, "Delete")
        ])
    ]);
}
