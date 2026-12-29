export class DatabaseUnavailableError extends Error {
  constructor() {
    super("The teacher database could not be opened.");
    this.name = "DatabaseUnavailableError";
  }
}

export function isDatabaseUnavailableError(error: unknown) {
  return error instanceof DatabaseUnavailableError;
}

export const DATABASE_UNAVAILABLE_MESSAGE =
  "Login is unavailable because this server cannot open the teacher database.";
