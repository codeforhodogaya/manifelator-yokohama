import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {validateReleaseRecord, readReleaseRecord} from '../scripts/release-gate.mjs';
const root=process.cwd();
const original=JSON.parse(fs.readFileSync('docs/RELEASE-RECORD.json'));
const version=JSON.parse(fs.readFileSync('dist/version.json'));
test('valid dated record authorizes publication while acceptance stays pending',()=>{
  const result=readReleaseRecord(root,version);
  assert.equal(result.releaseReady,true);assert.equal(result.acceptanceComplete,false);
  assert.equal(result.pendingAcceptance.length,3);
});
for(const key of Object.keys(original.items)) {
  for(const field of ['status','date','evidence']) test(`${key}: missing ${field} blocks release`,()=>{
    const r=structuredClone(original);delete r.items[key][field];
    assert.throws(()=>validateReleaseRecord(r,version,root),/Release blocked/);
  });
}
test('missing record fails closed',()=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'manifelator-release-'));
  try {assert.throws(()=>readReleaseRecord(dir,version),/not found/);}finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('missing authorization and wrong version block release',()=>{
  for(const mutate of [r=>delete r.publicationAuthorized,r=>r.version='0.35.0']) {
    const r=structuredClone(original);mutate(r);assert.throws(()=>validateReleaseRecord(r,version,root),/Release blocked/);
  }
});
test('deferred acceptance cannot be silently passed',()=>{
  const r=structuredClone(original);r.items.physicalDevices.completion='passed';
  assert.throws(()=>validateReleaseRecord(r,version,root),/explicitly pending/);
});
test('missing or altered evidence blocks release',()=>{
  for(const mutate of [f=>f.path='missing-proof.json',f=>f.sha256='0'.repeat(64)]) {
    const r=structuredClone(original);mutate(r.items.automatedTests.files[0]);
    assert.throws(()=>validateReleaseRecord(r,version,root),/Release blocked/);
  }
});
test('invalid dates and mismatched publication flags block release',()=>{
  const r=structuredClone(original);r.items.mediaRights.date='2026-02-30';
  assert.throws(()=>validateReleaseRecord(r,version,root),/Release blocked/);
  for(const patch of [{releaseReady:false},{acceptanceComplete:true},{postPublicationAcceptance:[]}])
    assert.throws(()=>validateReleaseRecord(original,{...version,...patch},root),/Release blocked/);
});
