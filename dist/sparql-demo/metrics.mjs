export const median=values=>{if(!values.length)return null;const a=[...values].sort((x,y)=>x-y),n=a.length;return n%2?a[(n-1)/2]:(a[n/2-1]+a[n/2])/2;};
export function timingSummary(runs){
  const groups={};
  // Cache label is operator supplied; never mix cold/warm/unknown.
  for(const run of runs){if(run.status!=='success')continue;const key=[run.kind,run.cache,run.device,run.network].join(' | ');(groups[key]||=[]).push(run.totalMs);}
  return Object.entries(groups).map(([group,a])=>({group,n:a.length,medianMs:median(a),maxMs:Math.max(...a),physicalDeviceVerified:false}));
}
export function memorySummary(samples){
  const usable=samples.filter(s=>s.includesWorker===true&&s.scope&&s.instrument&&Number.isFinite(s.miB));
  if(!usable.length)return {status:'unverified',reason:'Worker込みの同じ範囲の外部測定が必要'};
  const groups={};for(const s of usable)(groups[s.instrument+' | '+s.scope]||=[]).push(s);
  return {status:'recorded-not-automatically-accepted',groups:Object.entries(groups).map(([scope,a])=>{const baseline=a.find(x=>x.phase==='baseline'),peaks=a.filter(x=>x.phase==='peak').map(x=>x.miB),idle=a.filter(x=>x.phase==='idle').sort((x,y)=>x.cycle-y.cycle);return {scope,peakDeltaMiB:baseline&&peaks.length?Math.max(...peaks)-baseline.miB:null,idleDriftMiB:idle.length>=10?median(idle.slice(-3).map(x=>x.miB))-median(idle.slice(0,3).map(x=>x.miB)):null,samples:a.length};})};
}
