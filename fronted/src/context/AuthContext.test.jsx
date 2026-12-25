import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import ProtectedRoute from "../component/account/ProtectedRoute";
import { storeRequest } from "../services/storeApi";
jest.mock("../services/storeApi", () => ({ storeRequest: jest.fn() }));
function Probe() {
  const auth = useAuth();
  return (
    <>
      <output>
        {auth.status}:{auth.user?.name}
      </output>
      <button onClick={auth.signOut}>Logout</button>
    </>
  );
}
beforeEach(() => {
  sessionStorage.clear();
  jest.clearAllMocks();
});
test("stored token is verified against the server before protected content renders", async () => {
  sessionStorage.setItem("perfume-customer-session-v4", "saved-token");
  let resolve;
  storeRequest.mockReturnValue(
    new Promise((done) => {
      resolve = done;
    }),
  );
  render(
    <MemoryRouter>
      <AuthProvider>
        <Probe />
        <ProtectedRoute>
          <p>Private orders</p>
        </ProtectedRoute>
      </AuthProvider>
    </MemoryRouter>,
  );
  expect(screen.queryByText("Private orders")).not.toBeInTheDocument();
  await act(async () => resolve({ user: { id: "u", name: "Customer" } }));
  expect(screen.getByText("Private orders")).toBeInTheDocument();
  expect(storeRequest).toHaveBeenCalledWith(
    "/auth/me",
    expect.objectContaining({ token: "saved-token" }),
  );
});
test("an expired event from an older token cannot sign out a newer session", async () => {
  sessionStorage.setItem("perfume-customer-session-v4", "current-token");
  storeRequest.mockResolvedValue({ user: { id: "u", name: "Customer" } });
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
  await screen.findByText("authenticated:Customer");
  act(() =>
    window.dispatchEvent(
      new CustomEvent("perfume:session-expired", {
        detail: { token: "old-token" },
      }),
    ),
  );
  expect(screen.getByText("authenticated:Customer")).toBeInTheDocument();
  fireEvent.click(screen.getByText("Logout"));
  expect(sessionStorage.getItem("perfume-customer-session-v4")).toBeNull();
});
test("late account response cannot restore a signed-out session", async () => {
  sessionStorage.setItem("perfume-customer-session-v4", "current-token");
  let resolve;
  storeRequest.mockReturnValue(
    new Promise((done) => {
      resolve = done;
    }),
  );
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
  fireEvent.click(screen.getByText("Logout"));
  await act(async () => resolve({ user: { id: "u", name: "Customer" } }));
  await waitFor(() =>
    expect(screen.getByText("anonymous:")).toBeInTheDocument(),
  );
});
