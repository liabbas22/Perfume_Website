import { useEffect, useRef, useState } from "react";
import { adminApi } from "../../api/adminApi";
import Button from "../../components/ui/Button";
const blankCity = () => ({
  city: "",
  isActive: true,
  deliveryFee: 250,
  minimumOrder: 0,
  freeDeliveryAbove: 0,
  minDays: 2,
  maxDays: 5,
});
export default function ShippingSettingsPanel({ token }) {
  const [settings, setSettings] = useState(null),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false),
    [reload, setReload] = useState(0);
  const working = useRef(false);
  useEffect(() => {
    let alive = true;
    setSettings(null);
    setError("");
    setNotice("");
    adminApi
      .getShippingSettings(token)
      .then((data) => {
        if (alive) setSettings(data);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    return () => {
      alive = false;
    };
  }, [token, reload]);
  function updateCity(index, field, value) {
    setSettings((current) => ({
      ...current,
      cities: current.cities.map((row, i) =>
        i === index ? { ...row, [field]: value } : row,
      ),
    }));
    setNotice("");
  }
  async function save(event) {
    event.preventDefault();
    if (working.current) return;
    working.current = true;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        ...settings,
        cities: settings.cities.map((row) => ({
          ...row,
          deliveryFee: Number(row.deliveryFee),
          minimumOrder: Number(row.minimumOrder),
          freeDeliveryAbove: Number(row.freeDeliveryAbove),
          minDays: Number(row.minDays),
          maxDays: Number(row.maxDays),
        })),
      };
      setSettings(await adminApi.saveShippingSettings(payload, token));
      setNotice(
        "Shipping charges saved. Existing orders keep their original delivery charge.",
      );
    } catch (e) {
      setError(e.message);
    } finally {
      working.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-extrabold">Perfume courier shipping</h2>
      <p className="mt-2 text-sm text-slate-600">
        City charges below apply when City rates is selected. Existing delivery
        settings below apply only in Legacy mode. Courier bookings and tracking
        updates are entered manually in each order.
      </p>
      {error && (
        <p role="alert" className="mt-3 text-red-700">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-3 text-emerald-700">
          {notice}
        </p>
      )}
      {!settings ? (
        <p>Loading shipping settings…</p>
      ) : (
        <form onSubmit={save} className="mt-4 grid gap-4">
          <fieldset disabled={busy} className="grid gap-4">
            <label>
              Rate source
              <select
                className="field"
                value={settings.mode}
                onChange={(e) =>
                  setSettings({ ...settings, mode: e.target.value })
                }
              >
                <option value="legacy">Legacy delivery settings</option>
                <option value="courier">City rates</option>
              </select>
            </label>
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={settings.isEnabled}
                onChange={(e) =>
                  setSettings({ ...settings, isEnabled: e.target.checked })
                }
              />
              Enable city-rate delivery (City rates mode only)
            </label>
            <p className="text-sm text-slate-600">
              Amounts are PKR. Minimum order and free delivery use item subtotal
              before coupon discounts. A free-delivery threshold of 0 disables
              free delivery. Estimates are working days after dispatch, not
              guaranteed arrival dates.
            </p>
            {settings.cities.map((row, index) => (
              <fieldset
                key={index}
                className="grid gap-3 rounded border p-4 sm:grid-cols-3"
              >
                <legend className="px-2 font-bold">
                  Delivery city {index + 1}
                </legend>
                <label>
                  City
                  <input
                    className="field"
                    value={row.city}
                    maxLength={80}
                    required
                    onChange={(e) => updateCity(index, "city", e.target.value)}
                  />
                </label>
                {[
                  ["deliveryFee", "Delivery fee"],
                  ["minimumOrder", "Minimum item subtotal"],
                  ["freeDeliveryAbove", "Free delivery above"],
                  ["minDays", "Minimum working days"],
                  ["maxDays", "Maximum working days"],
                ].map(([field, label]) => (
                  <label key={field}>
                    {label}
                    <input
                      className="field"
                      type="number"
                      required
                      min={field.endsWith("Days") ? 1 : 0}
                      max={field.endsWith("Days") ? 60 : 100000000}
                      step={field.endsWith("Days") ? 1 : "0.01"}
                      value={row[field]}
                      onChange={(e) => updateCity(index, field, e.target.value)}
                    />
                  </label>
                ))}
                <label className="flex gap-2">
                  <input
                    type="checkbox"
                    checked={row.isActive}
                    onChange={(e) =>
                      updateCity(index, "isActive", e.target.checked)
                    }
                  />
                  City active
                </label>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      cities: settings.cities.filter((_, i) => i !== index),
                    })
                  }
                >
                  Remove city
                </Button>
              </fieldset>
            ))}
            <div className="flex gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={settings.cities.length >= 200}
                onClick={() =>
                  setSettings({
                    ...settings,
                    cities: [...settings.cities, blankCity()],
                  })
                }
              >
                Add delivery city
              </Button>
              <Button type="submit">
                {busy ? "Saving…" : "Save shipping charges"}
              </Button>
            </div>
          </fieldset>
        </form>
      )}
      <Button
        className="mt-3"
        variant="text"
        disabled={busy}
        onClick={() => setReload((n) => n + 1)}
      >
        Reload saved shipping settings
      </Button>
    </section>
  );
}
