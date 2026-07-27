const SYSTEM_TABLES = Object.freeze([
    "User settings"
]);

export function isSystemTableName(name) {
    return SYSTEM_TABLES.includes(name);
}
