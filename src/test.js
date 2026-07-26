import { readRecipe } from "./tweaks/applySchema/recipe.js";

const test = {
    match: "^web",
    security: "LOOKUP(\"{{tableName}}\", \"sysEnts\", \"id\", \"security\")",
    columns: {
        $$remove: {
            shown: false,
            editable: false,
        },
        ent: {
            virtual: true,
            type: "Ref",
            typeProps: { source: "sysEnts" },
            formula: "\"{{tableName}}\"",
            show: false
        },
        label: {
            virtual: true,
            type: "Name",
            formula: "[name]",
            show: true,
            label: true
        },
        isNew: {
            virtual: true,
            type: "Yes/No",
            formula: "NOT(IN([id], {{tableName}}[id]))",
            show: false
        },
        isEditable: {
            virtual: true,
            type: "Yes/No",
            formula: "[ent].[editLvl] >= [lvl]",
            show: false
        },
        isRemovable: {
            virtual: true,
            type: "Yes/No",
            formula: "[ent].[removeLvl] >= [lvl]",
            show: false
        },
        isClosable: {
            virtual: true,
            type: "Yes/No",
            formula: "[ent].[closeLvl] >= [lvl]",
            show: false
        },
        lvl: {
            virtual: true,
            type: "Yes/No",
            formula: "3",
            show: false
        },
        updatedAt: {
            type: "DateTime",
            typeProps: { ignoreSeconds: true },
            formula: "NOW()",
            editable: "FALSE",
            initialValue: null,
            displayName: "Upraveno"
        },
        createdAt: {
            type: "DateTime",
            typeProps: { ignoreSeconds: true },
            initialValue: "NOW()",
            editable: false,
            displayName: "Vytvo\u0159eno"
        },
        updatedBy: {
            type: "Ref",
            typeProps: { source: "sysUsers" },
            formula: "ANY(me[id])",
            editable: "FALSE",
            initialValue: null,
            displayName: "Upravil"
        },
        createdBy: {
            type: "Ref",
            typeProps: { source: "sysUsers" },
            initialValue: "ANY(me[id])",
            editable: false,
            displayName: "Vytvo\u0159il"
        }
    },

    actions: {
        "detailOpen": {
            "type": "App: go to another view within this app",
            "position": "Primary",
            "displayName": "\"Open\"",
            "condition": "TRUE",
            "needsConfirmation": true,
            "confirmationMessage": "\"Continue?\"",
            "actionProps": {
                "target": "LINKTOROW([id], \"{{tableName}}_Detail\")"
            }
        }
    }
};

export default () => {
    const recipe = readRecipe(JSON.stringify(test));

    console.log(JSON.stringify({
        ok: true,
        columns: recipe.columns.length
    }));
};


const x = {
    "match": ".*",
    "actions": {
        "{{tableName}}-detailOpen": {
            "type": "App: go to another view within this app",
            "position": "Hide",
            "actionProps": {
                "target": "LINKTOROW([id], \"{{tableName}}_Detail\")"
            }
        },
        "{{tableName}}-add": {
            "type": "App: open a form to add a new row to this table (not a row-level action)",
            "displayName": "Nový",
            "condition": "AND(\nCONTEXT(\"ViewType\")<>\"Detail\",\nLOOKUP(\"{{tableName}}~\", \"sysEnts\", \"id\", \"addLvl\") >= 1\n)"
        },
        "Delete": {
            "displayName": "Smazat",
            "condition": "[isRemovable]"
        },
        "Edit": {
            "displayName": "Upravit",
            "condition": "[isEditable]"
        }
    }
}