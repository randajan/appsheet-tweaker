import { h, render as renderPreact } from "preact";
import { signal } from "@preact/signals";
import { useEffect, useRef } from "preact/hooks";
import { createDelayedTask } from "../tools/interact/index.js";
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

function TweakerIcon() {
    return h(
        "svg",
        {
            viewBox: "0 0 24 24",
            "aria-hidden": "true"
        },
        h("path", {
            d: [
                "M3 17v2h6v-2H3zm0-12v2h10V5H3z",
                "m10 16v-2h8v-2h-8v-2h-2v6h2z",
                "M7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10z",
                "m-6-4h2V7h4V5h-4V3h-2v6z"
            ].join("")
        })
    );
}

function TweakButton({ tweak, onOpen }) {
    return h(
        "button",
        {
            type: "button",
            className: "tm-tweak",
            onClick: () => onOpen(tweak)
        },
        [
            h("strong", null, tweak.title || tweak.id),
            h("span", null, tweak.description || "")
        ]
    );
}

function TweaksPanel({
    open,
    availableTweaks,
    onClose,
    onOpenTweak
}) {
    const countText = availableTweaks.length
        ? `${availableTweaks.length} available`
        : "No tweaks available";

    return h(
        "div",
        {
            id: PANEL_ID,
            hidden: !open
        },
        [
            h(
                "div",
                { className: "tm-header" },
                [
                    h(
                        "div",
                        { className: "tm-title" },
                        [
                            h("strong", null, "AppSheet Tweaker"),
                            h("span", { className: "tm-count" }, countText)
                        ]
                    ),
                    h(
                        "button",
                        {
                            type: "button",
                            className: "tm-close",
                            title: "Close",
                            "aria-label": "Close",
                            onClick: onClose
                        },
                        "x"
                    )
                ]
            ),
            h(
                "div",
                { className: "tm-tweaks" },
                availableTweaks.length
                    ? availableTweaks.map(tweak =>
                        h(TweakButton, {
                            key: tweak.id,
                            tweak,
                            onOpen: onOpenTweak
                        })
                    )
                    : h(
                        "div",
                        { className: "tm-empty-state" },
                        "No tweak is available for this AppSheet context."
                    )
            )
        ]
    );
}

function TweakModal({ tweak, api }) {
    const bodyRef = useRef(null);
    const closeOnOutside = tweak?.closeOnOutside !== false;
    const modalStyle = tweak?.id === "apply-schema"
        ? {
            width: "min(1120px, calc(100vw - 36px))",
            maxHeight: "min(860px, calc(100vh - 36px))"
        }
        : undefined;

    useEffect(() => {
        const body = bodyRef.current;

        if (!body || !tweak) {
            return undefined;
        }

        body.replaceChildren();

        let cleanup = null;

        try {
            const result = tweak.render?.(body, api);

            if (typeof result === "function") {
                cleanup = result;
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
            body.append(message);
        }

        return () => {
            cleanup?.();
            body.replaceChildren();
        };
    }, [tweak, api]);

    return h(
        "div",
        {
            id: MODAL_ID,
            hidden: !tweak,
            onClick: event => {
                if (closeOnOutside && event.target === event.currentTarget) {
                    api.closeModal();
                }
            }
        },
        h(
            "div",
            {
                className: "tm-modal-window",
                style: modalStyle,
                role: "dialog",
                "aria-modal": "true",
                "aria-labelledby": "tm-appsheet-tweaker-modal-title"
            },
            [
                h(
                    "div",
                    { className: "tm-modal-header" },
                    [
                        h(
                            "div",
                            { className: "tm-modal-title" },
                            [
                                h(
                                    "strong",
                                    {
                                        id: "tm-appsheet-tweaker-modal-title"
                                    },
                                    tweak?.title || ""
                                ),
                                h(
                                    "span",
                                    { className: "tm-modal-description" },
                                    tweak?.description || ""
                                )
                            ]
                        ),
                        h(
                            "button",
                            {
                                type: "button",
                                className: "tm-modal-close",
                                title: "Close",
                                "aria-label": "Close",
                                onClick: api.closeModal
                            },
                            "x"
                        )
                    ]
                ),
                h("div", {
                    className: "tm-modal-body",
                    ref: bodyRef
                })
            ]
        )
    );
}

function TweakerApp({
    availableTweaks,
    panelOpen,
    activeTweak,
    api,
    refresh
}) {
    const tweaks = availableTweaks.value;
    const isPanelOpen = panelOpen.value;
    const tweak = activeTweak.value;

    return [
        h(
            "button",
            {
                type: "button",
                className: "tm-toggle",
                title: tweaks.length
                    ? `AppSheet Tweaker (${tweaks.length})`
                    : "AppSheet Tweaker",
                "aria-label": "AppSheet Tweaker",
                "aria-expanded": String(isPanelOpen),
                onClick: event => {
                    event.stopPropagation();
                    refresh();
                    panelOpen.value = !panelOpen.value;
                }
            },
            h(TweakerIcon)
        ),
        h(TweaksPanel, {
            open: isPanelOpen,
            availableTweaks: tweaks,
            onClose: api.closePanel,
            onOpenTweak: nextTweak => {
                panelOpen.value = false;
                activeTweak.value = nextTweak;
            }
        }),
        h(TweakModal, {
            tweak,
            api
        })
    ];
}

function createTweakerInterface(tweaks) {
    const registeredTweaks = tweaks.filter(Boolean);

    const availableTweaks = signal([]);
    const panelOpen = signal(false);
    const activeTweak = signal(null);

    let root = null;
    let observer = null;
    let handleDocumentClick = null;
    let handleDocumentKeydown = null;

    const refreshTask = createDelayedTask(
        refresh,
        {
            onError: error => console.error(
                "[AppSheet Tweaker] refresh failed",
                error
            )
        }
    );

    const api = {
        refresh: () => scheduleRefresh(0),
        closePanel: () => {
            panelOpen.value = false;
        },
        closeModal: () => {
            activeTweak.value = null;
        }
    };

    function start() {
        if (root) {
            return;
        }

        installStyles();
        document.getElementById(ROOT_ID)?.remove();

        root = document.createElement("div");
        root.id = ROOT_ID;
        document.body.append(root);

        renderPreact(
            h(TweakerApp, {
                availableTweaks,
                panelOpen,
                activeTweak,
                api,
                refresh
            }),
            root
        );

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

        handleDocumentClick = event => {
            if (root && !root.contains(event.target)) {
                panelOpen.value = false;
            }
        };

        handleDocumentKeydown = event => {
            if (event.key !== "Escape") {
                return;
            }

            if (activeTweak.value) {
                if (activeTweak.value.closeOnEscape !== false) {
                    activeTweak.value = null;
                }
                return;
            }

            panelOpen.value = false;
        };

        document.addEventListener("click", handleDocumentClick);
        document.addEventListener("keydown", handleDocumentKeydown);

        refresh();
    }

    function destroy() {
        refreshTask.cancel();
        observer?.disconnect();
        activeTweak.value = null;

        if (root) {
            renderPreact(null, root);
            root.remove();
        }

        root = null;

        for (const tweak of registeredTweaks) {
            safeCall(tweak, "destroy", undefined);
        }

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

    function refresh() {
        refreshTask.cancel();

        for (const tweak of registeredTweaks) {
            safeCall(tweak, "refresh", undefined);
        }

        const nextTweaks = registeredTweaks.filter(tweak =>
            safeCall(tweak, "isAvailable", false)
        );

        availableTweaks.value = nextTweaks;
        root?.classList.toggle(
            "tm-empty",
            nextTweaks.length === 0
        );

        if (
            activeTweak.value &&
            !nextTweaks.includes(activeTweak.value)
        ) {
            activeTweak.value = null;
        }
    }

    function scheduleRefresh(delay = REFRESH_DELAY) {
        refreshTask.schedule(delay);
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
