/**
 * Prisma JSON path for the active database provider.
 * PostgreSQL expects a string array; MySQL expects a JSON path string.
 */
export function jsonPath(field: string): string | string[] {
  return process.env.DATABASE_PROVIDER === 'mysql' ? `$.${field}` : [field];
}
