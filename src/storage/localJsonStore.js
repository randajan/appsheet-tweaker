function readFallback(fallback) {
    if (typeof fallback === "function") {
        return fallback();
    }

    return fallback;
}

export function createLocalJsonStore(options) {
    const {
        key,
        fallback = null,
        normalize = value => {
            return value;
        },
        writeError = "LocalStorage value could not be written."
    } = options;

    function read() {
        try {
            return normalize(JSON.parse(localStorage.getItem(key)));
        } catch {
            return normalize(readFallback(fallback));
        }
    }

    function write(value) {
        const normalized = normalize(value);

        try {
            localStorage.setItem(key, JSON.stringify(normalized));
        } catch {
            throw new Error(writeError);
        }

        return normalized;
    }

    return Object.freeze({ read, write });
}
