// Demo 01: send the same lead twice, first with POST, then with an upsert.
// Run it from the root of the project: node demos/01-lead-upsert-retry/run.mjs
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ALIAS, API, ROOT, query, rest, sf, useDemoOrg } from '../../scripts/org.mjs';

const DEMO = 'demos/01-lead-upsert-retry';
const LEAD = `${DEMO}/data/lead.json`;
const LEADS = `${DEMO}/data/demo-leads.soql`;
const KEY = 'sobjects/Lead/Request_Key__c/WEB-10045';

const must = (what, r) => { if (!r.ok) throw new Error(`${what} failed.\n${r.out}${r.err}`); };
const say = (r) => `${r.status}${r.body?.created === undefined ? '' : `, "created": ${r.body.created}`}${r.body?.errorCode ? `, ${r.body.errorCode}` : ''}`;
// Deletes only the leads of this demo (Company = "Acme (post-labs demo)").
const clean = () => {
  const old = query(LEADS);
  for (const l of old) must('Delete', sf(['data', 'delete', 'record', '--sobject', 'Lead', '--record-id', l.Id, '--target-org', ALIAS]));
  return old.length;
};

try {
  await useDemoOrg();

  if (process.argv.includes('--clean')) {
    console.log(`Deleted ${clean()} demo leads.`);
    process.exit(0);
  }

  console.log('\n1. Deploy the field and the permission set');
  must('Deploy', sf(['project', 'deploy', 'start', '--source-dir', `${DEMO}/force-app`, '--target-org', ALIAS]));
  const p = sf(['org', 'assign', 'permset', '--name', 'Lead_Upsert_Retry_Demo', '--target-org', ALIAS]);
  if (!p.ok) console.log('   The permission set was not assigned now. It may be assigned already.');
  clean();

  console.log('2. Old way: POST the same lead twice');
  const post1 = rest('POST', 'sobjects/Lead', LEAD);
  const post2 = rest('POST', 'sobjects/Lead', LEAD);
  const afterPost = query(LEADS).length;
  console.log(`   ${say(post1)} | ${say(post2)} | leads: ${afterPost}`);
  clean();

  console.log('3. Better way: PATCH with the key, twice');
  const up1 = rest('PATCH', KEY, LEAD);
  const up2 = rest('PATCH', KEY, LEAD);
  const afterPatch = query(LEADS).length;
  const sameId = Boolean(up1.body?.id) && up1.body.id === up2.body?.id;
  console.log(`   ${say(up1)} | ${say(up2)} | same id: ${sameId} | leads: ${afterPatch}`);

  console.log('4. Where it stops: a person edits the lead, then a late retry arrives');
  rest('PATCH', `sobjects/Lead/${up1.body.id}`, `${DEMO}/data/edit.json`);
  const edited = query(LEADS)[0].Title;
  rest('PATCH', KEY, LEAD);
  const afterRetry = query(LEADS)[0].Title;
  console.log(`   Title after the edit: ${edited} | after the late retry: ${afterRetry}`);

  const pass = up1.status === 201 && up1.body.created === true && up2.status === 200 && up2.body.created === false && sameId && afterPatch === 1;
  const day = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  writeFileSync(join(ROOT, DEMO, 'RESULT.md'), `# Result

Run on ${day}, in a Developer Edition org, API ${API}. Written by run.mjs, without record Ids.

| Call | First time | Same call again | Leads found |
|---|---|---|---|
| POST | ${say(post1)} | ${say(post2)} | ${afterPost} |
| PATCH with the key | ${say(up1)} | ${say(up2)} | ${afterPatch} |

- Same record id in both PATCH answers: **${sameId ? 'yes' : 'no'}**
- Late retry after a person changed Title to "${edited}": Title is now **"${afterRetry}"**
- The docs promise 201, then 200, and one lead: **${pass ? 'confirmed' : 'not confirmed'}**
`);
  console.log(`\n${pass ? 'PASS' : 'DIFFERENT FROM THE DOCS'}. The result is in ${DEMO}/RESULT.md`);
  console.log(`To delete the demo lead: node ${DEMO}/run.mjs --clean`);
} catch (e) {
  console.error(`\n${e.message}`);
  process.exit(1);
}
