import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ShippingSettingsPanel from "./ShippingSettingsPanel";
import { adminApi } from "../../api/adminApi";
jest.mock("../../api/adminApi", () => ({
  adminApi: { getShippingSettings: jest.fn(), saveShippingSettings: jest.fn() },
}));
beforeEach(() => jest.clearAllMocks());
test("admin configures city rates and sends numeric amounts with a revision guard", async () => {
  adminApi.getShippingSettings.mockResolvedValue({
    mode: "legacy",
    isEnabled: true,
    revision: 3,
    cities: [],
  });
  adminApi.saveShippingSettings.mockImplementation((body) =>
    Promise.resolve({ ...body, revision: 4 }),
  );
  render(<ShippingSettingsPanel token="token" />);
  fireEvent.change(await screen.findByLabelText("Rate source"), {
    target: { value: "courier" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add delivery city" }));
  fireEvent.change(screen.getByLabelText("City"), {
    target: { value: "Karachi" },
  });
  fireEvent.change(screen.getByLabelText("Delivery fee"), {
    target: { value: "299.50" },
  });
  fireEvent.click(
    screen.getByRole("button", { name: "Save shipping charges" }),
  );
  await waitFor(() => expect(adminApi.saveShippingSettings).toHaveBeenCalled());
  expect(adminApi.saveShippingSettings.mock.calls[0][0]).toMatchObject({
    mode: "courier",
    revision: 3,
    cities: [expect.objectContaining({ city: "Karachi", deliveryFee: 299.5 })],
  });
  expect(await screen.findByRole("status")).toHaveTextContent(
    "Existing orders keep their original",
  );
});
