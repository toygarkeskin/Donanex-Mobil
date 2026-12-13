/** Readable text of a caught value; API errors carry the server's (Turkish) message. */
export function errorMessage(error: unknown, fallback = "Beklenmeyen bir hata oluştu."): string {
  return error instanceof Error && error.message ? error.message : fallback;
}
