import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FiX } from "react-icons/fi";
import styles from "./audience.module.scss";
import { GetPlatformSyncFailuresAPI, RetryPlatformSyncFailureAPI } from "../../services/allApis";
import useAudienceOrganisations from "./useAudienceOrganisations";
import { LoadState } from "./AudienceComponents";
import { errorMessage, formatDateTime, formatNumber } from "./audienceUtil";

/** Super admin: paid orders whose contact/tag sync failed, with a confirmed retry. */
const SyncFailuresPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const organizationId = searchParams.get("organizationId") || "";
  const { organisations } = useAudienceOrganisations();
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirming, setConfirming] = useState(null);
  const [isRetrying, setIsRetrying] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await GetPlatformSyncFailuresAPI();
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(errorMessage(err, "Could not load sync failures."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const orgName = useCallback(
    (id) => organisations.find((o) => String(o.organizationId) === String(id))?.name || `Organisation #${id}`,
    [organisations]
  );

  const visible = useMemo(
    () => (organizationId ? rows.filter((r) => String(r.organizationId) === organizationId) : rows),
    [rows, organizationId]
  );

  const setOrg = (value) => setSearchParams(value ? { organizationId: value } : {});

  const retry = async () => {
    const row = confirming;
    setIsRetrying(true);
    try {
      await RetryPlatformSyncFailureAPI(row.id);
      toast.success(`Sync queued again for order ${row.orderRef}.`);
      setConfirming(null);
    } catch (err) {
      toast.error(errorMessage(err, "Could not retry this sync."));
    } finally {
      setIsRetrying(false);
      await load();
    }
  };

  return (
    <>
      <p className={styles.sectionHint}>
        Paid orders that could not be turned into a contact or auto-tagged. Retrying re-runs the sync for that order only
        and sends no email.
      </p>
      <div className={styles.toolbar}>
        <select className={styles.select} aria-label="Filter by organisation" value={organizationId} onChange={(e) => setOrg(e.target.value)}>
          <option value="">All organisations</option>
          {organisations.map((o) => (
            <option key={o.organizationId} value={o.organizationId}>
              {o.name}
            </option>
          ))}
        </select>
      </div>

      <LoadState isLoading={isLoading} error={error} empty={visible.length === 0} emptyText="No failed syncs. Everything is up to date.">
        <div className={styles.tableWrap}>
          <table className={`${styles.table} ${styles.wide}`}>
            <thead>
              <tr>
                <th>Order</th>
                <th>Organisation</th>
                <th className={styles.numeric}>Attempts</th>
                <th>Last error</th>
                <th>Last attempt</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => (
                <tr key={r.id}>
                  <td className={styles.strong}>{r.orderRef}</td>
                  <td>
                    <Link className={styles.inlineLink} to={`/audience/organisations/${r.organizationId}`}>
                      {orgName(r.organizationId)}
                    </Link>
                  </td>
                  <td className={styles.numeric}>{formatNumber(r.attempts)}</td>
                  <td>
                    <div className={`${styles.warn} ${styles.mono}`}>{r.lastError || "—"}</div>
                  </td>
                  <td className={styles.small}>{formatDateTime(r.lastAttemptAt)}</td>
                  <td className={styles.numeric}>
                    <button type="button" className={styles.secondaryButton} disabled={isRetrying} onClick={() => setConfirming(r)}>
                      Retry
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </LoadState>

      {confirming && (
        <div className={styles.overlay} onClick={() => !isRetrying && setConfirming(null)}>
          <div className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="sync-retry" onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h4 id="sync-retry">Retry sync for order {confirming.orderRef}?</h4>
              <button type="button" className={styles.iconButton} aria-label="Close" disabled={isRetrying} onClick={() => setConfirming(null)}>
                <FiX />
              </button>
            </div>
            <p className={styles.bodyText}>
              This re-runs the audience sync for this order in {orgName(confirming.organizationId)}: it can create or update
              the buyer's contact, apply auto-tag rules and record the checkout choice the buyer made on this order. It sends
              no email and cannot unsuppress anyone. The retry is recorded in the audit log.
            </p>
            <p className={styles.small}>
              Attempts so far: {formatNumber(confirming.attempts)}. Last error: {confirming.lastError || "—"}
            </p>
            <div className={styles.modalActions}>
              <button type="button" className={styles.secondaryButton} disabled={isRetrying} onClick={() => setConfirming(null)}>
                Cancel
              </button>
              <button type="button" className={styles.primaryButton} disabled={isRetrying} onClick={retry}>
                {isRetrying ? "Retrying…" : "Retry sync"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SyncFailuresPage;
