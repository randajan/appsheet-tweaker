import { inheritSignal, sleep, withTimeout } from "@randajan/sleep";

const WAIT_TIMEOUT = 15000;
const WAIT_INTERVAL = 150;
const ACTION_DELAY = 1200;

export { sleep };

export const actionOptions = options =>
    typeof options === "string" ? { source: options } : options || {};

export const describeTarget = target =>
    Array.isArray(target)
        ? target.join(" | ")
        : typeof target === "string" ? target : "element";

export const logAction = (source, message) =>
    source && console.log(`[AppSheet Tweaker:${source}] ${message}`);

export const waitAfter = delay =>
    delay && sleep(delay === true ? ACTION_DELAY : delay);

export function resolveTarget(target, root = document) {
    if (typeof target === "function") {
        return () => target(root);
    }

    if (Array.isArray(target)) {
        return () => target
            .map(selector => root.querySelector(selector))
            .find(Boolean);
    }

    if (typeof target === "string") {
        return () => root.querySelector(target);
    }

    throw new TypeError("target must be a selector or resolver function.");
}

async function poll(callback, interval, signal) {
    let result;

    while (!(result = callback())) {
        await sleep(interval, { signal });
    }

    return result;
}

export async function waitFor(callback, description, options = {}) {
    const {
        timeout = WAIT_TIMEOUT,
        interval = WAIT_INTERVAL,
        signal
    } = options;

    const waiter = inheritSignal(signal);

    try {
        return await withTimeout(
            poll(callback, interval, waiter.signal),
            timeout,
            {
                signal: waiter.signal,
                error: new Error(
                    `Timeout: ${description || "Condition was not met."}`
                )
            }
        );
    } finally {
        waiter.stop();
        waiter.abort();
    }
}

export async function clickElement(element, options) {
    const {
        delayAfter = false,
        source
    } = actionOptions(options);

    if (!element) {
        throw new Error("Cannot click missing element.");
    }

    element.click();
    logAction(source, "Clicked element.");
    await waitAfter(delayAfter);

    return element;
}

export async function clickWhenReady(target, options) {
    const {
        root = document,
        delayAfter = true,
        description = `${describeTarget(target)} was not found.`,
        source,
        ...waitOptions
    } = actionOptions(options);

    const element = await waitFor(
        resolveTarget(target, root),
        description,
        waitOptions
    );

    return clickElement(element, { delayAfter, source });
}

export function createDelayedTask(callback, { onError } = {}) {
    let timer = null;

    const cancel = () => {
        timer?.stop();
        timer?.abort();
        timer = null;
    };

    const schedule = (delay = 0) => {
        cancel();

        const current = timer = inheritSignal();

        sleep(delay, { signal: current.signal })
            .then(() => {
                if (timer !== current || current.signal?.aborted) {
                    return;
                }

                timer = null;
                return callback();
            })
            .catch(error => {
                if (current.signal?.aborted) {
                    return;
                }

                if (timer === current) {
                    timer = null;
                }

                onError?.(error);
            });
    };

    return { cancel, schedule };
}
