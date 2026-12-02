import {DatabaseSync, backup} from 'node:sqlite';
import {openSync, closeSync, chmodSync, unlinkSync} from 'node:fs';
const [source, destination] = process.argv.slice(2);
if (!source || !destination || source === ':memory:') throw Error('Usage: node scripts/backup.mjs SOURCE.sqlite NEW-BACKUP.sqlite');
// Exclusive creation prevents accidentally overwriting a database or backup.
closeSync(openSync(destination, 'wx', 0o600));
let db;
try {
  db = new DatabaseSync(source, {readOnly:true});
  await backup(db, destination);
  chmodSync(destination, 0o600);
  const copy = new DatabaseSync(destination, {readOnly:true});
  try {if(copy.prepare('PRAGMA integrity_check').get().integrity_check !== 'ok')throw Error('Backup integrity check failed')} finally {copy.close()}
  console.log('Verified SQLite backup created.');
} catch(error) {unlinkSync(destination);throw error} finally {db?.close()}
