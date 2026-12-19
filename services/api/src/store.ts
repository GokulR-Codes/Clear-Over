import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ConditionalCheckFailedException, DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  BatchWriteCommand,
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
} from '@aws-sdk/lib-dynamodb';
import { setTimeout as delay } from 'node:timers/promises';
import type { Alert, SavedPlan } from '@cleanair/contracts';
import type { Day } from '@cleanair/forecast';
import { epochSeconds } from './time';

type Key = { PK: string; SK: string };
export type Item = Key & {
  payload?: string;
  ttl?: number;
  version?: number;
  days?: Day[];
  saved?: SavedPlan & { day: Day };
  alert?: Alert;
};
type QueryOptions = { limit?: number; desc?: boolean };
type PutOptions = { ifNotExists?: boolean };

export interface Store {
  get(pk: string, sk: string): Promise<Item | undefined>;
  put(item: Item, options?: PutOptions): Promise<boolean>;
  putIfVersion(item: Item, expectedVersion: number | null): Promise<boolean>;
  queryPrefix(pk: string, prefix: string, options?: QueryOptions): Promise<Item[]>;
  delete(pk: string, sk: string): Promise<void>;
  deleteMany(keys: Key[]): Promise<void>;
}
const live = (item: Item) => item.ttl === undefined || item.ttl > epochSeconds();

export class MemoryStore implements Store {
  private readonly items = new Map<string, Item>();
  private key(pk: string, sk: string) {
    return pk + '\0' + sk;
  }

  async get(pk: string, sk: string) {
    const row = this.items.get(this.key(pk, sk));
    return row && live(row) ? structuredClone(row) : undefined;
  }
  async put(item: Item, { ifNotExists }: PutOptions = {}) {
    const key = this.key(item.PK, item.SK);
    if (ifNotExists && this.items.has(key)) return false;
    this.items.set(key, structuredClone(item));
    return true;
  }
  async putIfVersion(item: Item, expectedVersion: number | null) {
    const old = this.items.get(this.key(item.PK, item.SK));
    if (expectedVersion === null ? old !== undefined && live(old) : old?.version !== expectedVersion)
      return false;
    return this.put(item);
  }
  async queryPrefix(pk: string, prefix: string, { limit, desc }: QueryOptions = {}) {
    const items = [...this.items.values()].filter((i) => i.PK === pk && i.SK.startsWith(prefix) && live(i));
    items.sort((a, b) => (a.SK < b.SK ? -1 : 1) * (desc ? -1 : 1));
    return structuredClone(items.slice(0, limit));
  }
  async delete(pk: string, sk: string) {
    this.items.delete(this.key(pk, sk));
  }
  async deleteMany(keys: Key[]) {
    for (const { PK, SK } of keys) await this.delete(PK, SK);
  }
}

export class DynamoStore implements Store {
  private readonly db = DynamoDBDocumentClient.from(new DynamoDBClient({}), {
    marshallOptions: { removeUndefinedValues: true },
  });
  constructor(private readonly table: string) {}

  async get(PK: string, SK: string) {
    const { Item } = await this.db.send(
      new GetCommand({
        TableName: this.table,
        Key: { PK, SK },
        ConsistentRead: true,
      }),
    );
    const row = Item as Item | undefined;
    return row && live(row) ? row : undefined;
  }

  private async write(item: Item, condition?: string, version?: number, checkExpiry = false) {
    try {
      await this.db.send(
        new PutCommand({
          TableName: this.table,
          Item: item,
          ConditionExpression: condition,
          ExpressionAttributeNames: version === undefined ? undefined : { '#v': 'version' },
          ExpressionAttributeValues: checkExpiry
            ? { ':now': epochSeconds() }
            : version === undefined
              ? undefined
              : { ':v': version },
        }),
      );
      return true;
    } catch (error) {
      if (error instanceof ConditionalCheckFailedException) return false;
      throw error;
    }
  }
  put(item: Item, { ifNotExists }: PutOptions = {}) {
    return this.write(item, ifNotExists ? 'attribute_not_exists(PK)' : undefined);
  }
  putIfVersion(item: Item, expectedVersion: number | null) {
    return expectedVersion === null
      ? this.put(item, { ifNotExists: true })
      : this.write(item, '#v = :v', expectedVersion);
  }

  async queryPrefix(pk: string, prefix: string, { limit, desc }: QueryOptions = {}) {
    const items: Item[] = [];
    let cursor: Key | undefined;
    do {
      const page = await this.db.send(
        new QueryCommand({
          TableName: this.table,
          ConsistentRead: true,
          KeyConditionExpression: 'PK = :pk AND begins_with(SK, :prefix)',
          ExpressionAttributeValues: { ':pk': pk, ':prefix': prefix },
          Limit: limit === undefined ? undefined : limit - items.length,
          ScanIndexForward: !desc,
          ExclusiveStartKey: cursor,
        }),
      );
      items.push(...((page.Items ?? []) as Item[]).filter(live));
      cursor = page.LastEvaluatedKey as Key | undefined;
    } while (cursor && (limit === undefined || items.length < limit));
    return items;
  }

  async delete(PK: string, SK: string) {
    await this.db.send(new DeleteCommand({ TableName: this.table, Key: { PK, SK } }));
  }
  async deleteMany(keys: Key[]) {
    for (let i = 0; i < keys.length; i += 25) {
      let pending = keys.slice(i, i + 25).map(({ PK, SK }) => ({ DeleteRequest: { Key: { PK, SK } } }));
      for (let retry = 0; pending.length; retry++) {
        if (retry === 5) throw new Error('Batch delete exhausted retries');
        if (retry) await delay(50 * 2 ** retry);
        const result = await this.db.send(new BatchWriteCommand({ RequestItems: { [this.table]: pending } }));
        pending = (result.UnprocessedItems?.[this.table] ?? []) as typeof pending;
      }
    }
  }
}

// Keep local shared links across dev-server restarts. Only generated plan IDs become filenames.
class LocalStore extends MemoryStore {
  private readonly dir = join(process.cwd(), '.local', 'plans');
  private path(pk: string, sk: string) {
    return sk === 'PLAN' && /^PLAN#[a-zA-Z0-9]{10}$/.test(pk) ? join(this.dir, pk.slice(5) + '.json') : null;
  }
  override async put(item: Item, options: PutOptions = {}) {
    const path = this.path(item.PK, item.SK);
    if (!path) return super.put(item, options);
    mkdirSync(this.dir, { recursive: true });
    try {
      writeFileSync(path, JSON.stringify(item), { flag: options.ifNotExists ? 'wx' : 'w' });
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') return false;
      throw error;
    }
  }
  override async get(pk: string, sk: string) {
    const path = this.path(pk, sk);
    if (!path) return super.get(pk, sk);
    if (!existsSync(path)) return;
    const item = JSON.parse(readFileSync(path, 'utf8')) as Item;
    return live(item) ? item : undefined;
  }
}
export const store: Store =
  process.env.STORE === 'local'
    ? new LocalStore()
    : process.env.STORE === 'memory'
      ? new MemoryStore()
      : new DynamoStore(process.env.TABLE_NAME ?? '');
