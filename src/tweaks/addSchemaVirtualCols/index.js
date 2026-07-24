const COLUMN_NAME = "PoC_VirtualColumn";
const STEP_DELAY = 1200;
const WAIT_TIMEOUT = 15000;
const ADD_BUTTON_SELECTOR =
    'button[title="Add virtual column"]';

const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));

async function waitFor(callback, description) {
    const start = Date.now();

    while (Date.now() - start < WAIT_TIMEOUT) {
        const result = callback();

        if (result) {
            return result;
        }

        await sleep(150);
    }

    throw new Error(`Timeout: ${description}`);
}

function setReactInputValue(input, value) {
    const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
    )?.set;

    if (!setter) {
        throw new Error("Cannot set input value.");
    }

    input.focus();
    setter.call(input, value);

    input.dispatchEvent(
        new InputEvent("input", {
            bubbles: true,
            inputType: "insertText",
            data: value
        })
    );

    input.dispatchEvent(
        new Event("change", {
            bubbles: true
        })
    );

    input.blur();
}

async function runPoC() {
    const existingEditors = new Set(
        document.querySelectorAll(
            ".VCColumnControl.Open"
        )
    );

    const addButton = await waitFor(
        () => document.querySelector(ADD_BUTTON_SELECTOR),
        "Add virtual column button was not found."
    );

    console.log(
        "[AppSheet PoC] Clicking Add virtual column."
    );

    addButton.click();

    await sleep(STEP_DELAY);

    const editor = await waitFor(() => {
        const editors = [
            ...document.querySelectorAll(
                ".VCColumnControl.Open"
            )
        ];

        return (
            editors.find(
                item => !existingEditors.has(item)
            ) ||
            editors.find(item =>
                item.dataset.path?.endsWith(
                    "New Virtual Column"
                )
            ) ||
            editors.at(-1)
        );
    }, "Virtual column editor did not open.");

    const nameInput = await waitFor(
        () => editor.querySelector(
            '[data-label="Column name"] ' +
            ".VirtualColumnName input"
        ),
        "Column name input was not found."
    );

    setReactInputValue(
        nameInput,
        COLUMN_NAME
    );

    console.log(
        `[AppSheet PoC] Name set to ${COLUMN_NAME}.`
    );

    await sleep(STEP_DELAY);

    const formulaControl = await waitFor(
        () =>
            editor.querySelector(
                '[data-label="App formula"] ' +
                ".ExpressionControlIcon"
            ) ||
            editor.querySelector(
                '[data-label="App formula"] ' +
                ".ExpressionControl"
            ),
        "App formula field was not found."
    );

    formulaControl.click();

    console.log(
        "[AppSheet PoC] App formula opened."
    );
}

function isAvailable() {
    return Boolean(
        document.querySelector(ADD_BUTTON_SELECTOR)
    );
}

function render(container, api) {
    let disposed = false;

    const stack = document.createElement("div");
    stack.className = "tm-stack";

    const note = document.createElement("div");
    note.className = "tm-note";
    note.textContent =
        `Test action. It creates ${COLUMN_NAME} and opens App formula.`;

    const actions = document.createElement("div");
    actions.className = "tm-actions";

    const runButton = document.createElement("button");
    runButton.type = "button";
    runButton.className = "tm-button tm-button-primary";
    runButton.textContent = "Run test";

    const status = document.createElement("div");
    status.className = "tm-note";

    runButton.addEventListener("click", async () => {
        runButton.disabled = true;
        status.className = "tm-note";
        status.textContent = "Running...";

        try {
            await runPoC();

            if (disposed) {
                return;
            }

            status.textContent = "Done. App formula is open.";
            api.refresh();
        } catch (error) {
            console.error("[AppSheet PoC]", error);

            if (disposed) {
                return;
            }

            status.className = "tm-error";
            status.textContent =
                "Test failed. See console for details.";
            runButton.disabled = false;
        }
    });

    actions.append(runButton);
    stack.append(note, actions, status);
    container.replaceChildren(stack);

    return () => {
        disposed = true;
    };
}

export default {
    id: "add-schema-virtual-cols",
    title: "PoC virtual column",
    description: "Run the current test for adding a virtual column.",
    isAvailable,
    render
};
