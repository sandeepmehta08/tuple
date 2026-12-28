"use client";

import { useCallback, useMemo, useReducer, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  bridgesApi,
  defaultSelection,
  privacyRowsFor,
  selectedCount,
  selectionToScope,
  suggestBridgeName,
  toggleRedaction,
  waitForScan,
  type BridgeDetails,
  type SqlTestResult,
  type RedactionMap,
  type Selection,
} from "@/lib/bridges";
import { qk } from "@/lib/query-keys";
import { connectionError, type ConnectionErrorInfo } from "./connection-errors";

/*
 * The SQL database connect wizard, step by step:
 *   m-url -> m-pick -> m-privacy -> m-name -> m-saving -> m-ready
 * m-privacy is skipped when none of the kept tables have sensitive columns.
 */

export type SqlStep = "m-url" | "m-pick" | "m-privacy" | "m-name" | "m-saving" | "m-ready";

export const SQL_STEPS: SqlStep[] = ["m-url", "m-pick", "m-privacy", "m-name"];
export const SQL_STEP_LABELS = ["Connect", "Choose tables", "Hide sensitive columns", "Name"] as const;

export interface SqlWizardState {
  step: SqlStep;
  url: string;
  testing: boolean;
  error: ConnectionErrorInfo | null;
  test: SqlTestResult | null;
  selection: Selection;
  expanded: string[];
  filter: string;
  hidden: RedactionMap;
  name: string;
  created: BridgeDetails | null;
}

export const initialSqlState: SqlWizardState = {
  step: "m-url",
  url: "",
  testing: false,
  error: null,
  test: null,
  selection: {},
  expanded: [],
  filter: "",
  hidden: {},
  name: "",
  created: null,
};

export type SqlAction =
  | { type: "setUrl"; url: string }
  | { type: "testStart" }
  | { type: "testOk"; result: SqlTestResult }
  | { type: "fail"; error: ConnectionErrorInfo; step?: SqlStep }
  | { type: "go"; step: SqlStep }
  | { type: "toggleDb"; db: string }
  | { type: "toggleCollection"; db: string; coll: string }
  | { type: "toggleExpanded"; db: string }
  | { type: "setFilter"; filter: string }
  | { type: "toggleHidden"; key: string; field: string }
  | { type: "setName"; name: string }
  | { type: "saveStart" }
  | { type: "scanUpdate"; details: BridgeDetails }
  | { type: "saveOk"; details: BridgeDetails }
  | { type: "reset" };

export function sqlReducer(state: SqlWizardState, action: SqlAction): SqlWizardState {
  switch (action.type) {
    case "setUrl":
      return { ...state, url: action.url, error: null };
    case "testStart":
      return { ...state, testing: true, error: null };
    case "testOk": {
      const r = action.result;
      return {
        ...state,
        testing: false,
        test: r,
        selection: defaultSelection(r),
        expanded: r.databases.slice(0, 1).map((d) => d.db),
        hidden: r.sensitive,
        name: state.name || suggestBridgeName(state.url),
        filter: "",
        step: "m-pick",
      };
    }
    case "fail":
      return { ...state, testing: false, error: action.error, step: action.step ?? state.step };
    case "go":
      return { ...state, step: action.step, error: null };
    case "toggleDb": {
      const db = state.test?.databases.find((d) => d.db === action.db);
      if (!db) return state;
      const current = state.selection[db.db] ?? [];
      const allOn = current.length === db.collections.length;
      return {
        ...state,
        selection: { ...state.selection, [db.db]: allOn ? [] : db.collections.map((c) => c.name) },
      };
    }
    case "toggleCollection": {
      const current = state.selection[action.db] ?? [];
      const next = current.includes(action.coll)
        ? current.filter((c) => c !== action.coll)
        : [...current, action.coll];
      return { ...state, selection: { ...state.selection, [action.db]: next } };
    }
    case "toggleExpanded":
      return {
        ...state,
        expanded: state.expanded.includes(action.db)
          ? state.expanded.filter((d) => d !== action.db)
          : [...state.expanded, action.db],
      };
    case "setFilter":
      return { ...state, filter: action.filter };
    case "toggleHidden":
      return { ...state, hidden: toggleRedaction(state.hidden, action.key, action.field) };
    case "setName":
      return { ...state, name: action.name, error: null };
    case "saveStart":
      return { ...state, step: "m-saving", error: null };
    case "scanUpdate":
      return { ...state, created: action.details };
    case "saveOk":
      return { ...state, created: action.details, step: "m-ready" };
    case "reset":
      return initialSqlState;
    default:
      return state;
  }
}

export function useSqlWizard() {
  const [state, dispatch] = useReducer(sqlReducer, initialSqlState);
  const qc = useQueryClient();
  const abortRef = useRef<AbortController | null>(null);

  const scope = useMemo(() => (state.test ? selectionToScope(state.test, state.selection) : []), [state.test, state.selection]);
  const count = selectedCount(state.selection);
  const privacyRows = useMemo(
    () => (state.test ? privacyRowsFor(state.test.sensitive, state.selection) : []),
    [state.test, state.selection],
  );
  const totalCollections = state.test?.databases.reduce((n, d) => n + d.collections.length, 0) ?? 0;

  const runTest = useCallback(async () => {
    const url = state.url.trim();
    if (!url || state.testing) return;
    dispatch({ type: "testStart" });
    try {
      const result = await bridgesApi.testSql(url);
      dispatch({ type: "testOk", result });
    } catch (e) {
      dispatch({ type: "fail", error: connectionError(e, "postgresql") });
    }
  }, [state.url, state.testing]);

  const save = useCallback(async () => {
    if (!state.test) return;
    dispatch({ type: "saveStart" });
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      // Only send redactions for in-scope collections that the probe looked at.
      const redactedFields: RedactionMap = {};
      for (const row of privacyRows) redactedFields[row.key] = state.hidden[row.key] ?? [];
      const { id } = await bridgesApi.create({
        name: state.name.trim() || suggestBridgeName(state.url),
        type: "postgresql",
        config: state.url.trim(),
        scope,
        redactedFields,
      });
      void qc.invalidateQueries({ queryKey: qk.bridges.list });
      const details = await waitForScan(id, (d) => dispatch({ type: "scanUpdate", details: d }), ac.signal);
      void qc.invalidateQueries({ queryKey: qk.bridges.all });
      void qc.invalidateQueries({ queryKey: qk.usage });
      dispatch({ type: "saveOk", details });
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      dispatch({ type: "fail", error: connectionError(e, "postgresql"), step: "m-name" });
    }
  }, [state.test, state.hidden, state.name, state.url, privacyRows, scope, qc]);

  const next = useCallback(() => {
    switch (state.step) {
      case "m-url":
        void runTest();
        break;
      case "m-pick":
        if (count > 0) dispatch({ type: "go", step: privacyRows.length > 0 ? "m-privacy" : "m-name" });
        break;
      case "m-privacy":
        dispatch({ type: "go", step: "m-name" });
        break;
      case "m-name":
        if (state.name.trim()) void save();
        break;
    }
  }, [state.step, state.name, count, privacyRows.length, runTest, save]);

  /** Returns false when Back should leave the wizard (to the source picker). */
  const back = useCallback((): boolean => {
    switch (state.step) {
      case "m-pick":
        dispatch({ type: "go", step: "m-url" });
        return true;
      case "m-privacy":
        dispatch({ type: "go", step: "m-pick" });
        return true;
      case "m-name":
        dispatch({ type: "go", step: privacyRows.length > 0 ? "m-privacy" : "m-pick" });
        return true;
      default:
        return false;
    }
  }, [state.step, privacyRows.length]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    dispatch({ type: "reset" });
  }, []);

  return { state, dispatch, scope, count, privacyRows, totalCollections, runTest, save, next, back, reset };
}

export type SqlWizard = ReturnType<typeof useSqlWizard>;
