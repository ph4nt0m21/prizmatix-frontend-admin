import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import styles from "./audience.module.scss";
import { GetPlatformAuditAPI } from "../../services/allApis";
import useAudienceOrganisations from "./useAudienceOrganisations";
import { LoadState, Pager } from "./AudienceComponents";
import { errorMessage, formatDateTime, humanise, toPage } from "./audienceUtil";

/** Super admin: audience and campaign audit trail, including platform admins' own lookups. */
const AuditLogPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const organizationId = searchParams.get("organizationId") || "";
  const page = Number(searchParams.get("page") || 0);
  const { organisations } = useAudienceOrganisations();
  const [data, setData] = useState({ content: [], page: 0, totalPages: 1, totalElements: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await GetPlatformAuditAPI({ organizationId: organizationId || undefined, page });
        if (!cancelled) setData(toPage(res.data));
      } catch (err) {
        if (!cancelled) setError(errorMessage(err, "Could not load the audit log."));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [organizationId, page]);

  const setParams = (orgId, nextPage) => {
    const params = {};
    if (orgId) params.organizationId = orgId;
    if (nextPage) params.page = String(nextPage);
    setSearchParams(params);
  };

  return (
    <>
      <p className={styles.sectionHint}>
        Changes to contacts, consent, tags, segments, imports and campaigns, plus every platform admin lookup. Newest first.
      </p>
      <div className={styles.toolbar}>
        <select
          className={styles.select}
          aria-label="Filter by organisation"
          value={organizationId}
          onChange={(e) => setParams(e.target.value, 0)}
        >
          <option value="">All organisations</option>
          {organisations.map((o) => (
            <option key={o.organizationId} value={o.organizationId}>
              {o.name}
            </option>
          ))}
        </select>
      </div>
      <LoadState isLoading={isLoading} error={error} empty={data.content.length === 0} emptyText="No audit entries.">
        <div className={styles.tableWrap}>
          <table className={`${styles.table} ${styles.wide}`}>
            <thead>
              <tr>
                <th>When</th>
                <th>Who</th>
                <th>Action</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {data.content.map((e, i) => (
                <tr key={`${e.at}-${i}`}>
                  <td className={styles.small}>{formatDateTime(e.at)}</td>
                  <td>
                    <div className={styles.strong}>{e.actor || "—"}</div>
                    {e.actorType && <div className={styles.small}>{humanise(e.actorType)}</div>}
                  </td>
                  <td>{humanise(e.action)}</td>
                  <td className={styles.small}>{e.detail || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager page={data.page} totalPages={data.totalPages} onChange={(p) => setParams(organizationId, p)} disabled={isLoading} />
      </LoadState>
    </>
  );
};

export default AuditLogPage;
