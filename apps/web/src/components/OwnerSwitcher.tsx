import { DEMO_VENUES, useAuth } from '@/lib/auth';
import { SelectField } from '@/components/ui/form-fields';
import { FIELD_TOOLTIPS } from '@/content/field-tooltips';

export function OwnerSwitcher() {
  const { apiKey, switchVenue, ready } = useAuth();

  return (
    <SelectField
      label="Venue"
      tooltip={FIELD_TOOLTIPS.venueOwner}
      value={apiKey}
      disabled={!ready}
      onChange={(e) => void switchVenue(e.target.value)}
      className="w-[9.5rem] text-sm"
    >
      {DEMO_VENUES.map((v) => (
        <option key={v.key} value={v.key}>
          {v.label}
        </option>
      ))}
    </SelectField>
  );
}
