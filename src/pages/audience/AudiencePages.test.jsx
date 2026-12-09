import React from "react";
import "@testing-library/jest-dom";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import ContactInvestigationPage from "./ContactInvestigationPage";
import SyncFailuresPage from "./SyncFailuresPage";
import {
  GetPlatformAudienceOrganizationsAPI,
  PlatformContactLookupAPI,
  GetPlatformSyncFailuresAPI,
  RetryPlatformSyncFailureAPI,
} from "../../services/allApis";

jest.mock("../../services/allApis", () => ({
  GetPlatformAudienceOrganizationsAPI: jest.fn(),
  PlatformContactLookupAPI: jest.fn(),
  GetPlatformSyncFailuresAPI: jest.fn(),
  RetryPlatformSyncFailureAPI: jest.fn(),
}));
jest.mock(
  "react-router-dom",
  () => ({
    useSearchParams: () => [new URLSearchParams(), jest.fn()],
    Link: ({ children }) => <span>{children}</span>,
  }),
  { virtual: true }
);
jest.mock("react-toastify", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

beforeEach(() => {
  jest.clearAllMocks();
  GetPlatformAudienceOrganizationsAPI.mockResolvedValue({ data: [{ organizationId: 7, name: "Vortex Events", eligible: true }] });
});

test("contact lookup needs a reason and sends it with the request", async () => {
  PlatformContactLookupAPI.mockResolvedValue({
    data: {
      id: 1, email: "ana@example.test", firstName: "Ana", lastName: "Lee", marketingStatus: "SUBSCRIBED", sendable: true,
      consentSource: "CHECKOUT", tags: [], purchases: [], history: [{ at: "2026-12-01T10:00:00", action: "Subscribed", actor: "The contact" }],
    },
  });
  render(<ContactInvestigationPage />);
  const form = screen.getByRole("form", { name: "Contact lookup" });
  await within(form).findByRole("option", { name: "Vortex Events" });
  fireEvent.change(within(form).getByLabelText("Organisation"), { target: { value: "7" } });
  fireEvent.change(within(form).getByLabelText("Email address"), { target: { value: " ana@example.test " } });
  const submit = within(form).getByRole("button", { name: "Look up contact" });
  expect(submit).toBeDisabled();
  fireEvent.change(within(form).getByLabelText(/Reason for looking this up/), { target: { value: "Support ticket #12 about emails" } });
  expect(submit).toBeEnabled();
  fireEvent.click(submit);
  await waitFor(() =>
    expect(PlatformContactLookupAPI).toHaveBeenCalledWith({
      organizationId: 7,
      email: "ana@example.test",
      reason: "Support ticket #12 about emails",
    })
  );
  expect(await screen.findByText("Ana Lee")).toBeInTheDocument();
  expect(screen.getByText(/recorded in the audit log/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /resubscribe|unsuppress|send|subscribe/i })).not.toBeInTheDocument();
});

test("a contact that isn't there says so without leaking anything else", async () => {
  PlatformContactLookupAPI.mockRejectedValue({ response: { status: 404, data: { message: "Not found" } } });
  render(<ContactInvestigationPage />);
  const form = screen.getByRole("form", { name: "Contact lookup" });
  await within(form).findByRole("option", { name: "Vortex Events" });
  fireEvent.change(within(form).getByLabelText("Organisation"), { target: { value: "7" } });
  fireEvent.change(within(form).getByLabelText("Email address"), { target: { value: "nobody@example.test" } });
  fireEvent.change(within(form).getByLabelText(/Reason for looking this up/), { target: { value: "Complaint follow-up #3" } });
  fireEvent.click(within(form).getByRole("button", { name: "Look up contact" }));
  expect(await screen.findByText(/No contact with that email in Vortex Events/)).toBeInTheDocument();
});

test("sync retry only happens after confirming", async () => {
  GetPlatformSyncFailuresAPI.mockResolvedValue({
    data: [{ id: 4, orderRef: "ORD-1001", organizationId: 7, attempts: 3, lastError: "Deadlock", lastAttemptAt: "2026-12-08T22:00:00" }],
  });
  RetryPlatformSyncFailureAPI.mockResolvedValue({ status: 204 });
  render(<SyncFailuresPage />);
  fireEvent.click(await screen.findByRole("button", { name: "Retry" }));
  expect(RetryPlatformSyncFailureAPI).not.toHaveBeenCalled();
  const dialog = within(screen.getByRole("dialog"));
  expect(dialog.getByText(/sends\s+no email/)).toBeInTheDocument();
  fireEvent.click(dialog.getByRole("button", { name: "Retry sync" }));
  await waitFor(() => expect(RetryPlatformSyncFailureAPI).toHaveBeenCalledWith(4));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(GetPlatformSyncFailuresAPI).toHaveBeenCalledTimes(2);
});
