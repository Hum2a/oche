/** Tooltip copy for form fields — single source of truth. See docs/FIELD-TOOLTIPS.md */
export const FIELD_TOOLTIPS = {
  gameMode:
    'Choose the ruleset for this session. It controls the “How to play” guide and helps name the session correctly.',
  sessionTitle:
    'A short label shown on the live board and in match history — e.g. lane number, event name, or group.',
  playerName:
    'Display name on the scoreboard (max 80 characters). Use the name players call each other at the oche.',
  playerPhoto:
    'Optional avatar JPEG, PNG, WebP, or AVIF (max 5 MB). Uploaded to R2 and shown next to the score.',
  gameVideo:
    'MP4 or WebM game clip (max 100 MB). Stored in R2 with a signed URL for playback in match history.',
  posterFrame: 'Still image shown before the video plays — JPEG, PNG, WebP, or AVIF (max 5 MB).',
  venueOwner:
    'Switch between demo venues to see RLS isolation — Venue A and Venue B each have their own sessions.',
  apiKeyLabel:
    'A friendly name for this key (e.g. “Lane 3 tablet”). Shown in the list; the secret is only shown once when created.',
} as const;
