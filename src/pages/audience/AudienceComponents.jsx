import React from "react";
import styles from "./audience.module.scss";
import { formatNumber, toneFor } from "./audienceUtil";

export const StatusChip = ({ status, label }) => (
  <span className={`${styles.chip} ${styles[`tone_${toneFor(status)}`] || ""}`}>{label || status || "—"}</span>
);

export const AccessChip = ({ eligible }) => (
  <span className={`${styles.chip} ${eligible ? styles.tone_good : ""}`}>
    {eligible ? "Campaigns on" : "Campaigns off"}
  </span>
);

export const Tile = ({ label, value, hint }) => (
  <div className={styles.tile}>
    <div className={styles.tileLabel}>{label}</div>
    <div className={styles.tileValue}>{value}</div>
    {hint && <div className={styles.tileHint}>{hint}</div>}
  </div>
);

/** Simple horizontal bars: one hue, the value and share always written out. */
export const BreakdownBars = ({ data, labels, order, ariaLabel }) => {
  const keys = order ? order.filter((k) => k in (data || {})).concat(Object.keys(data || {}).filter((k) => !order.includes(k))) : Object.keys(data || {});
  const total = keys.reduce((sum, k) => sum + Number(data[k] || 0), 0);
  const max = Math.max(1, ...keys.map((k) => Number(data[k] || 0)));
  if (keys.length === 0) return <p className={styles.muted}>No data.</p>;
  return (
    <div className={styles.bars} role="list" aria-label={ariaLabel}>
      {keys.map((k) => {
        const value = Number(data[k] || 0);
        const share = total ? Math.round((value / total) * 100) : 0;
        return (
          <div key={k} className={styles.barRow} role="listitem" title={`${labels?.[k] || k}: ${formatNumber(value)} (${share}%)`}>
            <span>{labels?.[k] || k}</span>
            <div className={styles.barTrack} aria-hidden="true">
              <div className={styles.barFill} style={{ width: `${value === 0 ? 0 : Math.max(2, (value / max) * 100)}%` }} />
            </div>
            <span className={styles.barValue}>
              {formatNumber(value)}
              <span>{share}%</span>
            </span>
          </div>
        );
      })}
    </div>
  );
};

export const Pager = ({ page, totalPages, onChange, disabled }) => {
  if (!totalPages || totalPages <= 1) return null;
  return (
    <div className={styles.pager}>
      <button type="button" className={styles.secondaryButton} disabled={disabled || page <= 0} onClick={() => onChange(page - 1)}>
        Previous
      </button>
      <span>
        Page {page + 1} of {totalPages}
      </span>
      <button
        type="button"
        className={styles.secondaryButton}
        disabled={disabled || page >= totalPages - 1}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </div>
  );
};

export const LoadState = ({ isLoading, error, empty, emptyText = "Nothing here.", children }) => {
  if (isLoading) return <p className={styles.muted}>Loading…</p>;
  if (error)
    return (
      <p className={styles.errorText} role="alert">
        {error}
      </p>
    );
  if (empty) return <p className={styles.muted}>{emptyText}</p>;
  return children;
};
