/*
 * Categorical chart palette. The order passes a CVD separation check
 * (dataviz validate_palette.js, light mode); keep it. Assign in order, never cycle:
 * past five slices a pie folds into "Other".
 */
export const CHART_PALETTE = ["#c23c0c", "#3b82c4", "#c98a10", "#7a5bb5", "#4f9d69"] as const;

/** Single-series charts. */
export const CHART_PRIMARY = CHART_PALETTE[0];
/** The folded "Other" slice. */
export const CHART_OTHER = "#9ba6ae";

export const CHART_GRID = "#e9edf0";
export const CHART_AXIS = "#d9dee2";
export const CHART_TEXT = "#56606a";
export const CHART_TEXT_STRONG = "#12161a";
export const CHART_SURFACE = "#ffffff";
