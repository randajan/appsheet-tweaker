export function setCompact(container, compact) {
    const modal = container.closest("#tm-appsheet-tweaker-modal");
    const window = container.closest(".tm-modal-window");

    modal?.classList.toggle("tm-modal-compact", compact);
    window?.classList.toggle("tm-modal-window-compact", compact);
}

export function readStepDelay(value) {
    const delay = Number(value);

    return Number.isFinite(delay) && delay > 0 ? delay : 0;
}
