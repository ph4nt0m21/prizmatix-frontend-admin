import React, { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import styles from "./audience.module.scss";
import { GetPlatformCampaignsAPI } from "../../services/allApis";
import useAudienceOrganisations from "./useAudienceOrganisations";
import { LoadState, Pager, StatusChip } from "./AudienceComponents";
import {
  CAMPAIGN_STATUSES,
  CAMPAIGN_STATUS_LABEL,
  errorMessage,
  formatDateTime,
  formatNumber,
  formatRate,
  toPage,
} from "./audienceUtil";

const PAGE_SIZE = 25;

const whenLabel = (c) => {
  if (c.sentAt) return { label: "Sent", at: c.sentAt };
  if (c.scheduledAt) return { label: "Scheduled for", at: c.scheduledAt };
  return { label: "Created", at: c.createdAt };
};

/** Super admin: every organiser's campaigns, read-only. */
const CampaignMonitorPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const organizationId = searchParams.get("organizationId") || "";
  const status = searchParams.get("status") || "";
  const search = searchParams.get("search") || "";
  const page = Number(searchParams.get("page") || 0);

  const { organisations } = useAudienceOrganisations();
  const [searchText, setSearchText] = useState(search);
  const [data, setData] = useState({ content: [], page: 0, totalPages: 1, totalElements: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const update = (changes) => {
    const next = { organizationId, status, search, page: 0, ...changes };
    const params = {};
    Object.entries(next).forEach(([k, v]) => {
      if (v !== "" && v !== null && v !== undefined && !(k === "page" && Number(v) === 0)) params[k] = String(v);
    });
    setSearchParams(params);
  };

  // Debounce typing into the URL (and so the request).
  useEffect(() => {
    if (searchText.trim() === search) return undefined;
    const t = setTimeout(() => update({ search: searchText.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchText]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await GetPlatformCampaignsAPI({
          organizationId: organizationId || undefined,
          status: status || undefined,
          search: search || undefined,
          page,
          size: PAGE_SIZE,
        });
        if (!cancelled) setData(toPage(res.data));
      } catch (err) {
        if (!cancelled) setError(errorMessage(err, "Could not load campaigns."));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [organizationId, status, search, page]);

  const open = (c) => navigate(`/audience/campaigns/${c.id}`, { state: { campaign: c } });

  return (
    <>
      <div className={styles.toolbar}>
        <input
          className={styles.search}
          aria-label="Search campaigns"
          placeholder="Search campaign name or subject"
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
        />
        <select
          className={styles.select}
          aria-label="Filter by organisation"
          value={organizationId}
          onChange={(e) => update({ organizationId: e.target.value })}
        >
          <option value="">All organisations</option>
          {organisations.map((o) => (
            <option key={o.organizationId} value={o.organizationId}>
              {o.name}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.pills} role="group" aria-label="Filter by status">
        {["", ...CAMPAIGN_STATUSES].map((s) => (
          <button
            key={s || "ALL"}
            type="button"
            aria-pressed={status === s}
            className={`${styles.pill} ${status === s ? styles.pillActive : ""}`}
            onClick={() => update({ status: s })}
          >
            {s ? CAMPAIGN_STATUS_LABEL[s] : "All"}
          </button>
        ))}
      </div>

      <LoadState isLoading={isLoading} error={error} empty={data.content.length === 0} emptyText="No campaigns match these filters.">
        <div className={styles.tableWrap}>
          <table className={`${styles.table} ${styles.wide}`}>
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Status</th>
                <th>When</th>
                <th className={styles.numeric}>Audience (final / selected)</th>
                <th className={styles.numeric}>Sent / failed</th>
                <th className={styles.numeric}>Open rate</th>
                <th className={styles.numeric}>Click rate</th>
              </tr>
            </thead>
            <tbody>
              {data.content.map((c) => {
                const when = whenLabel(c);
                const snap = c.snapshot;
                return (
                  <tr key={c.id} className={styles.clickableRow} onClick={() => open(c)}>
                    <td>
                      <button
                        type="button"
                        className={styles.inlineLink}
                        onClick={(e) => {
                          e.stopPropagation();
                          open(c);
                        }}
                      >
                        {c.campaignName || `Campaign #${c.id}`}
                      </button>
                      <div className={styles.small}>
                        <Link
                          className={styles.mutedLink}
                          to={`/audience/organisations/${c.organizationId}`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          {c.organizationName || `Organisation #${c.organizationId}`}
                        </Link>
                      </div>
                    </td>
                    <td>
                      <StatusChip status={c.status} label={CAMPAIGN_STATUS_LABEL[c.status]} />
                      {c.status === "BLOCKED" && c.blockedReason && <div className={styles.warn}>{c.blockedReason}</div>}
                    </td>
                    <td className={styles.small}>
                      {when.label} {formatDateTime(when.at)}
                    </td>
                    <td className={styles.numeric}>
                      {snap ? (
                        <>
                          {formatNumber(snap.final)} <span className={styles.small}>/ {formatNumber(snap.selected)}</span>
                        </>
                      ) : (
                        <span className={styles.small}>Not sent yet</span>
                      )}
                    </td>
                    <td className={styles.numeric}>
                      {snap ? (
                        <>
                          {formatNumber(snap.sent)}
                          {Number(snap.failed) > 0 ? <span className={styles.warn}> / {formatNumber(snap.failed)}</span> : <span className={styles.small}> / 0</span>}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className={styles.numeric}>{formatRate(c.stats?.openRate)}</td>
                    <td className={styles.numeric}>{formatRate(c.stats?.clickRate)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <Pager page={data.page} totalPages={data.totalPages} onChange={(p) => update({ page: p })} />
        <p className={`${styles.small} ${styles.footnote}`}>
          {formatNumber(data.totalElements)} campaigns. Final audience = who was still sendable when the campaign went out. Open
          rates are estimates.
        </p>
      </LoadState>
    </>
  );
};

export default CampaignMonitorPage;
