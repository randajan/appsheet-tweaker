import interfaceCss from "./style.css";

const ROOT_ID = "tm-appsheet-tweaker";
const PANEL_ID = "tm-appsheet-tweaker-panel";
const MODAL_ID = "tm-appsheet-tweaker-modal";
const STYLE_ID = "tm-appsheet-tweaker-style";

const REFRESH_DELAY = 100;

function installStyles() {
    if (document.getElementById(STYLE_ID)) {
        return;
    }

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = interfaceCss;

    document.head.append(style);
}

function ready(callback) {
    if (document.body) {
        callback();
        return;
    }

    document.addEventListener(
        "DOMContentLoaded",
        callback,
        { once: true }
    );
}

function safeCall(tweak, method, fallback) {
    if (typeof tweak[method] !== "function") {
        return fallback;
    }

    try {
        return tweak[method]();
    } catch (error) {
        console.error(
            `[AppSheet Tweaker] ${tweak.id}.${method} failed`,
            error
        );

        return fallback;
    }
}

function isOwnMutation(root, mutation) {
    if (!root) {
        return false;
    }

    if (root.contains(mutation.target)) {
        return true;
    }

    return [
        ...mutation.addedNodes,
        ...mutation.removedNodes
    ].some(node =>
        node === root ||
        (
            node.nodeType === Node.ELEMENT_NODE &&
            node.contains(root)
        )
    );
}

function createTweakerInterface(tweaks) {
    const registeredTweaks = tweaks.filter(Boolean);

    let root = null;
    let panel = null;
    let toggle = null;
    let list = null;
    let count = null;
    let modal = null;
    let modalTitle = null;
    let modalDescription = null;
    let modalBody = null;
    let observer = null;
    let refreshTimer = null;
    let availableTweaks = [];
    let activeTweak = null;
    let activeCleanup = null;
    let handleDocumentClick = null;
    let handleDocumentKeydown = null;

    const api = {
        refresh: () => scheduleRefresh(0),
        closePanel: () => setPanelOpen(false),
        closeModal
    };

    function start() {
        if (root) {
            return;
        }

        installStyles();
        createUi();

        observer = new MutationObserver(mutations => {
            if (
                mutations.length &&
                mutations.every(mutation =>
                    isOwnMutation(root, mutation)
                )
            ) {
                return;
            }

            scheduleRefresh();
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        refresh();
    }

    function destroy() {
        clearTimeout(refreshTimer);
        observer?.disconnect();
        closeModal();

        for (const tweak of registeredTweaks) {
            safeCall(tweak, "destroy", undefined);
        }

        root?.remove();
        root = null;

        if (handleDocumentClick) {
            document.removeEventListener(
                "click",
                handleDocumentClick
            );
        }

        if (handleDocumentKeydown) {
            document.removeEventListener(
                "keydown",
                handleDocumentKeydown
            );
        }

        handleDocumentClick = null;
        handleDocumentKeydown = null;
    }

    function createUi() {
        document.getElementById(ROOT_ID)?.remove();

        root = document.createElement("div");
        root.id = ROOT_ID;

        toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "tm-toggle";
        toggle.title = "AppSheet Tweaker";
        toggle.setAttribute("aria-label", "AppSheet Tweaker");
        toggle.setAttribute("aria-expanded", "false");
        toggle.innerHTML = `
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 17v2h6v-2H3zm0-12v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z"/>
            </svg>
        `;

        panel = document.createElement("div");
        panel.id = PANEL_ID;
        panel.hidden = true;
        panel.innerHTML = `
            <div class="tm-header">
                <div class="tm-title">
                    <strong>AppSheet Tweaker</strong>
                    <span class="tm-count"></span>
                </div>

                <button
                    type="button"
                    class="tm-close"
                    title="Close"
                    aria-label="Close"
                >x</button>
            </div>

            <div class="tm-tweaks"></div>
        `;

        modal = document.createElement("div");
        modal.id = MODAL_ID;
        modal.hidden = true;
        modal.innerHTML = `
            <div
                class="tm-modal-window"
                role="dialog"
                aria-modal="true"
                aria-labelledby="tm-appsheet-tweaker-modal-title"
            >
                <div class="tm-modal-header">
                    <div class="tm-modal-title">
                        <strong id="tm-appsheet-tweaker-modal-title"></strong>
                        <span class="tm-modal-description"></span>
                    </div>

                    <button
                        type="button"
                        class="tm-modal-close"
                        title="Close"
                        aria-label="Close"
                    >x</button>
                </div>

                <div class="tm-modal-body"></div>
            </div>
        `;

        list = panel.querySelector(".tm-tweaks");
        count = panel.querySelector(".tm-count");
        modalTitle = modal.querySelector(
            "#tm-appsheet-tweaker-modal-title"
        );
        modalDescription = modal.querySelector(
            ".tm-modal-description"
        );
        modalBody = modal.querySelector(".tm-modal-body");

        root.append(toggle, panel, modal);
        document.body.append(root);

        toggle.addEventListener("click", event => {
            event.stopPropagation();
            refresh();
            setPanelOpen(panel.hidden);
        });

        panel
            .querySelector(".tm-close")
            .addEventListener("click", () => {
                setPanelOpen(false);
            });

        modal
            .querySelector(".tm-modal-close")
            .addEventListener("click", () => {
                closeModal();
            });

        modal.addEventListener("click", event => {
            if (event.target === modal) {
                closeModal();
            }
        });

        handleDocumentClick = event => {
            if (root && !root.contains(event.target)) {
                setPanelOpen(false);
            }
        };

        handleDocumentKeydown = event => {
            if (event.key !== "Escape") {
                return;
            }

            if (modal && !modal.hidden) {
                closeModal();
                return;
            }

            setPanelOpen(false);
        };

        document.addEventListener("click", handleDocumentClick);
        document.addEventListener("keydown", handleDocumentKeydown);
    }

    function setPanelOpen(open) {
        if (!panel || !toggle) {
            return;
        }

        panel.hidden = !open;
        toggle.setAttribute("aria-expanded", String(open));
    }

    function refresh() {
        clearTimeout(refreshTimer);

        for (const tweak of registeredTweaks) {
            safeCall(tweak, "refresh", undefined);
        }

        availableTweaks = registeredTweaks.filter(tweak =>
            safeCall(tweak, "isAvailable", false)
        );

        root.classList.toggle(
            "tm-empty",
            availableTweaks.length === 0
        );

        toggle.title = availableTweaks.length
            ? `AppSheet Tweaker (${availableTweaks.length})`
            : "AppSheet Tweaker";

        renderPanel();

        if (
            activeTweak &&
            !availableTweaks.includes(activeTweak)
        ) {
            closeModal();
        }
    }

    function scheduleRefresh(delay = REFRESH_DELAY) {
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(refresh, delay);
    }

    function renderPanel() {
        if (!list || !count) {
            return;
        }

        count.textContent = availableTweaks.length
            ? `${availableTweaks.length} available`
            : "No tweaks available";

        list.replaceChildren();

        if (!availableTweaks.length) {
            const empty = document.createElement("div");
            empty.className = "tm-empty-state";
            empty.textContent =
                "No tweak is available for this AppSheet context.";
            list.append(empty);
            return;
        }

        for (const tweak of availableTweaks) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "tm-tweak";

            const title = document.createElement("strong");
            title.textContent = tweak.title || tweak.id;

            const description = document.createElement("span");
            description.textContent = tweak.description || "";

            button.append(title, description);
            button.addEventListener("click", () => {
                openTweak(tweak);
            });

            list.append(button);
        }
    }

    function openTweak(tweak) {
        setPanelOpen(false);
        closeModal();

        activeTweak = tweak;
        modalTitle.textContent = tweak.title || tweak.id;
        modalDescription.textContent = tweak.description || "";
        modalBody.replaceChildren();
        modal.hidden = false;

        try {
            const cleanup = tweak.render?.(modalBody, api);

            if (typeof cleanup === "function") {
                activeCleanup = cleanup;
            }
        } catch (error) {
            console.error(
                `[AppSheet Tweaker] ${tweak.id}.render failed`,
                error
            );

            const message = document.createElement("div");
            message.className = "tm-error";
            message.textContent =
                "This tweak failed to render. See console for details.";
            modalBody.append(message);
        }
    }

    function closeModal() {
        if (!modal) {
            return;
        }

        activeCleanup?.();
        activeCleanup = null;
        activeTweak = null;
        modalBody?.replaceChildren();
        modal.hidden = true;
    }

    return {
        start,
        destroy,
        refresh
    };
}

export function startTweaker(tweaks) {
    const tweaker = createTweakerInterface(tweaks);

    ready(() => {
        tweaker.start();
    });

    return tweaker;
}
