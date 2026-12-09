import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./audience.module.scss";
import useAudienceOrganisations from "./useAudienceOrganisations";
import { AccessChip, LoadState } from "./AudienceComponents";
import { formatNumber } from "./audienceUtil";

const SORTS = [
  { value: "contacts", label: "Most contacts" },
  { value: "campaignsSent", label: "Most campaigns sent" },
  { value: "name", label: "Name (A–Z)" },
];

/** Super admin: every organisation's audience at a glance. */
const OrganisationsPage = () => {
  const navigate = useNavigate();
  const { organisations, isLoading, error } = useAudienceOrganisations();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("contacts");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = organisations.filter(
      (o) => !q || String(o.name || "").toLowerCase().includes(q) || String(o.organizationId) === q
    );
    if (sort === "name") return rows;
    return [...rows].sort((a, b) => Number(b[sort] || 0) - Number(a[sort] || 0));
  }, [organisations, query, sort]);

  const open = (org) => navigate(`/audience/organisations/${org.organizationId}`);

  return (
    <>
      <div className={styles.toolbar}>
        <input
          className={styles.search}
          aria-label="Search organisations"
          placeholder="Search organisation name or ID"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select className={styles.select} aria-label="Sort organisations" value={sort} onChange={(e) => setSort(e.target.value)}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <LoadState
        isLoading={isLoading}
        error={error}
        empty={visible.length === 0}
        emptyText={query ? "No organisation matches that search." : "No organisations yet."}
      >
        <div className={styles.tableWrap}>
          <table className={`${styles.table} ${styles.wide}`}>
            <thead>
              <tr>
                <th>Organisation</th>
                <th className={styles.numeric}>Contacts</th>
                <th className={styles.numeric}>Sendable</th>
                <th className={styles.numeric}>Unsubscribed</th>
                <th className={styles.numeric}>Suppressed</th>
                <th className={styles.numeric}>Tags</th>
                <th className={styles.numeric}>Segments</th>
                <th className={styles.numeric}>Rules</th>
                <th className={styles.numeric}>Campaigns sent</th>
                <th>Campaign access</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((o) => (
                <tr key={o.organizationId} className={styles.clickableRow} onClick={() => open(o)}>
                  <td>
                    <button
                      type="button"
                      className={styles.inlineLink}
                      onClick={(e) => {
                        e.stopPropagation();
                        open(o);
                      }}
                    >
                      {o.name || `Organisation #${o.organizationId}`}
                    </button>
                    <div className={styles.small}>ID {o.organizationId}</div>
                  </td>
                  <td className={styles.numeric}>{formatNumber(o.contacts)}</td>
                  <td className={styles.numeric}>{formatNumber(o.sendable)}</td>
                  <td className={styles.numeric}>{formatNumber(o.unsubscribed)}</td>
                  <td className={styles.numeric}>{formatNumber(o.suppressed)}</td>
                  <td className={styles.numeric}>{formatNumber(o.tags)}</td>
                  <td className={styles.numeric}>{formatNumber(o.segments)}</td>
                  <td className={styles.numeric}>{formatNumber(o.rules)}</td>
                  <td className={styles.numeric}>{formatNumber(o.campaignsSent)}</td>
                  <td>
                    <AccessChip eligible={o.eligible} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={`${styles.small} ${styles.footnote}`}>
          {visible.length} of {organisations.length} organisations. Sendable = may receive a campaign today (subscribed, or a
          paid purchase and never opted out).
        </p>
      </LoadState>
    </>
  );
};

export default OrganisationsPage;
