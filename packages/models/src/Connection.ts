import mongoose from "mongoose";
import { registerModel } from "./registerModel";

/**
 * A data source the user connected. The connection details are encrypted.
 *
 * SQL databases (PostgreSQL):
 *   - scope          → which schemas ("db") and tables ("collections") the AI may use
 *   - schemaCache    → tables, columns and joins, given to the AI with each question
 *   - redactedFields → columns hidden from the AI, per "schema.table"
 *
 * Google Sheets:
 *   - sheetsCache    → spreadsheet title and tabs, refreshed on demand
 */

const fieldSchema = new mongoose.Schema(
  {
    path: { type: String, required: true },
    types: [String],
    pct: { type: Number, default: 0 }, // always 100 for SQL columns
    sample: { type: String },          // short example value (never for redacted fields)
  },
  { _id: false }
);

const collectionSchemaSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    count: { type: Number, default: 0 },
    fields: [fieldSchema],
    foreignKeys: [String],
  },
  { _id: false }
);

const sheetTabSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    rows: { type: Number, default: 0 },
    cols: { type: Number, default: 0 },
    headers: { type: [String], default: [] },
  },
  { _id: false }
);

const sheetsCacheSchema = new mongoose.Schema(
  {
    title: { type: String },
    tabs: { type: [sheetTabSchema], default: [] },
    fetchedAt: { type: Date },
  },
  { _id: false }
);

const connectionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ["postgresql", "sheets"],
    required: true
  },
  config: {
    type: String,
    required: true
  },
  // Empty scope = every table
  scope: [
    {
      _id: false,
      db: { type: String, required: true },
      // ["*"] means all tables in the schema
      collections: { type: [String], default: ["*"] },
    },
  ],
  schemaCache: {
    scannedAt: { type: Date },
    dbs: [
      {
        _id: false,
        name: { type: String, required: true },
        collections: [collectionSchemaSchema],
      },
    ],
  },
  // { "public.users": ["password"] }
  redactedFields: { type: mongoose.Schema.Types.Mixed, default: {} },
  // Bumped whenever redactedFields changes, so cached digests can be invalidated.
  redactionsVersion: { type: Number, default: 0 },
  // System bridges (the shared demo sample) are read-only for the user.
  isSystem: { type: Boolean, default: false },
  sheetsCache: { type: sheetsCacheSchema, default: null },
  suggestions: { type: [String], default: [] },
  metadata: {
    lastSynced: { type: Date },
    status: { type: String, default: "active" }, // "scanning" | "active" | "error"
    lastError: { type: String },
    lastUsedAt: { type: Date },
    sourceInfo: { type: Object }
  },
  createdAt: { type: Date, default: Date.now }
});

// Ensure a user doesn't have duplicate connection names
connectionSchema.index({ userId: 1, name: 1 }, { unique: true });
// Bridge list, newest first
connectionSchema.index({ userId: 1, createdAt: -1 });

export const Connection = registerModel("Connection", () => mongoose.model("Connection", connectionSchema));
