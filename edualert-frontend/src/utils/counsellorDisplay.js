const PLACEHOLDER_COUNSELLOR_PATTERN = /^dr\.?\s*teacher$/i;

/**
 * Formats an appointment's counsellor label without inventing names or leaking
 * legacy placeholder values like "Dr. Teacher".
 */
export function formatCounsellorName(counsellorName, status) {
  const trimmed = typeof counsellorName === "string" ? counsellorName.trim() : "";
  if (trimmed && !PLACEHOLDER_COUNSELLOR_PATTERN.test(trimmed)) {
    return trimmed;
  }
  if (status === "Approved" || status === "Completed") {
    return "Counselling Team";
  }
  return "To be assigned";
}
