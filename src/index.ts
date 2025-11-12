/**
 * Converts JSON (string or object) to Toon format
 * @param json - JSON string or JavaScript object
 * @returns Toon format string
 * @throws Error if input is invalid
 */
export function jsonToToon(json: string | object): string {
  let obj: any;
  
  if (typeof json === 'string') {
    try {
      obj = JSON.parse(json);
    } catch (e) {
      throw new Error(`Invalid JSON string: ${e instanceof Error ? e.message : String(e)}`);
    }
  } else {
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
export function toonToJson(toon: string): string {
  try {
    const parsed = parseFromToon(toon);
    return JSON.stringify(parsed);
  } catch (e) {
    throw new Error(`Invalid Toon format: ${e instanceof Error ? e.message : String(e)}`);
  }
}

/**
 * Serializes a JavaScript value to Toon format
 */
function serializeToToon(value: any, indent: number = 0): string {
  const indentStr = '  '.repeat(indent);
  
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
    const firstItem = value[0];
    if (typeof firstItem === 'object' && firstItem !== null && !Array.isArray(firstItem)) {
      const keys = Object.keys(firstItem);
      const hasNestedArrays = Object.values(firstItem).some(v => Array.isArray(v));
      const allSameKeys = value.every(item => 
        typeof item === 'object' && 
        item !== null && 
        !Array.isArray(item) &&
        Object.keys(item).length === keys.length &&
        keys.every(key => key in item)
      );
      
      // Only use tabular format if all items have same keys AND no nested arrays
      if (allSameKeys && !hasNestedArrays) {
        // Tabular format: name[count]{keys}:
        let result = `[${value.length}]{${keys.join(',')}}:\n`;
        
        // Add rows
        for (const item of value) {
          const row = keys.map(key => {
            const val = item[key];
            if (val === null) return 'null';
            if (typeof val === 'string') return val;
            return String(val);
          }).join(',');
          result += `${indentStr}  ${row}\n`;
        }
        
        return result.trimEnd();
      }
    }
    
    // Fallback: regular array format
    const items = value.map(item => serializeToToon(item, indent + 1));
    return `[${items.join(',')}]`;
  }
  
  if (typeof value === 'object') {
    const entries = Object.entries(value);
    if (entries.length === 0) {
      return '{}';
    }
    
    let result = '';
    for (let i = 0; i < entries.length; i++) {
      const [key, val] = entries[i];
      
      if (Array.isArray(val) && val.length > 0) {
        const firstItem = val[0];
        if (typeof firstItem === 'object' && firstItem !== null && !Array.isArray(firstItem)) {
          const keys = Object.keys(firstItem);
          const hasNestedArrays = Object.values(firstItem).some(v => Array.isArray(v));
          const allSameKeys = val.every(item => 
            typeof item === 'object' && 
            item !== null && 
            !Array.isArray(item) &&
            Object.keys(item).length === keys.length &&
            keys.every(k => k in item)
          );
          
          // Only use tabular format if all items have same keys AND no nested arrays
          if (allSameKeys && !hasNestedArrays) {
            // Tabular format for arrays of objects
            result += `${indentStr}${key}[${val.length}]{${keys.join(',')}}:\n`;
            for (const item of val) {
              const row = keys.map(k => {
                const v = item[k];
                if (v === null) return 'null';
                if (typeof v === 'string') return v;
                return String(v);
              }).join(',');
              result += `${indentStr}  ${row}\n`;
            }
            // Remove trailing newline if this is the last item
            if (i === entries.length - 1) {
              result = result.trimEnd();
            }
            continue;
          }
        }
      }
      
      // Regular key-value pair
      if (typeof val === 'object' && val !== null && !Array.isArray(val)) {
        // Nested object - add newline and indent
        result += `${indentStr}${key}:\n`;
        const nested = serializeToToon(val, indent + 1);
        // Split by lines and add proper indentation (2 spaces for nested level)
        const lines = nested.split('\n');
        const nestedIndent = indentStr + '  ';
        result += lines.map(line => {
          // Remove any existing indentation from the line and add our nested indent
          const trimmed = line.trimStart();
          return nestedIndent + trimmed;
        }).join('\n');
      } else {
        result += `${indentStr}${key}: ${serializeToToon(val, indent)}`;
      }
      
      if (i < entries.length - 1) {
        result += '\n';
      }
    }
    
    // Remove trailing newline
    return result.trimEnd();
  }
  
  throw new Error(`Unsupported value type: ${typeof value}`);
}

/**
 * Parses a Toon format string to JavaScript value
 */
function parseFromToon(toon: string): any {
  const lines = toon.split('\n').map(line => line.trimEnd());
  let lineIndex = 0;
  
  function parsePrimitiveValue(val: string): any {
    val = val.trim();
    
    if (val === 'null') return null;
    if (val === 'true') return true;
    if (val === 'false') return false;
    
    // Try to parse as number
    if (/^-?\d+(\.\d+)?$/.test(val)) {
      return Number(val);
    }
    
    // Otherwise it's a string
    return val;
  }
  
  function getIndentLevel(line: string): number {
    let indent = 0;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === ' ') {
        indent++;
      } else {
        break;
      }
    }
    return indent;
  }
  
  // Parse the entire document
  const result: any = {};
  
  while (lineIndex < lines.length) {
    const line = lines[lineIndex];
    if (!line.trim()) {
      lineIndex++;
      continue;
    }
    
    // Check for array format: name[count]{keys}:
    const arrayMatch = line.match(/^(\w+)\[(\d+)\]\{([^}]+)\}:$/);
    if (arrayMatch) {
      const [, name, countStr, keysStr] = arrayMatch;
      const count = parseInt(countStr, 10);
      const keys = keysStr.split(',').map(k => k.trim());
      const items: any[] = [];
      
      lineIndex++;
      
      for (let i = 0; i < count; i++) {
        if (lineIndex >= lines.length) {
          throw new Error(`Expected ${count} rows but got ${i}`);
        }
        
        const rowLine = lines[lineIndex].trim();
        const values = rowLine.split(',');
        
        if (values.length !== keys.length) {
          throw new Error(`Row ${i + 1} has ${values.length} values but expected ${keys.length}`);
        }
        
        const item: any = {};
        for (let j = 0; j < keys.length; j++) {
          const val = values[j].trim();
          item[keys[j]] = parsePrimitiveValue(val);
        }
        
        items.push(item);
        lineIndex++;
      }
      
      result[name] = items;
      continue;
    }
    
    // Check for object key: value format
    if (line.includes(':')) {
      const colonIndex = line.indexOf(':');
      const key = line.substring(0, colonIndex).trim();
      const valuePart = line.substring(colonIndex + 1).trim();
      const currentIndent = getIndentLevel(line);
      
      // Check if next line is indented (nested object or array)
      if (lineIndex + 1 < lines.length) {
        const nextLine = lines[lineIndex + 1];
        const nextIndent = getIndentLevel(nextLine);
        
        if (nextIndent > currentIndent) {
          // Check if it's an array format
          const nextArrayMatch = nextLine.match(/^(\w+)\[(\d+)\]\{([^}]+)\}:$/);
          if (nextArrayMatch) {
            // This is a nested array
            lineIndex++;
            const [, arrayName, countStr, keysStr] = nextArrayMatch;
            const count = parseInt(countStr, 10);
            const keys = keysStr.split(',').map(k => k.trim());
            const items: any[] = [];
            
            lineIndex++;
            
            for (let i = 0; i < count; i++) {
              if (lineIndex >= lines.length) {
                throw new Error(`Expected ${count} rows but got ${i}`);
              }
              
              const rowLine = lines[lineIndex].trim();
              const values = rowLine.split(',');
              
              if (values.length !== keys.length) {
                throw new Error(`Row ${i + 1} has ${values.length} values but expected ${keys.length}`);
              }
              
              const item: any = {};
              for (let j = 0; j < keys.length; j++) {
                const val = values[j].trim();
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
          const nestedObj: any = {};
          
          while (lineIndex < lines.length) {
            const currentLine = lines[lineIndex];
            const currentIndentLevel = getIndentLevel(currentLine);
            
            if (currentIndentLevel <= currentIndent) {
              break;
            }
            
            if (currentLine.includes(':')) {
              const colonIdx = currentLine.indexOf(':');
              const nestedKey = currentLine.substring(0, colonIdx).trim();
              const nestedValuePart = currentLine.substring(colonIdx + 1).trim();
              
              // Check if there's a nested object after this
              if (lineIndex + 1 < lines.length) {
                const nextLineIndent = getIndentLevel(lines[lineIndex + 1]);
                if (nextLineIndent > currentIndentLevel) {
                  // This is a nested object, parse it recursively
                  lineIndex++;
                  const deeperObj: any = {};
                  
                  while (lineIndex < lines.length) {
                    const deeperLine = lines[lineIndex];
                    const deeperIndent = getIndentLevel(deeperLine);
                    
                    if (deeperIndent <= currentIndentLevel) {
                      break;
                    }
                    
                    if (deeperLine.includes(':')) {
                      const deeperColonIdx = deeperLine.indexOf(':');
                      const deeperKey = deeperLine.substring(0, deeperColonIdx).trim();
                      const deeperValuePart = deeperLine.substring(deeperColonIdx + 1).trim();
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
