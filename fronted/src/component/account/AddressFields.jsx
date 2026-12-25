export default function AddressFields({
  value,
  onChange,
  saved = false,
  disabled = false,
}) {
  const field = (key, label, extra = {}) => (
    <label key={key}>
      {label}
      <input
        value={value[key] || ""}
        onChange={(event) => onChange({ ...value, [key]: event.target.value })}
        {...extra}
      />
    </label>
  );
  return (
    <fieldset disabled={disabled} className="commerce-fields">
      {saved &&
        field("label", "Address label", {
          required: true,
          maxLength: 40,
          placeholder: "Home or work",
        })}
      {field("fullName", "Full name", {
        required: true,
        minLength: 2,
        maxLength: 100,
        autoComplete: "name",
      })}
      {field("phone", "Phone number", {
        required: true,
        type: "tel",
        minLength: 9,
        maxLength: 25,
        pattern: "\\+?[0-9][0-9\\s\\-]{8,}",
        autoComplete: "tel",
        placeholder: "03001234567",
      })}
      {field("line1", "House and street", {
        required: true,
        minLength: 6,
        maxLength: 200,
        autoComplete: "address-line1",
      })}
      {field("line2", "Apartment or landmark (optional)", {
        maxLength: 200,
        autoComplete: "address-line2",
      })}
      {field("area", "Area", {
        required: true,
        maxLength: 100,
        autoComplete: "address-level3",
      })}
      {field("city", "City", {
        required: true,
        maxLength: 80,
        autoComplete: "address-level2",
      })}
      <label className="commerce-wide">
        Delivery instructions (optional)
        <textarea
          value={value.instructions || ""}
          maxLength={300}
          rows={3}
          onChange={(event) =>
            onChange({ ...value, instructions: event.target.value })
          }
        />
      </label>
      {saved && (
        <label className="commerce-check commerce-wide">
          <input
            type="checkbox"
            checked={Boolean(value.isDefault)}
            onChange={(event) =>
              onChange({ ...value, isDefault: event.target.checked })
            }
          />
          Use as my default address
        </label>
      )}
    </fieldset>
  );
}
