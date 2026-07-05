# Field tooltips

Helper text for every form control in the SPA.

## Source of truth

**[`apps/web/src/content/field-tooltips.ts`](../apps/web/src/content/field-tooltips.ts)**

## UI components

**[`apps/web/src/components/ui/form-fields.tsx`](../apps/web/src/components/ui/form-fields.tsx)**

- `TextField`, `SelectField`, `FileField` - require `tooltip` prop
- `FieldTooltipIcon` - `?` bubble beside labels
- `MediaUpload` - required `tooltip` for file pickers

## Cursor rule

**[`.cursor/rules/33-field-tooltips.mdc`](../.cursor/rules/33-field-tooltips.mdc)**

When adding any new input, extend `FIELD_TOOLTIPS` and use the form field components - never a bare `<input>`.
