// ============================================================================
// Structured Logger — Never swallow errors or logs
// ============================================================================

export function logInfo(context: string, message: string, meta?: unknown): void {
  const ts = new Date().toISOString();
  if (meta !== undefined) {
    console.info(`[${ts}] [INFO] [${context}] ${message}`, meta);
  } else {
    console.info(`[${ts}] [INFO] [${context}] ${message}`);
  }
}

export function logWarn(context: string, message: string, meta?: unknown): void {
  const ts = new Date().toISOString();
  if (meta !== undefined) {
    console.warn(`[${ts}] [WARN] [${context}] ${message}`, meta);
  } else {
    console.warn(`[${ts}] [WARN] [${context}] ${message}`);
  }
}

export function logError(context: string, message: string, error: unknown): void {
  const ts = new Date().toISOString();
  const errDetail =
    error instanceof Error
      ? { name: error.name, message: error.message, stack: error.stack }
      : error;
  console.error(`[${ts}] [ERROR] [${context}] ${message}`, errDetail);
}
