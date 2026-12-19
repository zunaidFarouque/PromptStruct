export interface MockTable<T extends Record<string, any>> {
  items: Map<any, T>;
  keyField: string;
  count: () => Promise<number>;
  clear: () => Promise<void>;
  toArray: () => Promise<T[]>;
  get: (key: any) => Promise<T | undefined>;
  add: (item: T) => Promise<any>;
  put: (item: T) => Promise<any>;
  bulkAdd: (list: T[]) => Promise<void>;
  bulkDelete: (keys: any[]) => Promise<void>;
  update: (key: any, updates: Partial<T>) => Promise<number>;
  delete: (key: any) => Promise<void>;
  where: (field: string) => any;
  orderBy: (field: string) => any;
}

export function createMockTable<T extends Record<string, any>>(keyField = 'id'): MockTable<T> {
  const items = new Map<any, T>();

  const table: MockTable<T> = {
    items,
    keyField,
    async count() {
      return items.size;
    },
    async clear() {
      items.clear();
    },
    async toArray() {
      return Array.from(items.values());
    },
    async get(key) {
      return items.get(key);
    },
    async add(item) {
      items.set(item[keyField], item);
      return item[keyField];
    },
    async put(item) {
      items.set(item[keyField], item);
      return item[keyField];
    },
    async bulkAdd(list) {
      for (const item of list) items.set(item[keyField], item);
    },
    async bulkDelete(keys) {
      for (const k of keys) items.delete(k);
    },
    async update(key, updates) {
      const existing = items.get(key);
      if (!existing) return 0;
      items.set(key, { ...existing, ...updates });
      return 1;
    },
    async delete(key) {
      items.delete(key);
    },
    where(field: string) {
      return {
        equals(val: any) {
          const matches = () => Array.from(items.values()).filter(i => i[field] === val);
          return {
            async toArray() {
              return matches();
            },
            reverse() {
              return {
                async sortBy(sortField: string) {
                  return matches().sort((a, b) => (b[sortField] ?? 0) - (a[sortField] ?? 0));
                },
                async toArray() {
                  return matches().reverse();
                },
              };
            },
          };
        },
        anyOf(vals: any[]) {
          const set = new Set(vals);
          return {
            async toArray() {
              return Array.from(items.values()).filter(i => set.has(i[field]));
            },
          };
        },
      };
    },
    orderBy(field: string) {
      return {
        reverse() {
          return {
            async toArray() {
              return Array.from(items.values()).sort((a, b) => (b[field] ?? 0) - (a[field] ?? 0));
            },
          };
        },
        async toArray() {
          return Array.from(items.values()).sort((a, b) => (a[field] ?? 0) - (b[field] ?? 0));
        },
      };
    },
  };

  return table;
}

export function createMockDb() {
  return {
    workspaces: createMockTable('id'),
    folders: createMockTable('id'),
    projects: createMockTable('id'),
    prompts: createMockTable('id'),
    versions: createMockTable('id'),
    runs: createMockTable('id'),
    assets: createMockTable('id'),
    variables: createMockTable('name'),
    promptUIStates: createMockTable('promptId'),
  };
}
