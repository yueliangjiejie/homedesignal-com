import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { handleApi } from '../backend/api.mjs';
const database = new DatabaseSync(':memory:');
database.exec('CREATE TABLE shipsite_events (id TEXT PRIMARY KEY,name TEXT,path TEXT,props TEXT,occurred_at TEXT,sid TEXT)');
let reject = '';
const DB = { prepare(sql) {
  const statement = database.prepare(sql);
  return { bind(...values) {return {
    first: () => statement.get(...values),
    run: () => {if (reject && sql.startsWith(reject)) throw Error('fixture failure'); return statement.run(...values);}
  };} };
}};
async function record(props) {
  return handleApi(new Request('https://example.org/api/_site/events', {method:'POST', body:JSON.stringify({name:'task_complete',path:'/tool/',props})}),{DB});
}
assert.equal((await (await record({probe:1})).json()).stored,true);
reject='DELETE';
assert.equal((await (await record({})).json()).stored,true);
reject='INSERT';
assert.equal((await record({})).status,503);
const response=await handleApi(new Request('https://example.org/api/_site/weekly-results'),{DB});
assert.equal((await response.json()).count,1);
assert.equal(database.prepare('SELECT COUNT(*) AS n FROM shipsite_events').get().n,2);
database.close();
console.log('PASS insert, independent retention failure, failed insert and weekly probe exclusion');
