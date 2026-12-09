import React, { useEffect, useState } from "react";
import { Link, useLocation, useParams, useSearchParams } from "react-router-dom";
import { FiArrowLeft, FiInfo } from "react-icons/fi";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import styles from "./audience.module.scss";
import { GetPlatformCampaignAnalyticsAPI, GetPlatformCampaignEventsAPI } from "../../services/allApis";
import { LoadState, Pager, StatusChip, Tile } from "./AudienceComponents";
import {
  CAMPAIGN_STATUS_LABEL,
  errorMessage,
  formatBucket,
  formatDateTime,
  formatNumber,
  formatRate,
  humanise,
  toPage,
} from "./audienceUtil";

const SERIES = [
  { key: "opens", label: "Opens", color: "#257de0" },
  { key: "clicks", label: "Clicks", color: "#f47230" },
];

const EXCLUDED_ROWS = [
  { key: "archived", label: "Archived" },
  { key: "invalidEmail", label: "Invalid email" },
  { key: "suppressed", label: "Suppressed (bounce or complaint)" },
  { key: "unsubscribed", label: "Unsubscribed" },
  { key: "noConsent", label: "No consent" },
];

const EVENT_TONE = { delivered: "DELIVERED", bounced: "BOUNCED", failed: "FAILED", complained: "COMPLAINED", opened: "SENT", clicked: "SENT" };

const Row = ({ label, value, indent, total }) => (
  <div className={`${styles.kvRow} ${indent ? styles.kvIndent : ""} ${total ? styles.kvTotal : ""}`}>
    <span>{label}</span>
    <span>{value}</span>
  </div>
);

const ChartTooltip = ({ active, payload, label, bucket }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.chartTooltip}>
      <strong>{formatBucket(label, bucket)}</strong>
      {SERIES.map((s) => {
        const p = payload.find((x) => x.dataKey === s.key);
        return (
          <div key={s.key}>
            <span className={styles.colorDot} style={{ background: s.color }} aria-hidden="true" />
            {s.label}: {formatNumber(p?.value ?? 0)}
          </div>
        );
      })}
    </div>
  );
};

const Timeline = ({ timeline }) => {
  const [asTable, setAsTable] = useState(false);
  const points = timeline?.points || [];
  const bucket = timeline?.bucket || "HOUR";
  if (points.length === 0) return <p className={styles.muted}>No opens or clicks yet.</p>;
  return (
    <>
      <div className={styles.header}>
        <div className={styles.legend} aria-hidden={asTable}>
          {SERIES.map((s) => (
            <span key={s.key}>
              <i style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
          <span>per {bucket === "DAY" ? "day" : "hour"} · NZ time</span>
        </div>
        <button type="button" className={`${styles.inlineLink} ${styles.smallButton}`} onClick={() => setAsTable((v) => !v)}>
          {asTable ? "Show chart" : "Show as table"}
        </button>
      </div>
      {asTable ? (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{bucket === "DAY" ? "Day" : "Hour"}</th>
                <th className={styles.numeric}>Opens</th>
                <th className={styles.numeric}>Clicks</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.t}>
                  <td>{formatBucket(p.t, bucket)}</td>
                  <td className={styles.numeric}>{formatNumber(p.opens)}</td>
                  <td className={styles.numeric}>{formatNumber(p.clicks)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={styles.chartBox} role="img" aria-label="Opens and clicks over time">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="#eef0f3" vertical={false} />
              <XAxis
                dataKey="t"
                tickFormatter={(t) => formatBucket(t, bucket)}
                tick={{ fontSize: 11, fill: "#6b7280" }}
                tickLine={false}
                axisLine={{ stroke: "#e5e7eb" }}
                minTickGap={24}
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#6b7280" }} tickLine={false} axisLine={false} width={40} />
              <Tooltip content={<ChartTooltip bucket={bucket} />} cursor={{ stroke: "#9ca3af", strokeDasharray: "3 3" }} />
              {SERIES.map((s) => (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, stroke: "#fff", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </>
  );
};

const AnalyticsTab = ({ analytics: a }) => {
  if (!a.snapshot && !a.sentAt) {
    return (
      <p className={styles.muted}>
        This campaign hasn't been sent ({CAMPAIGN_STATUS_LABEL[a.status] || a.status}), so there's nothing to measure yet.
      </p>
    );
  }
  const snap = a.snapshot || {};
  const delivery = a.delivery || {};
  const eng = a.engagement || {};
  const rates = a.rates || {};
  const denom = rates.denominator === "DELIVERED" ? "of delivered" : "of sent";

  return (
    <>
      <div className={styles.tiles}>
        <Tile label="Delivery rate" value={formatRate(rates.deliveryRate)} hint={rates.deliveryRate == null ? "Not reported by provider" : "of sent"} />
        <Tile label="Open rate (estimated)" value={formatRate(rates.openRate)} hint={`unique opens ${denom}`} />
        <Tile label="Click rate" value={formatRate(rates.clickRate)} hint={`unique clicks ${denom}`} />
        <Tile label="Click-to-open" value={formatRate(rates.clickToOpenRate)} hint="unique clicks of unique opens" />
        <Tile label="Unsubscribe rate" value={formatRate(rates.unsubscribeRate)} hint={denom} />
      </div>

      <div className={styles.grid3}>
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Audience snapshot</h3>
          <p className={styles.sectionHint}>Who it was for, worked out when it was sent.</p>
          <Row label="Selected by the audience rules" value={formatNumber(snap.selected)} />
          {EXCLUDED_ROWS.map((r) => (
            <Row key={r.key} indent label={`− ${r.label}`} value={formatNumber(snap.excluded?.[r.key] ?? 0)} />
          ))}
          <Row total label="Final audience" value={formatNumber(snap.final)} />
          <Row label="Handed to the provider" value={formatNumber(snap.sent)} />
          <Row label="Failed to hand over" value={formatNumber(snap.failed)} />
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Delivery</h3>
          <p className={styles.sectionHint}>What the email provider reported back.</p>
          <Row label="Sent" value={formatNumber(delivery.sent)} />
          <Row label="Delivered" value={delivery.delivered == null ? "Not reported" : formatNumber(delivery.delivered)} />
          <Row label="Bounced" value={formatNumber(delivery.bounced)} />
          <Row label="Failed" value={formatNumber(delivery.failed)} />
          <Row label="Spam complaints" value={formatNumber(delivery.complaints)} />
          {!a.deliveryTracking && (
            <p className={`${styles.small} ${styles.footnote}`}>
              The provider hasn't reported deliveries for this campaign, so rates are worked out from emails sent.
            </p>
          )}
        </section>

        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Engagement</h3>
          <p className={styles.sectionHint}>Unique = people; total = every open or click.</p>
          <Row label="Unique opens" value={formatNumber(eng.uniqueOpens)} />
          <Row indent label="Total opens" value={formatNumber(eng.totalOpens)} />
          <Row label="Unique clicks" value={formatNumber(eng.uniqueClicks)} />
          <Row indent label="Total clicks" value={formatNumber(eng.totalClicks)} />
          <Row label="Unsubscribes" value={formatNumber(eng.unsubscribes)} />
        </section>
      </div>

      <p className={styles.callout} role="note">
        <FiInfo aria-hidden="true" />{" "}
        {a.openTrackingNote || "Opens are estimated: some email apps load images automatically, others block them."}
      </p>

      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Opens and clicks over time</h3>
        <Timeline timeline={a.timeline} />
      </section>

      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Links</h3>
        <p className={styles.sectionHint}>Tracked links in the email (unsubscribe links not included).</p>
        {a.links?.length ? (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Link</th>
                  <th className={styles.numeric}>Unique clickers</th>
                  <th className={styles.numeric}>Total clicks</th>
                </tr>
              </thead>
              <tbody>
                {a.links.map((l) => (
                  <tr key={l.index}>
                    <td>
                      <div className={styles.strong}>{l.label || `Link ${l.index + 1}`}</div>
                      <div className={`${styles.small} ${styles.linkUrl}`}>{l.url}</div>
                    </td>
                    <td className={styles.numeric}>{formatNumber(l.uniqueClickers)}</td>
                    <td className={styles.numeric}>{formatNumber(l.totalClicks)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={styles.muted}>No tracked links.</p>
        )}
      </section>
    </>
  );
};

const EventsTab = ({ campaignId }) => {
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], page: 0, totalPages: 1, totalElements: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await GetPlatformCampaignEventsAPI(campaignId, page);
        if (!cancelled) setData(toPage(res.data));
      } catch (err) {
        if (!cancelled) setError(errorMessage(err, "Could not load provider events."));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [campaignId, page]);

  return (
    <>
      <p className={styles.sectionHint}>
        Raw events from the email provider (deliveries, bounces, complaints, opens, clicks), newest first. Recipients are
        masked; use Contact investigation if you need to look someone up.
      </p>
      <LoadState isLoading={isLoading} error={error} empty={data.content.length === 0} emptyText="No provider events for this campaign.">
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>When</th>
                <th>Event</th>
                <th>Recipient</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {data.content.map((e, i) => (
                <tr key={`${e.at}-${i}`}>
                  <td className={styles.small}>{formatDateTime(e.at)}</td>
                  <td>
                    <StatusChip status={EVENT_TONE[String(e.type).toLowerCase()]} label={humanise(e.type)} />
                  </td>
                  <td className={styles.mono}>{e.recipient || "—"}</td>
                  <td className={styles.small}>{e.detail || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pager page={data.page} totalPages={data.totalPages} onChange={setPage} disabled={isLoading} />
      </LoadState>
    </>
  );
};

/** Super admin: one campaign's analytics (same figures the organiser sees) plus provider events. Read-only. */
const CampaignAnalyticsPage = () => {
  const { campaignId } = useParams();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") === "events" ? "events" : "analytics";
  const listed = location.state?.campaign;

  const [analytics, setAnalytics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setIsLoading(true);
      setError(null);
      try {
        const res = await GetPlatformCampaignAnalyticsAPI(campaignId);
        if (!cancelled) setAnalytics(res.data);
      } catch (err) {
        if (!cancelled)
          setError(err?.response?.status === 404 ? "No campaign with that ID." : errorMessage(err, "Could not load this campaign."));
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [campaignId]);

  const name = listed?.campaignName || analytics?.campaignName || `Campaign #${campaignId}`;
  const orgName = listed?.organizationName || analytics?.organizationName;
  const orgId = listed?.organizationId || analytics?.organizationId;
  const status = analytics?.status || listed?.status;
  const blockedReason = listed?.blockedReason || analytics?.blockedReason;

  return (
    <>
      <Link to="/audience/campaigns" className={styles.backLink}>
        <FiArrowLeft aria-hidden="true" /> All campaigns
      </Link>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>{name}</h2>
          <p className={styles.subtitle}>
            {orgId ? (
              <Link className={styles.inlineLink} to={`/audience/organisations/${orgId}`}>
                {orgName || `Organisation #${orgId}`}
              </Link>
            ) : null}
            {orgId ? " · " : ""}
            {status && <StatusChip status={status} label={CAMPAIGN_STATUS_LABEL[status]} />}
            {analytics?.sentAt ? ` · Sent ${formatDateTime(analytics.sentAt)}` : ""}
          </p>
          {status === "BLOCKED" && blockedReason && <p className={styles.warn}>Blocked: {blockedReason}</p>}
        </div>
      </div>

      <nav className={styles.subNav} aria-label="Campaign views">
        <button
          type="button"
          className={`${styles.subNavLink} ${tab === "analytics" ? styles.subNavActive : ""}`}
          aria-pressed={tab === "analytics"}
          onClick={() => setSearchParams({}, { replace: true, state: location.state })}
        >
          Analytics
        </button>
        <button
          type="button"
          className={`${styles.subNavLink} ${tab === "events" ? styles.subNavActive : ""}`}
          aria-pressed={tab === "events"}
          onClick={() => setSearchParams({ tab: "events" }, { replace: true, state: location.state })}
        >
          Provider events
        </button>
      </nav>

      {tab === "events" ? (
        <EventsTab campaignId={campaignId} />
      ) : (
        <LoadState isLoading={isLoading} error={error}>
          {analytics && <AnalyticsTab analytics={analytics} />}
        </LoadState>
      )}
    </>
  );
};

export default CampaignAnalyticsPage;
