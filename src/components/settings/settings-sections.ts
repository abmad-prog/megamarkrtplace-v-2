export const SETTINGS_SECTIONS = [
  "verification",
  "security",
  "information",
  "blocked",
  "delete",
] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];
