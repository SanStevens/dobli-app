// Both local backends can reject a write when the device runs out of space.
// Only pass a short reason to the editor, never a native path or SQL message.
export function storageError(error) {
  if (error?.message === "conflict") return "conflict";
  if (
    error?.name === "QuotaExceededError" ||
    error?.code === "SQLITE_FULL" ||
    /^(quota)$|SQLITE_FULL|database or disk is full|no space left on device|ENOSPC/i.test(
      error?.message || "",
    )
  )
    return "quota";
  return "error";
}
