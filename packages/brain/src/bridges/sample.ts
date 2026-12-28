import { Connection } from "@tuple/models";
import { cryptoService } from "../utils/crypto";
import { autoRedactions, stripHiddenSamples, templateSuggestions } from "./scan";
import { readSchema, withSqlClient } from "./sql";

/**
 * The shared "Sample shop" database (SAMPLE_DATABASE_URL). Demo accounts get it
 * automatically and anyone can add it with one click. It is marked isSystem, so
 * users can rename or delete their copy but not change what it shares.
 */

export const SAMPLE_BRIDGE_NAME = "Sample shop (read-only)";

export const sampleUri = () => process.env.SAMPLE_DATABASE_URL?.trim() || null;

/** Starter questions for the shop in sample-data/shop.sql. */
const SHOP_QUESTIONS = [
  "What are the top 5 products by revenue?",
  "How many orders did we get each month?",
  "Which city has the most customers?",
  "Which products are low on stock?",
  "How many orders have each status?",
];
const SHOP_TABLES = ["customers", "products", "orders", "order_items"];

/** Adds the sample database for this user. Returns null when it isn't configured. */
export async function createSampleBridge(userId: string): Promise<any | null> {
  const uri = sampleUri();
  if (!uri) return null;
  const dbs = await withSqlClient(uri, (client) => readSchema(client), { system: true });
  const redactedFields = autoRedactions(dbs);
  const schemaCache = { scannedAt: new Date(), dbs: stripHiddenSamples(dbs, redactedFields) };
  const tables = new Set(dbs.flatMap((d) => d.collections.map((c) => c.name)));
  const isShop = SHOP_TABLES.every((t) => tables.has(t));
  return Connection.create({
    userId,
    name: SAMPLE_BRIDGE_NAME,
    type: "postgresql",
    isSystem: true,
    config: cryptoService.encrypt(uri),
    schemaCache,
    redactedFields,
    suggestions: isShop
      ? SHOP_QUESTIONS
      : templateSuggestions({ _id: "sample", name: SAMPLE_BRIDGE_NAME, type: "postgresql", schemaCache }),
    metadata: { status: "active", lastSynced: schemaCache.scannedAt },
  });
}
