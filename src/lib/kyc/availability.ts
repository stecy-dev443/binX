export function isKycWorkflowEnabled(value?: string): boolean {
  return value?.trim().toLowerCase() === "true";
}
