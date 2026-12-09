import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";
import styles from "./audience.module.scss";
import { GetPlatformAudienceOverviewAPI } from "../../services/allApis";
import { AccessChip, BreakdownBars, LoadState, StatusChip, Tile } from "./AudienceComponents";
import {
  ELIGIBILITY_REASON_LABEL,
  IMPORT_STATUS_LABEL,
  MARKETING_STATUS_LABEL,
  SOURCE_LABEL,
  describeSegment,
  errorMessage,
  formatDate,
  formatDateTime,
  formatNumber,
} from "./audienceUtil";

const STATUS_ORDER = ["SUBSCRIBED", "NOT_ESTABLISHED", "UNSUBSCRIBED", "SUPPRESSED"];
const SOURCE_ORDER = ["PURCHASE", "COMPLIMENTARY", "IMPORT", "MANUAL", "CUSTOMER"];

const ruleTrigger = (rule) => {
  if (rule.triggerType === "LOCATION") return `Bought for an event in ${rule.locationCity || "—"}`;
  const event = rule.eventName || (rule.eventId ? `Event #${rule.eventId}` : "—");
  const ticket = rule.ticketStructureName || (rule.ticketStructureId ? `ticket type #${rule.ticketStructureId}` : null);
  return `Bought ${ticket ? `${ticket} for ` : ""}${event}`;
};

const importResult = (result) => {
  if (!result) return "—";
  return [
    `${formatNumber(result.created)} created`,
    `${formatNumber(result.updated)} updated`,
    `${formatNumber(result.unchanged)} unchanged`,
    `${formatNumber(result.skipped)} skipped`,
    `${formatNumber(result.errors)} errors`,
  ].join(" · ");
};

/** Super admin: one organisation's audience, read-only. */
const OrganisationAudiencePage = () => {
  const { organizationId } = useParams();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await GetPlatformAudienceOverviewAPI(organizationId);
      setData(res.data);
    } catch (err) {
      setError(
        err?.response?.status === 404 ? "No organisation with that ID." : errorMessage(err, "Could not load this organisation's audience.")
      );
    } finally {
      setIsLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    load();
  }, [load]);

  const tagsById = useMemo(() => Object.fromEntries((data?.tags || []).map((t) => [t.id, t])), [data]);

  const eligibility = data?.eligibility;
  const sync = data?.sync || {};

  return (
    <>
      <Link to="/audience/organisations" className={styles.backLink}>
        <FiArrowLeft aria-hidden="true" /> All organisations
      </Link>
      <LoadState isLoading={isLoading} error={error}>
        {data && (
          <>
            <div className={styles.header}>
              <div>
                <h2 className={styles.title}>{data.name || `Organisation #${data.organizationId}`}</h2>
                <p className={styles.subtitle}>Organisation ID {data.organizationId}</p>
              </div>
              <div className={styles.formActions}>
                <Link className={styles.secondaryButton} to={`/audience/campaigns?organizationId=${data.organizationId}`}>
                  Campaigns
                </Link>
                <Link className={styles.secondaryButton} to={`/audience/contact-lookup?organizationId=${data.organizationId}`}>
                  Investigate a contact
                </Link>
                <Link className={styles.secondaryButton} to={`/audience/audit?organizationId=${data.organizationId}`}>
                  Audit log
                </Link>
              </div>
            </div>

            <div className={styles.tiles}>
              <Tile label="Contacts" value={formatNumber(data.totals?.contacts)} />
              <Tile label="Sendable" value={formatNumber(data.totals?.sendable)} hint="May receive a campaign today" />
              <Tile label="Archived" value={formatNumber(data.totals?.archived)} />
              <Tile label="Tags" value={formatNumber(data.tags?.length)} />
              <Tile label="Segments" value={formatNumber(data.segments?.length)} />
              <Tile label="Auto-tag rules" value={formatNumber(data.rules?.length)} />
            </div>

            <div className={styles.grid3}>
              <section className={styles.section}>
                <h3 className={styles.sectionTitle}>Campaign access</h3>
                <p className={styles.sectionHint}>Available while the organisation has a live event and for one month after it ends.</p>
                {eligibility ? (
                  <dl className={styles.kv}>
                    <dt>Access</dt>
                    <dd>
                      <AccessChip eligible={eligibility.eligible} />
                    </dd>
                    <dt>Reason</dt>
                    <dd>{ELIGIBILITY_REASON_LABEL[eligibility.reason] || eligibility.reason || "—"}</dd>
                    <dt>Qualifying event</dt>
                    <dd>
                      {eligibility.qualifyingEvent
                        ? `${eligibility.qualifyingEvent.name} (ends ${formatDate(eligibility.qualifyingEvent.endAt)})`
                        : "—"}
                    </dd>
                    <dt>Access ends</dt>
                    <dd>
                      {eligibility.expiresAt
                        ? formatDateTime(eligibility.expiresAt)
                        : eligibility.eligible
                        ? "One month after the event ends"
                        : "—"}
                    </dd>
                  </dl>
                ) : (
                  <p className={styles.muted}>Not reported.</p>
                )}
              </section>

              <section className={styles.section}>
                <h3 className={styles.sectionTitle}>Marketing status</h3>
                <p className={styles.sectionHint}>Contacts by consent state.</p>
                <BreakdownBars data={data.byStatus} labels={MARKETING_STATUS_LABEL} order={STATUS_ORDER} ariaLabel="Contacts by marketing status" />
              </section>

              <section className={styles.section}>
                <h3 className={styles.sectionTitle}>Source</h3>
                <p className={styles.sectionHint}>How each contact first arrived.</p>
                <BreakdownBars data={data.bySource} labels={SOURCE_LABEL} order={SOURCE_ORDER} ariaLabel="Contacts by source" />
              </section>
            </div>

            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Sync health</h3>
              <p className={styles.sectionHint}>Paid orders being turned into contacts and auto-tags (runs every few minutes).</p>
              <div className={styles.tiles}>
                <Tile label="Pending orders" value={formatNumber(sync.pendingOrders)} />
                <Tile label="Processed (last 24 h)" value={formatNumber(sync.processedLast24h)} />
                <Tile
                  label="Failed orders"
                  value={formatNumber(sync.failedOrders)}
                  hint={
                    Number(sync.failedOrders) > 0 ? (
                      <Link className={styles.inlineLink} to={`/audience/sync-failures?organizationId=${data.organizationId}`}>
                        See failures
                      </Link>
                    ) : null
                  }
                />
              </div>
            </section>

            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Tags ({formatNumber(data.tags?.length)})</h3>
              <LoadState empty={!data.tags?.length} emptyText="No tags.">
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Tag</th>
                        <th>Description</th>
                        <th className={styles.numeric}>Contacts</th>
                        <th className={styles.numeric}>Segments</th>
                        <th>Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.tags.map((t) => (
                        <tr key={t.id}>
                          <td>
                            <span className={styles.colorDot} style={{ background: t.color || "#d1d5db" }} aria-hidden="true" />
                            <span className={styles.strong}>{t.label}</span>
                            {t.archived && (
                              <>
                                {" "}
                                <StatusChip status="ARCHIVED" label="Archived" />
                              </>
                            )}
                          </td>
                          <td className={styles.small}>{t.description || "—"}</td>
                          <td className={styles.numeric}>{formatNumber(t.contactCount)}</td>
                          <td className={styles.numeric}>{formatNumber(t.segmentCount)}</td>
                          <td className={styles.small}>{formatDate(t.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </LoadState>
            </section>

            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Segments ({formatNumber(data.segments?.length)})</h3>
              <LoadState empty={!data.segments?.length} emptyText="No segments.">
                <div className={styles.tableWrap}>
                  <table className={`${styles.table} ${styles.wide}`}>
                    <thead>
                      <tr>
                        <th>Segment</th>
                        <th>Definition</th>
                        <th className={styles.numeric}>Contacts</th>
                        <th className={styles.numeric}>Sendable</th>
                        <th className={styles.numeric}>Used by campaigns</th>
                        <th>Updated</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.segments.map((s) => (
                        <tr key={s.id}>
                          <td>
                            <span className={styles.strong}>{s.name}</span>
                            {s.archived && (
                              <>
                                {" "}
                                <StatusChip status="ARCHIVED" label="Archived" />
                              </>
                            )}
                            {s.description && <div className={styles.small}>{s.description}</div>}
                          </td>
                          <td className={styles.small}>{describeSegment(s.definition, tagsById)}</td>
                          <td className={styles.numeric}>{formatNumber(s.contactCount)}</td>
                          <td className={styles.numeric}>{formatNumber(s.sendableCount)}</td>
                          <td className={styles.numeric}>{formatNumber(s.usedByCampaigns)}</td>
                          <td className={styles.small}>{formatDate(s.updatedAt || s.createdAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </LoadState>
            </section>

            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Auto-tag rules ({formatNumber(data.rules?.length)})</h3>
              <LoadState empty={!data.rules?.length} emptyText="No auto-tag rules.">
                <div className={styles.tableWrap}>
                  <table className={`${styles.table} ${styles.wide}`}>
                    <thead>
                      <tr>
                        <th>When a contact…</th>
                        <th>Adds tags</th>
                        <th>On refund</th>
                        <th>State</th>
                        <th className={styles.numeric}>Contacts tagged</th>
                        <th>Last applied</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rules.map((r) => (
                        <tr key={r.id}>
                          <td>{ruleTrigger(r)}</td>
                          <td>
                            <div className={styles.tagList}>
                              {(r.tags || []).map((t) => (
                                <span key={t.id} className={styles.tag}>
                                  {t.label}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className={styles.small}>{r.removeOnRefund ? "Tag removed" : "Tag kept"}</td>
                          <td>
                            <StatusChip status={r.enabled ? "ON" : "OFF"} label={r.enabled ? "On" : "Off"} />
                          </td>
                          <td className={styles.numeric}>{formatNumber(r.contactsTagged)}</td>
                          <td className={styles.small}>{formatDateTime(r.lastAppliedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </LoadState>
            </section>

            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Recent imports</h3>
              <LoadState empty={!data.imports?.length} emptyText="No imports.">
                <div className={styles.tableWrap}>
                  <table className={`${styles.table} ${styles.wide}`}>
                    <thead>
                      <tr>
                        <th>File</th>
                        <th>Status</th>
                        <th className={styles.numeric}>Rows</th>
                        <th>Result</th>
                        <th>Tags</th>
                        <th>Finished</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.imports.map((i) => (
                        <tr key={i.id}>
                          <td>
                            <div className={styles.strong}>{i.fileName}</div>
                            <div className={styles.small}>
                              {i.uploadedBy ? `${i.uploadedBy} · ` : ""}
                              {formatDateTime(i.createdAt)}
                            </div>
                          </td>
                          <td>
                            <StatusChip status={i.status} label={IMPORT_STATUS_LABEL[i.status]} />
                          </td>
                          <td className={styles.numeric}>
                            {["QUEUED", "PROCESSING"].includes(i.status)
                              ? `${formatNumber(i.processedRows)} / ${formatNumber(i.rowCount)}`
                              : formatNumber(i.rowCount)}
                          </td>
                          <td className={styles.small}>{importResult(i.result)}</td>
                          <td className={styles.small}>
                            {i.result ? `${formatNumber(i.result.tagsCreated)} new · ${formatNumber(i.result.tagsAssigned)} assigned` : "—"}
                          </td>
                          <td className={styles.small}>{formatDateTime(i.finishedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </LoadState>
            </section>
          </>
        )}
      </LoadState>
    </>
  );
};

export default OrganisationAudiencePage;
