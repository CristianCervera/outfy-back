import { ConflictException } from '@nestjs/common';

/** Maps a PostgreSQL unique violation (23505) to a 409, rethrows anything else. */
export function rethrowUnique(error: unknown, message: string): never {
  const code =
    (error as { code?: string; driverError?: { code?: string } })?.driverError
      ?.code ?? (error as { code?: string })?.code;
  if (code === '23505') throw new ConflictException(message);
  throw error;
}
