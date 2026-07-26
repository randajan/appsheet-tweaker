import { COLUMN_TYPES } from "../enums/columnTypes.js"
import { INPUT_MODES, INPUT_MODES_ALL } from "../enums/inputModes.js"
import { NUJMBER_DISPLAY_MODES } from "../enums/numberDisplayModes.js"

const ignoreSeconds = { type: "boolean" };
const dateTimeIgnoreSeconds = {
    type: "boolean",
    bind: { key: "ignoreSeconds", phase: "typeProps" }
};
const optionalUrlForKmlFile = { type: "string" };
const folderPath = { type: "expression" };

const fileLike = {
    folderPath
}

const textLike = {
    maxLength: { type: "number" },
    minLength: { type: "number" },
};

const enumLike = {
    allowOtherValues: { type: "boolean" },
    autoComplete: { type: "boolean" },
    baseType: { type: "enum", values: COLUMN_TYPES },
    inputMode: { type: "enum", values: INPUT_MODES_ALL }
}

const numberLike = {
    numericDigits: { type: "number" },
    showSeparator: { type: "boolean" },
    displayMode: { type: "enum", values: NUJMBER_DISPLAY_MODES },
    maxValue: { type: "number" },
    minValue: { type: "number" },
    step: { type: "number" },
}

const decimalLike = {
    ...numberLike,
    decimalDigits: { type: "number" }
};




export const COLUMN_TYPE_PROPS = {
    "Address": {
        optionalUrlForKmlFile,
        geocoding: { type: "boolean" }
    },
    "Color": enumLike,
    "Date": {
        longFormat: { type: "boolean" },
    },
    "DateTime": {
        ignoreSeconds: dateTimeIgnoreSeconds,
        //minDate:{ type:"date" },
        //maxDate:{ type:"date" },
        longFormat: { type: "boolean" }
    },
    "Decimal": decimalLike,
    "Drawing": fileLike,
    "Duration": {
        ignoreSeconds
    },
    "Enum": enumLike,
    "EnumList": {
        ...enumLike,
        separator: { type: "string" }
    },
    "File": fileLike,
    "Image": {
        ...fileLike,
        allowDrawing: { type: "boolean" }
    },
    "LatLong": {
        optionalUrlForKmlFile
    },
    "List": {
        elementType: { type: "enum", values: COLUMN_TYPES },
        separator: { type: "string" }
    },
    "LongText": textLike,
    "Name": textLike,
    "Number": numberLike,
    "Percent": decimalLike,
    "Phone":{
        callable: { type:"boolean" },
        textable: { type:"boolean" },
    },
    "Price":{
        ...decimalLike,
        currencySymbol:{ type:"string" }
    },
    "Progress": enumLike,
    "Ref": {
        source: {
            type: "enum",
            values: "tables",
            required: true,
            bind: { key: "refSource", phase: "typeProps" }
        },
        isPartOf: { type: "boolean" },
        inputModes: { type:"enum", values:INPUT_MODES },
    },
    "Show": {
        //category
        content: { type: "expression" }
    },
    "Signature": {
        ...fileLike,
        saveExternally: { type: "boolean" }
    },
    "Text": textLike,
    "Thumbnail": fileLike,
    "Time": {
        ignoreSeconds
    },
    "Url": {
        launchExternally: { type: "boolean" },
        isHyperlink: { type: "boolean" },
    },
    "Video": {
        launchExternally: { type: "boolean" }
    },
    "XY": {
        optionalUrlForKmlFile,
        backgroundImage: { type: "expression" }
    },
    "Yes/No": {
        noValue: { type: "expression" },
        yesValue: { type: "expression" }
    },
}
