import {useCallback,useEffect,useState} from 'react';
import {api} from './api.js';
import {kitchenHandoffText} from './kitchenHandoff.js';

export default function KitchenPortal({token}){
 const [data,setData]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[updated,setUpdated]=useState(null);
 const load=useCallback(async()=>{
  const next=await api('/kitchen/production',{token});
  setData(next);setUpdated(new Date());setError('');
 },[token]);
 useEffect(()=>{
  let active=true;
  load().catch(e=>{if(active)setError(e.message)});
  const timer=setInterval(()=>{
   if(document.visibilityState==='visible')load().catch(e=>{if(active)setError('Refresh failed: '+e.message)});
  },15000);
  return ()=>{active=false;clearInterval(timer)};
 },[load]);
 async function copy(){
  if(!data)return;
  try{
   await navigator.clipboard.writeText(kitchenHandoffText(data.serviceDate,data.kitchen));
   setNotice('Kitchen summary copied.');
  }catch{setError('Clipboard unavailable. Please read the counts on this page.')}
 }
 return <section className="kitchen-portal panel">
  <span className="dash-eyebrow">KITCHEN STAFF · READ ONLY</span>
  <h1>Today's lunch production</h1>
  <p>Confirmed office orders for your assigned kitchen only. Counts refresh every 15 seconds while this tab is visible; corrections before the 10 AM cutoff appear on the next refresh.</p>
  {error&&<p role="alert" className="error">{error}</p>}
  {notice&&<p role="status" className="notice">{notice}</p>}
  {!data&&!error&&<p>Loading kitchen totals…</p>}
  {data&&<>
   <div className="kitchen-portal-head"><div><h2>{data.kitchen.name}</h2><p>Service date: {data.serviceDate}</p><small>{updated?'Last updated '+updated.toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata'})+' IST':'Not yet refreshed'}</small></div><div className="line"><button type="button" className="plain" onClick={()=>load().catch(e=>setError(e.message))}>Refresh</button><button type="button" onClick={copy}>Copy summary</button></div></div>
   <div className="kitchen-portal-totals"><div><small>VEGETARIAN</small><strong>{data.kitchen.vegCount}</strong></div><div><small>NON-VEGETARIAN</small><strong>{data.kitchen.nonVegCount}</strong></div><div><small>JAIN</small><strong>{data.kitchen.jainCount??0}</strong></div><div><small>TOTAL BOXES</small><strong>{data.kitchen.boxes}</strong></div></div>
   {data.kitchen.unclassifiedBoxes>0&&<p role="alert" className="office-legacy-notice">{data.kitchen.unclassifiedBoxes} older boxes have no dietary classification. Ask the manager to verify them.</p>}
   <h3>Office order breakdown</h3>
   {data.kitchen.orders.length?data.kitchen.orders.map(o=><article className="kitchen-portal-office" key={o.id}><div><strong>{o.officeName}</strong><p>{Number.isInteger(o.vegCount)?o.vegCount+' veg + '+o.nonVegCount+' non-veg + '+(o.jainCount??0)+' Jain':'Unclassified'}{o.notes?' · '+o.notes:''}</p></div><strong>{o.boxes} boxes</strong></article>):<p>No confirmed office orders for this kitchen today.</p>}
   <p className="office-muted">Only your kitchen's production is visible. The manager controls office assignments and the 10:00 AM IST ordering cutoff is enforced on the server.</p>
  </>}
 </section>;
}
