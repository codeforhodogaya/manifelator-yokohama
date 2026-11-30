import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const required = {
  staticConversion: 'verified', automatedTests: 'verified', browserAcceptance: 'verified',
  mediaRights: 'owner-confirmed', dependencyLicenses: 'owner-confirmed', budgetAttribution: 'owner-confirmed',
  physicalDevices: 'deferred-post-publication', sparqlDecision: 'deferred-post-publication',
  productionAcceptance: 'deferred-post-publication'
};
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const date = value => nonempty(value) && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const requireValue = (condition, message) => { if (!condition) throw Error('Release blocked: ' + message); };

export function validateReleaseRecord(record, version, root) {
  requireValue(record?.schemaVersion === 1, 'release record schema missing or unsupported');
  requireValue(record.version === version.version && version.version === '0.35.1-static.1', 'release record version mismatch');
  requireValue(record.publicationAuthorized === true && nonempty(record.authorizedBy) && date(record.decisionDate) && nonempty(record.decisionSource), 'dated publication authorization missing');
  requireValue(record.acceptanceComplete === false && version.acceptanceComplete === false, 'post-publication acceptance must remain incomplete');
  requireValue(version.releaseReady === true && version.channel === 'static' && date(version.releasedOn), 'publication version metadata incomplete');
  const pending = [];
  for (const [key, status] of Object.entries(required)) {
    const item = record.items?.[key];
    requireValue(item?.status === status && date(item.date) && nonempty(item.evidence), key + ' status, date or evidence missing');
    requireValue(Array.isArray(item.files), key + ' evidence file list missing');
    if (status === 'verified') requireValue(item.files.length > 0, key + ' verified evidence file missing');
    if (status === 'owner-confirmed') requireValue(nonempty(item.confirmedBy), key + ' confirmer missing');
    if (status === 'deferred-post-publication') {
      requireValue(item.completion === 'pending' && nonempty(item.decisionBy) && nonempty(item.tracking), key + ' must be explicitly pending with decision and tracking');
      pending.push(key);
    }
    for (const file of item.files) {
      requireValue(nonempty(file.path) && /^[a-f0-9]{64}$/.test(file.sha256 || ''), key + ' invalid evidence reference');
      const target = path.resolve(root, file.path);
      requireValue(target.startsWith(path.resolve(root) + path.sep), key + ' evidence outside repository');
      requireValue(fs.existsSync(target) && fs.statSync(target).isFile(), key + ' evidence not found: ' + file.path);
      requireValue(crypto.createHash('sha256').update(fs.readFileSync(target)).digest('hex') === file.sha256, key + ' evidence changed: ' + file.path);
    }
  }
  requireValue(JSON.stringify([...(version.postPublicationAcceptance || [])].sort()) === JSON.stringify([...pending].sort()), 'version pending acceptance list mismatch');
  return { releaseReady: true, acceptanceComplete: false, pendingAcceptance: pending, record: 'docs/RELEASE-RECORD.json' };
}

export function readReleaseRecord(root, version) {
  const file = path.join(root, 'docs/RELEASE-RECORD.json');
  requireValue(fs.existsSync(file), 'docs/RELEASE-RECORD.json not found');
  return validateReleaseRecord(JSON.parse(fs.readFileSync(file, 'utf8')), version, root);
}
