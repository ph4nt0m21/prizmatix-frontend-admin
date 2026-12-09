import React from "react";
import { NavLink, Outlet } from "react-router-dom";
import { FiEye } from "react-icons/fi";
import styles from "./audience.module.scss";

const SECTIONS = [
  { to: "/audience/organisations", label: "Organisations" },
  { to: "/audience/campaigns", label: "Campaigns" },
  { to: "/audience/contact-lookup", label: "Contact investigation" },
  { to: "/audience/sync-failures", label: "Sync failures" },
  { to: "/audience/audit", label: "Audit log" },
];

/** Super admin: monitoring of organisers' audiences and email campaigns. Read-only by design. */
const AudienceLayout = () => (
  <div className={styles.page}>
    <div className={styles.header}>
      <div>
        <h1 className={styles.title}>Audience &amp; Campaigns</h1>
        <p className={styles.subtitle}>Organisers' contacts, tags, segments and email campaigns across the platform.</p>
      </div>
    </div>
    <p className={styles.readOnlyNote} data-testid="read-only-note">
      <FiEye aria-hidden="true" />
      <span>
        Monitoring only. Nothing here can send email, resubscribe or unsuppress anyone, or change an organiser's contacts,
        tags, segments, campaigns or analytics. The only action is retrying a failed audience sync. Every lookup is recorded
        in the audit log.
      </span>
    </p>
    <nav className={styles.subNav} aria-label="Audience and campaigns sections">
      {SECTIONS.map((s) => (
        <NavLink
          key={s.to}
          to={s.to}
          className={({ isActive }) => `${styles.subNavLink} ${isActive ? styles.subNavActive : ""}`}
        >
          {s.label}
        </NavLink>
      ))}
    </nav>
    <Outlet />
  </div>
);

export default AudienceLayout;
