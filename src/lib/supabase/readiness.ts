export type SupabaseReadiness = "not-configured" | "missing-server-credential" | "configured-not-probed";

export function getSupabaseReadiness(config: {
  url?: string;
  anonKey?: string;
  serviceRoleKey?: string;
}): SupabaseReadiness {
  if (!config.url?.trim() || !config.anonKey?.trim()) return "not-configured";
  if (!config.serviceRoleKey?.trim()) return "missing-server-credential";
  return "configured-not-probed";
}
