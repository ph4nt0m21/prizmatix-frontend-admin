import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiShield } from "react-icons/fi";
import styles from "./audience.module.scss";
import { PlatformContactLookupAPI } from "../../services/allApis";
import useAudienceOrganisations from "./useAudienceOrganisations";
import { StatusChip } from "./AudienceComponents";
import {
  BLOCK_REASON_LABEL,
  CONSENT_SOURCE_LABEL,
  MARKETING_STATUS_LABEL,
  SOURCE_LABEL,
  TAG_SOURCE_LABEL,
  errorMessage,
  formatDateTime,
  formatNumber,
} from "./audienceUtil";

const MIN_REASON_LENGTH = 10;

const money = (value) =>
  value === null || value === undefined
    ? "—"
    : Number(value).toLocaleString("en-NZ", { style: "currency", currency: "NZD" });

const yesNo = (value) => (value === true ? "Yes" : value === false ? "No" : "—");

/** Super admin: restricted lookup of one contact in one organisation. Every lookup is audited with its reason. */
const ContactInvestigationPage = () => {
  const [searchParams] = useSearchParams();
  const { organisations, isLoading: orgsLoading, error: orgsError } = useAudienceOrganisations();
  const [organizationId, setOrganizationId] = useState(searchParams.get("organizationId") || "");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [contact, setContact] = useState(null);
  const [lookedUp, setLookedUp] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  const trimmedReason = reason.trim();
  const canSearch = organizationId && email.trim() && trimmedReason.length >= MIN_REASON_LENGTH && !isSearching;
  const orgName = (id) => organisations.find((o) => String(o.organizationId) === String(id))?.name || `Organisation #${id}`;

  const lookup = async (e) => {
    e.preventDefault();
    if (!canSearch) return;
    setIsSearching(true);
    setError(null);
    setNotFound(false);
    setContact(null);
    const query = { organizationId: Number(organizationId), email: email.trim(), reason: trimmedReason };
    try {
      const res = await PlatformContactLookupAPI(query);
      setContact(res.data);
      setLookedUp(query);
    } catch (err) {
      if (err?.response?.status === 404) {
        setNotFound(true);
        setLookedUp(query);
      } else {
        setError(errorMessage(err, "The lookup failed."));
      }
    } finally {
      setIsSearching(false);
    }
  };

  const name = contact ? [contact.firstName, contact.lastName].filter(Boolean).join(" ") : "";

  return (
    <>
      <form className={styles.form} onSubmit={lookup} aria-label="Contact lookup">
        <p className={styles.readOnlyNote}>
          <FiShield aria-hidden="true" />
          <span>
            Restricted investigation. Your reason is sent with the lookup and recorded in the audit log with your name, the
            organisation and the email you looked up. Only look someone up when you need to for support, a complaint or a
            legal request. Nothing on this page can change the contact.
          </span>
        </p>
        <div className={styles.fieldRow}>
          <label className={styles.field}>
            <span>Organisation</span>
            <select
              value={organizationId}
              onChange={(e) => setOrganizationId(e.target.value)}
              disabled={orgsLoading}
              required
            >
              <option value="">{orgsLoading ? "Loading…" : "Choose an organisation"}</option>
              {organisations.map((o) => (
                <option key={o.organizationId} value={o.organizationId}>
                  {o.name}
                </option>
              ))}
            </select>
            {orgsError && <span className={styles.warn}>{orgsError}</span>}
          </label>
          <label className={styles.field}>
            <span>Email address</span>
            <input
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="person@example.test"
              required
            />
          </label>
        </div>
        <label className={styles.field}>
          <span>Reason for looking this up</span>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Support ticket #4821: customer says they unsubscribed but still got an email"
            required
            minLength={MIN_REASON_LENGTH}
            maxLength={500}
          />
          <span className={styles.fieldHint}>
            Required, at least {MIN_REASON_LENGTH} characters. Sent with the lookup and kept in the audit log.
          </span>
        </label>
        <div className={styles.formActions}>
          <button type="submit" className={styles.primaryButton} disabled={!canSearch}>
            {isSearching ? "Looking up…" : "Look up contact"}
          </button>
        </div>
      </form>

      {error && (
        <p className={styles.errorText} role="alert">
          {error}
        </p>
      )}
      {notFound && lookedUp && (
        <p className={styles.muted} role="status">
          No contact with that email in {orgName(lookedUp.organizationId)}. The lookup was still recorded.
        </p>
      )}

      {contact && (
        <>
          <div className={styles.header}>
            <div>
              <h2 className={styles.title}>{name || contact.email}</h2>
              <p className={styles.subtitle}>
                {contact.email} · {orgName(lookedUp?.organizationId)}
              </p>
            </div>
          </div>

          <div className={styles.grid2}>
            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Consent</h3>
              <dl className={styles.kv}>
                <dt>Marketing status</dt>
                <dd>
                  <StatusChip status={contact.marketingStatus} label={MARKETING_STATUS_LABEL[contact.marketingStatus]} />
                </dd>
                <dt>Can receive campaigns</dt>
                <dd>
                  {contact.sendable ? (
                    <StatusChip status="SENT" label="Sendable" />
                  ) : (
                    <>
                      <StatusChip status="BLOCKED" label="Not sendable" />{" "}
                      <span className={styles.small}>{BLOCK_REASON_LABEL[contact.sendBlockReason] || contact.sendBlockReason}</span>
                    </>
                  )}
                </dd>
                <dt>Consent from</dt>
                <dd>{CONSENT_SOURCE_LABEL[contact.consentSource] || "—"}</dd>
                <dt>Consent given</dt>
                <dd>{formatDateTime(contact.consentAt)}</dd>
                <dt>Unsubscribed</dt>
                <dd>{formatDateTime(contact.unsubscribedAt)}</dd>
                <dt>Archived</dt>
                <dd>{yesNo(contact.archived)}</dd>
              </dl>
            </section>
            <section className={styles.section}>
              <h3 className={styles.sectionTitle}>Contact</h3>
              <dl className={styles.kv}>
                <dt>Source</dt>
                <dd>{SOURCE_LABEL[contact.source] || contact.source || "—"}</dd>
                <dt>Added</dt>
                <dd>{formatDateTime(contact.createdAt)}</dd>
                <dt>Phone</dt>
                <dd>{contact.phone || "—"}</dd>
                <dt>Location</dt>
                <dd>{contact.location || "—"}</dd>
                <dt>Customer account</dt>
                <dd>{yesNo(contact.hasCustomerAccount)}</dd>
                <dt>Follows organiser</dt>
                <dd>{yesNo(contact.following)}</dd>
                <dt>Paid orders</dt>
                <dd>
                  {formatNumber(contact.paidOrderCount)}
                  {contact.lastPurchaseAt ? ` · last ${formatDateTime(contact.lastPurchaseAt)}` : ""}
                </dd>
                <dt>Tags</dt>
                <dd>
                  {contact.tags?.length ? (
                    <div className={styles.tagList}>
                      {contact.tags.map((t) => (
                        <span key={t.id} className={styles.tag}>
                          {t.label}
                          {t.sources?.length ? <em>({t.sources.map((s) => TAG_SOURCE_LABEL[s] || s).join(", ")})</em> : null}
                        </span>
                      ))}
                    </div>
                  ) : (
                    "—"
                  )}
                </dd>
                <dt>Organiser notes</dt>
                <dd>{contact.notes || "—"}</dd>
              </dl>
            </section>
          </div>

          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>Purchases</h3>
            {contact.purchases?.length ? (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Event</th>
                      <th>Tickets</th>
                      <th>Date</th>
                      <th className={styles.numeric}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contact.purchases.map((p) => (
                      <tr key={p.orderId}>
                        <td>
                          #{p.orderId}
                          {p.refunded && (
                            <>
                              {" "}
                              <StatusChip status="UNSUBSCRIBED" label="Refunded" />
                            </>
                          )}
                        </td>
                        <td>{p.eventName || `Event #${p.eventId}`}</td>
                        <td>
                          {formatNumber(p.ticketCount)}
                          {p.ticketTypes?.length ? <div className={styles.small}>{p.ticketTypes.join(", ")}</div> : null}
                        </td>
                        <td className={styles.small}>{formatDateTime(p.purchasedAt)}</td>
                        <td className={styles.numeric}>{money(p.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className={styles.muted}>No purchases from this organiser.</p>
            )}
          </section>

          <section className={styles.section}>
            <h3 className={styles.sectionTitle}>History</h3>
            {contact.history?.length ? (
              <ol className={styles.history}>
                {contact.history.map((h, i) => (
                  <li key={`${h.at}-${i}`}>
                    <span className={styles.small}>{formatDateTime(h.at)}</span>
                    <span>
                      <span className={styles.strong}>{h.action}</span>
                      {h.detail ? ` · ${h.detail}` : ""}
                      {h.actor && <div className={styles.small}>By {h.actor}</div>}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className={styles.muted}>No history recorded.</p>
            )}
          </section>
        </>
      )}
    </>
  );
};

export default ContactInvestigationPage;
