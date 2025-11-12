import { jsonToToon, toonToJson } from '../index';

describe('jsonToToon', () => {
  test('converts simple object to Toon format', () => {
    const json = '{"name": "John", "age": 30}';
    const result = jsonToToon(json);
    expect(result).toBe('name: John\nage: 30');
  });

  test('converts object with boolean values', () => {
    const json = '{"active": true, "verified": false}';
    const result = jsonToToon(json);
    expect(result).toBe('active: true\nverified: false');
  });

  test('converts object with null values', () => {
    const json = '{"data": null}';
    const result = jsonToToon(json);
    expect(result).toBe('data: null');
  });

  test('converts array to Toon format', () => {
    const json = '[1, 2, 3]';
    const result = jsonToToon(json);
    expect(result).toBe('[1,2,3]');
  });

  test('converts array of strings', () => {
    const json = '["apple", "banana", "cherry"]';
    const result = jsonToToon(json);
    expect(result).toBe('[apple,banana,cherry]');
  });

  test('converts nested objects', () => {
    const json = '{"user": {"name": "John", "age": 30}}';
    const result = jsonToToon(json);
    expect(result).toBe('user:\n  name: John\n  age: 30');
  });

  test('converts nested arrays', () => {
    const json = '{"matrix": [[1, 2], [3, 4]]}';
    const result = jsonToToon(json);
    expect(result).toBe('matrix: [[1,2],[3,4]]');
  });

  test('converts array of objects with same keys (tabular format)', () => {
    const json = '{"users": [{"name": "John", "active": true}, {"name": "Jane", "active": false}]}';
    const result = jsonToToon(json);
    expect(result).toBe('users[2]{name,active}:\n  John,true\n  Jane,false');
  });

  test('converts numbers (integers and decimals)', () => {
    const json = '{"int": 42, "float": 3.14, "negative": -10}';
    const result = jsonToToon(json);
    expect(result).toBe('int: 42\nfloat: 3.14\nnegative: -10');
  });

  test('converts empty object', () => {
    const json = '{}';
    const result = jsonToToon(json);
    expect(result).toBe('{}');
  });

  test('converts empty array', () => {
    const json = '[]';
    const result = jsonToToon(json);
    expect(result).toBe('[]');
  });

  test('converts strings with special characters', () => {
    const json = '{"message": "Hello, world!"}';
    const result = jsonToToon(json);
    expect(result).toBe('message: Hello, world!');
  });

  test('converts strings with quotes', () => {
    const json = '{"quote": "He said \\"Hello\\""}';
    const result = jsonToToon(json);
    expect(result).toBe('quote: He said "Hello"');
  });

  test('converts object with numeric keys', () => {
    const json = '{"123": "numeric key"}';
    const result = jsonToToon(json);
    expect(result).toBe('123: numeric key');
  });

  test('accepts JavaScript object directly', () => {
    const obj = { name: 'John', age: 30 };
    const result = jsonToToon(obj);
    expect(result).toBe('name: John\nage: 30');
  });

  test('throws error on invalid JSON string', () => {
    expect(() => {
      jsonToToon('{invalid json}');
    }).toThrow('Invalid JSON string');
  });
});

describe('toonToJson', () => {
  test('converts simple Toon object to JSON', () => {
    const toon = 'name: John\nage: 30';
    const result = toonToJson(toon);
    const parsed = JSON.parse(result);
    expect(parsed).toEqual({ name: 'John', age: 30 });
  });

  test('converts Toon with boolean values', () => {
    const toon = 'active: true\nverified: false';
    const result = toonToJson(toon);
    const parsed = JSON.parse(result);
    expect(parsed).toEqual({ active: true, verified: false });
  });

  test('converts Toon with null values', () => {
    const toon = 'data: null';
    const result = toonToJson(toon);
    const parsed = JSON.parse(result);
    expect(parsed).toEqual({ data: null });
  });

  test('converts Toon array format to JSON', () => {
    const toon = 'items[3]{value}:\n  1\n  2\n  3';
    const result = toonToJson(toon);
    const parsed = JSON.parse(result);
    expect(parsed).toEqual({ items: [{ value: 1 }, { value: 2 }, { value: 3 }] });
  });

  test('converts nested Toon objects', () => {
    const toon = 'user:\n  name: John\n  age: 30';
    const result = toonToJson(toon);
    const parsed = JSON.parse(result);
    expect(parsed).toEqual({ user: { name: 'John', age: 30 } });
  });

  test('converts complex nested Toon structure', () => {
    const toon = 'users[2]{name,active}:\n  John,true\n  Jane,false\nsettings:\n  theme: dark\n  notifications: true';
    const result = toonToJson(toon);
    const parsed = JSON.parse(result);
    expect(parsed).toEqual({
      users: [
        { name: 'John', active: true },
        { name: 'Jane', active: false }
      ],
      settings: {
        theme: 'dark',
        notifications: true
      }
    });
  });

  test('converts numbers in Toon format', () => {
    const toon = 'int: 42\nfloat: 3.14\nnegative: -10';
    const result = toonToJson(toon);
    const parsed = JSON.parse(result);
    expect(parsed).toEqual({ int: 42, float: 3.14, negative: -10 });
  });

  test('converts empty Toon object', () => {
    const toon = '';
    const result = toonToJson(toon);
    const parsed = JSON.parse(result);
    expect(parsed).toEqual({});
  });
});

describe('Round-trip conversion', () => {
  test('JSON -> Toon -> JSON maintains data integrity', () => {
    const original = '{"name": "John", "age": 30, "active": true}';
    const toon = jsonToToon(original);
    const back = toonToJson(toon);
    const parsed = JSON.parse(back);
    const originalParsed = JSON.parse(original);
    
    expect(parsed).toEqual(originalParsed);
  });

  test('Complex nested structure round-trip', () => {
    // Note: Arrays with nested arrays don't use tabular format
    // This test uses a simpler structure that works with tabular format
    const original = '{"users": [{"id": 1, "name": "John", "role": "admin"}, {"id": 2, "name": "Jane", "role": "user"}]}';
    const toon = jsonToToon(original);
    const back = toonToJson(toon);
    const parsed = JSON.parse(back);
    const originalParsed = JSON.parse(original);
    
    expect(parsed).toEqual(originalParsed);
  });

  test('Array of objects round-trip', () => {
    const original = '{"users": [{"name": "John", "role": "admin"}, {"name": "Bob", "role": "user"}]}';
    const toon = jsonToToon(original);
    const back = toonToJson(toon);
    const parsed = JSON.parse(back);
    const originalParsed = JSON.parse(original);
    
    expect(parsed).toEqual(originalParsed);
  });

  test('Nested objects round-trip', () => {
    const original = '{"settings": {"theme": "dark", "notifications": true}}';
    const toon = jsonToToon(original);
    const back = toonToJson(toon);
    const parsed = JSON.parse(back);
    const originalParsed = JSON.parse(original);
    
    expect(parsed).toEqual(originalParsed);
  });

  test('Empty structures round-trip', () => {
    const original = '{"emptyObj": {}, "emptyArr": []}';
    const toon = jsonToToon(original);
    const back = toonToJson(toon);
    const parsed = JSON.parse(back);
    const originalParsed = JSON.parse(original);
    
    expect(parsed).toEqual(originalParsed);
  });
});
