import 'dotenv/config';

/** The tests erase this database, so refuse any name that does not end with "_test". */
export function testDatabaseUrl(): string {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error('TEST_DATABASE_URL is not set. See .env.example.');
  if (!new URL(url).pathname.endsWith('_test')) {
    throw new Error('The TEST_DATABASE_URL database name must end with "_test".');
  }
  return url;
}
