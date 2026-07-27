export const VIEW_PROPS = Object.freeze({
    name: {
        type: "string",
        required: true,
        nullable: false,
        bind: false
    },
    displayName: {
        type: "expression",
        nullable: true,
        bind: {
            label: "Display name",
            phase: "display",
            control: "dynamicExpression"
        }
    }
});
