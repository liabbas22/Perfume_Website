import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import ForgotPassword from "./ForgotPassword";
import ResetPassword from "./ResetPassword";
import VerifyEmail from "./VerifyEmail";
import EmailVerification from "../../component/account/EmailVerification";
import { storeRequest } from "../../services/storeApi";
let mockAuth;
jest.mock("../../context/AuthContext", () => ({ useAuth: () => mockAuth }));
jest.mock("../../services/storeApi", () => ({ storeRequest: jest.fn() }));
const token = "a".repeat(64);
function Location() { const location = useLocation(); return <output data-testid="location">{location.pathname}{location.search}{location.hash}</output>; }
function mount(ui, url = "/") { return render(<MemoryRouter initialEntries={[url]}>{ui}<Location /></MemoryRouter>); }
beforeEach(() => { jest.clearAllMocks(); mockAuth = { user: { email: "buyer@example.com" }, token: "login-token", signOut: jest.fn(), retry: jest.fn() }; });

test("forgot password submits normalized email and shows generic response", async () => {
  storeRequest.mockResolvedValue({ message: "If an active account exists, a reset link will be sent." });
  mount(<ForgotPassword />);
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "USER@example.com" } });
  fireEvent.click(screen.getByRole("button", { name: "Send reset link" }));
  await screen.findByText(/If an active account exists/);
  expect(storeRequest).toHaveBeenCalledWith("/auth/forgot-password", { method: "POST", body: { email: "user@example.com" } });
});
test("reset keeps token in memory, strips URL and signs out after successful explicit submission", async () => {
  storeRequest.mockResolvedValue({ message: "Password changed" });
  mount(<ResetPassword />, `/reset-password#token=${token}`);
  await waitFor(() => expect(screen.getByTestId("location")).toHaveTextContent(/^\/reset-password$/));
  expect(storeRequest).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("New password"), { target: { value: "new-password-123" } });
  fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "new-password-123" } });
  fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
  await screen.findByText("Password changed. Sign in with your new password.");
  expect(storeRequest).toHaveBeenCalledWith("/auth/reset-password", { method: "POST", body: { token, password: "new-password-123" } });
  expect(mockAuth.signOut).toHaveBeenCalledTimes(1);
});
test("mismatched passwords do not submit and expired token errors allow requesting a new link", async () => {
  storeRequest.mockRejectedValue(new Error("This link is invalid or expired."));
  mount(<ResetPassword />, `/reset-password#token=${token}`);
  fireEvent.change(screen.getByLabelText("New password"), { target: { value: "new-password-123" } });
  fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "different-password" } });
  fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Passwords do not match"); expect(storeRequest).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Confirm new password"), { target: { value: "new-password-123" } });
  fireEvent.click(screen.getByRole("button", { name: "Reset password" }));
  await screen.findByText("This link is invalid or expired.");
  expect(mockAuth.signOut).not.toHaveBeenCalled();
  expect(screen.getByRole("link", { name: "Request a new reset link" })).toHaveAttribute("href", "/forgot-password");
});
test("missing token cannot submit a reset", () => {
  mount(<ResetPassword />, "/reset-password");
  expect(screen.queryByRole("button", { name: "Reset password" })).not.toBeInTheDocument(); expect(storeRequest).not.toHaveBeenCalled();
});
test("verification does not consume a link on page load; confirmation refreshes session", async () => {
  storeRequest.mockResolvedValue({ message: "Verified" });
  mount(<VerifyEmail />, `/verify-email#token=${token}`);
  expect(storeRequest).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Verify email address" }));
  await screen.findByText("Your email address has been verified.");
  expect(storeRequest).toHaveBeenCalledWith("/auth/verify-email", { method: "POST", body: { token } }); expect(mockAuth.retry).toHaveBeenCalledTimes(1);
});
test("profile resends only for the authenticated account and displays rate limit errors", async () => {
  storeRequest.mockRejectedValue(new Error("Too many attempts. Please try again in 15 minutes."));
  mount(<EmailVerification />);
  fireEvent.click(screen.getByRole("button", { name: "Send verification email" }));
  await screen.findByText(/Too many attempts/);
  expect(storeRequest).toHaveBeenCalledWith("/auth/resend-verification", { method: "POST", token: "login-token" });
});