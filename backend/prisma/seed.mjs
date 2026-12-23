// Adds two demo clinics so the app can be used before clinic login exists.
// Clinic A gets ID 1 on an empty database; the frontend uses that ID in development.
import 'dotenv/config';
import pg from 'pg';

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const { rows } = await client.query('SELECT count(*)::int AS count FROM clinics');
if (rows[0].count === 0) {
  await client.query(`INSERT INTO clinics (name) VALUES ('Clinic A'), ('Clinic B')`);
}
console.table((await client.query('SELECT id, name FROM clinics ORDER BY id')).rows);
await client.end();
