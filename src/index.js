"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.jsonToToon = jsonToToon;
exports.toonToJson = toonToJson;
/**
 * Converts JSON (string or object) to Toon format
 * @param json - JSON string or JavaScript object
 * @returns Toon format string
 * @throws Error if input is invalid
 */
function jsonToToon(json) {
    var obj;
    if (typeof json === 'string') {
        try {
            obj = JSON.parse(json);
        }
        catch (e) {
            throw new Error("Invalid JSON string: ".concat(e instanceof Error ? e.message : String(e)));
        }
    }
    else {
        obj = json;
    }
    return serializeToToon(obj, 0);
}
/**
 * Converts Toon format string to JSON string
 * @param toon - Toon format string
 * @returns JSON string
 * @throws Error if input is invalid
 */
function toonToJson(toon) {
    try {
        var parsed = parseFromToon(toon);
        return JSON.stringify(parsed);
    }
    catch (e) {
        throw new Error("Invalid Toon format: ".concat(e instanceof Error ? e.message : String(e)));
    }
}
/**
 * Serializes a JavaScript value to Toon format
 */
function serializeToToon(value, indent) {
    if (indent === void 0) { indent = 0; }
    var indentStr = '  '.repeat(indent);
    if (value === null) {
        return 'null';
    }
    if (typeof value === 'boolean') {
        return value ? 'true' : 'false';
    }
    if (typeof value === 'number') {
        return String(value);
    }
    if (typeof value === 'string') {
        return value;
    }
    if (Array.isArray(value)) {
        if (value.length === 0) {
            return '[]';
        }
        // Check if all items are objects with the same keys (and no nested arrays)
        var firstItem = value[0];
        if (typeof firstItem === 'object' && firstItem !== null && !Array.isArray(firstItem)) {
            var keys_1 = Object.keys(firstItem);
            var hasNestedArrays = Object.values(firstItem).some(function (v) { return Array.isArray(v); });
            var allSameKeys = value.every(function (item) {
                return typeof item === 'object' &&
                    item !== null &&
                    !Array.isArray(item) &&
                    Object.keys(item).length === keys_1.length &&
                    keys_1.every(function (key) { return key in item; });
            });
            // Only use tabular format if all items have same keys AND no nested arrays
            if (allSameKeys && !hasNestedArrays) {
                // Tabular format: name[count]{keys}:
                var result = "[".concat(value.length, "]{").concat(keys_1.join(','), "}:\n");
                var _loop_1 = function (item) {
                    var row = keys_1.map(function (key) {
                        var val = item[key];
                        if (val === null)
                            return 'null';
                        if (typeof val === 'string')
                            return val;
                        return String(val);
                    }).join(',');
                    result += "".concat(indentStr, "  ").concat(row, "\n");
                };
                // Add rows
                for (var _i = 0, value_1 = value; _i < value_1.length; _i++) {
                    var item = value_1[_i];
                    _loop_1(item);
                }
                return result.trimEnd();
            }
        }
        // Fallback: regular array format
        var items = value.map(function (item) { return serializeToToon(item, indent + 1); });
        return "[".concat(items.join(','), "]");
    }
    if (typeof value === 'object') {
        var entries = Object.entries(value);
        if (entries.length === 0) {
            return '{}';
        }
        var result = '';
        var _loop_2 = function (i) {
            var _a = entries[i], key = _a[0], val = _a[1];
            if (Array.isArray(val) && val.length > 0) {
                var firstItem = val[0];
                if (typeof firstItem === 'object' && firstItem !== null && !Array.isArray(firstItem)) {
                    var keys_2 = Object.keys(firstItem);
                    var hasNestedArrays = Object.values(firstItem).some(function (v) { return Array.isArray(v); });
                    var allSameKeys = val.every(function (item) {
                        return typeof item === 'object' &&
                            item !== null &&
                            !Array.isArray(item) &&
                            Object.keys(item).length === keys_2.length &&
                            keys_2.every(function (k) { return k in item; });
                    });
                    // Only use tabular format if all items have same keys AND no nested arrays
                    if (allSameKeys && !hasNestedArrays) {
                        // Tabular format for arrays of objects
                        result += "".concat(indentStr).concat(key, "[").concat(val.length, "]{").concat(keys_2.join(','), "}:\n");
                        var _loop_3 = function (item) {
                            var row = keys_2.map(function (k) {
                                var v = item[k];
                                if (v === null)
                                    return 'null';
                                if (typeof v === 'string')
                                    return v;
                                return String(v);
                            }).join(',');
                            result += "".concat(indentStr, "  ").concat(row, "\n");
                        };
                        for (var _b = 0, val_1 = val; _b < val_1.length; _b++) {
                            var item = val_1[_b];
                            _loop_3(item);
                        }
                        // Remove trailing newline if this is the last item
                        if (i === entries.length - 1) {
                            result = result.trimEnd();
                        }
                        return "continue";
                    }
                }
            }
            // Regular key-value pair
            if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
                // Nested object - add newline and indent
                result += "".concat(indentStr).concat(key, ":\n");
                var nested = serializeToToon(val, indent + 1);
                // Split by lines and add proper indentation (2 spaces for nested level)
                var lines = nested.split('\n');
                var nestedIndent_1 = indentStr + '  ';
                result += lines.map(function (line) {
                    // Remove any existing indentation from the line and add our nested indent
                    var trimmed = line.trimStart();
                    return nestedIndent_1 + trimmed;
                }).join('\n');
            }
            else {
                result += "".concat(indentStr).concat(key, ": ").concat(serializeToToon(val, indent));
            }
            if (i < entries.length - 1) {
                result += '\n';
            }
        };
        for (var i = 0; i < entries.length; i++) {
            _loop_2(i);
        }
        // Remove trailing newline
        return result.trimEnd();
    }
    throw new Error("Unsupported value type: ".concat(typeof value));
}
/**
 * Parses a Toon format string to JavaScript value
 */
function parseFromToon(toon) {
    var lines = toon.split('\n').map(function (line) { return line.trimEnd(); });
    var lineIndex = 0;
    function parsePrimitiveValue(val) {
        val = val.trim();
        if (val === 'null')
            return null;
        if (val === 'true')
            return true;
        if (val === 'false')
            return false;
        // Try to parse as number
        if (/^-?\d+(\.\d+)?$/.test(val)) {
            return Number(val);
        }
        // Otherwise it's a string
        return val;
    }
    function getIndentLevel(line) {
        var indent = 0;
        for (var i = 0; i < line.length; i++) {
            if (line[i] === ' ') {
                indent++;
            }
            else {
                break;
            }
        }
        return indent;
    }
    // Parse the entire document
    var result = {};
    while (lineIndex < lines.length) {
        var line = lines[lineIndex];
        if (!line.trim()) {
            lineIndex++;
            continue;
        }
        // Check for array format: name[count]{keys}:
        var arrayMatch = line.match(/^(\w+)\[(\d+)\]\{([^}]+)\}:$/);
        if (arrayMatch) {
            var name_1 = arrayMatch[1], countStr = arrayMatch[2], keysStr = arrayMatch[3];
            var count = parseInt(countStr, 10);
            var keys = keysStr.split(',').map(function (k) { return k.trim(); });
            var items = [];
            lineIndex++;
            for (var i = 0; i < count; i++) {
                if (lineIndex >= lines.length) {
                    throw new Error("Expected ".concat(count, " rows but got ").concat(i));
                }
                var rowLine = lines[lineIndex].trim();
                var values = rowLine.split(',');
                if (values.length !== keys.length) {
                    throw new Error("Row ".concat(i + 1, " has ").concat(values.length, " values but expected ").concat(keys.length));
                }
                var item = {};
                for (var j = 0; j < keys.length; j++) {
                    var val = values[j].trim();
                    item[keys[j]] = parsePrimitiveValue(val);
                }
                items.push(item);
                lineIndex++;
            }
            result[name_1] = items;
            continue;
        }
        // Check for object key: value format
        if (line.includes(':')) {
            var colonIndex = line.indexOf(':');
            var key = line.substring(0, colonIndex).trim();
            var valuePart = line.substring(colonIndex + 1).trim();
            var currentIndent = getIndentLevel(line);
            // Check if next line is indented (nested object or array)
            if (lineIndex + 1 < lines.length) {
                var nextLine = lines[lineIndex + 1];
                var nextIndent = getIndentLevel(nextLine);
                if (nextIndent > currentIndent) {
                    // Check if it's an array format
                    var nextArrayMatch = nextLine.match(/^(\w+)\[(\d+)\]\{([^}]+)\}:$/);
                    if (nextArrayMatch) {
                        // This is a nested array
                        lineIndex++;
                        var arrayName = nextArrayMatch[1], countStr = nextArrayMatch[2], keysStr = nextArrayMatch[3];
                        var count = parseInt(countStr, 10);
                        var keys = keysStr.split(',').map(function (k) { return k.trim(); });
                        var items = [];
                        lineIndex++;
                        for (var i = 0; i < count; i++) {
                            if (lineIndex >= lines.length) {
                                throw new Error("Expected ".concat(count, " rows but got ").concat(i));
                            }
                            var rowLine = lines[lineIndex].trim();
                            var values = rowLine.split(',');
                            if (values.length !== keys.length) {
                                throw new Error("Row ".concat(i + 1, " has ").concat(values.length, " values but expected ").concat(keys.length));
                            }
                            var item = {};
                            for (var j = 0; j < keys.length; j++) {
                                var val = values[j].trim();
                                item[keys[j]] = parsePrimitiveValue(val);
                            }
                            items.push(item);
                            lineIndex++;
                        }
                        result[key] = items;
                        continue;
                    }
                    // Nested object
                    lineIndex++;
                    var nestedObj = {};
                    while (lineIndex < lines.length) {
                        var currentLine = lines[lineIndex];
                        var currentIndentLevel = getIndentLevel(currentLine);
                        if (currentIndentLevel <= currentIndent) {
                            break;
                        }
                        if (currentLine.includes(':')) {
                            var colonIdx = currentLine.indexOf(':');
                            var nestedKey = currentLine.substring(0, colonIdx).trim();
                            var nestedValuePart = currentLine.substring(colonIdx + 1).trim();
                            // Check if there's a nested object after this
                            if (lineIndex + 1 < lines.length) {
                                var nextLineIndent = getIndentLevel(lines[lineIndex + 1]);
                                if (nextLineIndent > currentIndentLevel) {
                                    // This is a nested object, parse it recursively
                                    lineIndex++;
                                    var deeperObj = {};
                                    while (lineIndex < lines.length) {
                                        var deeperLine = lines[lineIndex];
                                        var deeperIndent = getIndentLevel(deeperLine);
                                        if (deeperIndent <= currentIndentLevel) {
                                            break;
                                        }
                                        if (deeperLine.includes(':')) {
                                            var deeperColonIdx = deeperLine.indexOf(':');
                                            var deeperKey = deeperLine.substring(0, deeperColonIdx).trim();
                                            var deeperValuePart = deeperLine.substring(deeperColonIdx + 1).trim();
                                            deeperObj[deeperKey] = parsePrimitiveValue(deeperValuePart);
                                        }
                                        lineIndex++;
                                    }
                                    nestedObj[nestedKey] = deeperObj;
                                    continue;
                                }
                            }
                            nestedObj[nestedKey] = parsePrimitiveValue(nestedValuePart);
                        }
                        lineIndex++;
                    }
                    result[key] = nestedObj;
                    continue;
                }
            }
            // Check if value is an empty array string
            if (valuePart.trim() === '[]') {
                result[key] = [];
                lineIndex++;
                continue;
            }
            // Simple key-value pair
            result[key] = parsePrimitiveValue(valuePart);
            lineIndex++;
            continue;
        }
        lineIndex++;
    }
    return result;
}
