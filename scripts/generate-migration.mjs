// Usage: npm run build && node scripts/generate-migration.mjs <Name>
// Compares the entities with the database (DB_* / DATABASE_URL from .env) and
// writes a TypeORM migration with the SQL needed to bring the schema up to date.
import 'reflect-metadata';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';

process.loadEnvFile?.(join(import.meta.dirname, '..', '.env'));
const { databaseOptions } = await import('../dist/src/database.js').catch(() => import('../dist/database.js'));

const name = process.argv[2];
if (!/^[A-Za-z][A-Za-z0-9]*$/.test(name ?? '')) {
  console.error('Indica un nombre en PascalCase, p. ej. AddBrandToGarments');
  process.exit(1);
}

const options = { ...databaseOptions((k) => process.env[k]), migrations: [], migrationsRun: false };
const ds = await new DataSource(options).initialize();
const sql = await ds.driver.createSchemaBuilder().log();
await ds.destroy();

if (!sql.upQueries.length) {
  console.log('El esquema ya está al día: no hay cambios.');
  process.exit(0);
}

const ts = Date.now();
const esc = (q) => q.query.replace(/\\/g, '\\\\').replace(/`/g, '\\`');
const body = (qs) => qs.map((q) => `    await queryRunner.query(\`${esc(q)}\`);`).join('\n');
const file = `import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ${name}${ts} implements MigrationInterface {
  name = '${name}${ts}';

  async up(queryRunner: QueryRunner): Promise<void> {
${body(sql.upQueries)}
  }

  async down(queryRunner: QueryRunner): Promise<void> {
${body([...sql.downQueries].reverse())}
  }
}
`;
const path = join(import.meta.dirname, '..', 'src', 'migrations', `${ts}-${name}.ts`);
writeFileSync(path, file);
console.log(`Migración creada: ${path}`);
