import {useEffect,useState,useCallback} from 'react';
import {api} from './api.js';
import BriefScenario from './BriefScenario.jsx';
import {kitchenProductionCsv} from './operationsMetrics.js';
import {kitchenHandoffText} from './kitchenHandoff.js';
import CompanyOrdersPanel from './CompanyOrdersPanel.jsx';
const blank={name:'',customerEmail:'',kitchenId:'kitchen-1',active:true};
const tabs=[{id:'overview',label:'Overview'},{id:'orders',label:'Office orders'},{id:'kitchens',label:'Kitchens'},{id:'offices',label:'Offices'},{id:'staff',label:'Staff'}];
export default function OfficeAdmin({token}){
 const [tab,setTab]=useState('overview');
 const [showHandoff,setShowHandoff]=useState(false);
 const [showExample,setShowExample]=useState(false);
 const [approvalKitchens,setApprovalKitchens]=useState({});
 const [pendingRepresentatives,setPendingRepresentatives]=useState([]),[staff,setStaff]=useState([]),[staffEmail,setStaffEmail]=useState(''),[staffKitchen,setStaffKitchen]=useState('kitchen-1'),[offices,setOffices]=useState([]),[kitchens,setKitchens]=useState([]),[report,setReport]=useState(null),[date,setDate]=useState(''),[autoRefresh,setAutoRefresh]=useState(true),[lastSynced,setLastSynced]=useState(null),[form,setForm]=useState(blank),[edit,setEdit]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const activeOffices=offices.filter(o=>o.active).length;
 const pendingOffices=Math.max(0,activeOffices-(report?.totalOffices||0));
 const loadReport=useCallback(async()=>{
  const r=await api('/admin/kitchen-counts'+(date?'?date='+encodeURIComponent(date):''),{token});
  setReport(r.report);setLastSynced(new Date());
 },[token,date]);
 const load=useCallback(async()=>{
  const [o,k,team,pending]=await Promise.all([api('/admin/offices',{token}),api('/admin/kitchens',{token}),api('/admin/kitchen-staff',{token}),api('/admin/pending-representatives',{token})]);
  setOffices(o.offices);setKitchens(k.kitchens);setStaff(team.staff);setPendingRepresentatives(pending.representatives);
  await loadReport();
 },[token,loadReport]);
 useEffect(()=>{load().catch(e=>setError(e.message))},[load]);
 useEffect(()=>{
  let alive=true;
  const check=()=>{if(document.visibilityState==='visible')api('/admin/pending-representatives',{token}).then(result=>{if(alive)setPendingRepresentatives(result.representatives)}).catch(()=>{})};
  const timer=setInterval(check,30000);
  const onFocus=()=>check();
  window.addEventListener('focus',onFocus);
  return ()=>{alive=false;clearInterval(timer);window.removeEventListener('focus',onFocus)};
 },[token]);

 useEffect(()=>{
  if(!autoRefresh)return undefined;
  let active=true;
  const refresh=()=>{if(active&&document.visibilityState==='visible')loadReport().catch(e=>{if(active)setError('Kitchen counts refresh failed: '+e.message)})};
  const onVisible=()=>refresh();
  const timer=setInterval(refresh,10000);
  document.addEventListener('visibilitychange',onVisible);
  window.addEventListener('focus',onVisible);
  return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',onVisible);window.removeEventListener('focus',onVisible)};
 },[loadReport,autoRefresh]);
 async function save(e){e.preventDefault();setBusy(true);setError('');setNotice('');try{
  await api('/admin/offices'+(edit?'/'+edit:''),{token,method:edit?'PUT':'POST',body:form});
  setEdit(null);setForm(blank);await load();setNotice('Office assignment saved.');
 }catch(err){setError(err.message)}finally{setBusy(false)}}
 async function assignStaff(e){
  e.preventDefault();setBusy(true);setError('');setNotice('');
  try{
   await api('/admin/kitchen-staff',{token,method:'POST',body:{email:staffEmail,kitchenId:staffKitchen}});
   setStaffEmail('');await load();
   setNotice('Kitchen staff assigned. They must sign in again to open their kitchen dashboard.');
  }catch(err){setError(err.message)}finally{setBusy(false)}
 }
 async function approveRegistration(person){
  setBusy(true);setError('');setNotice('');
  try{
   await api('/admin/pending-representatives/'+person.id+'/approve',{
    token,method:'POST',body:{kitchenId:approvalKitchens[person.id]||'kitchen-1'}
   });
   await load();
   setNotice(person.officeName+' approved and assigned to '+(approvalKitchens[person.id]==='kitchen-2'?'Kitchen 2':'Kitchen 1')+'.');
  }catch(err){setError(err.message)}finally{setBusy(false)}
 }
 function editOffice(o){setTab('offices');setEdit(o.id);setForm({name:o.name,customerEmail:o.customerEmail||'',kitchenId:o.kitchenId,active:o.active});}
 async function copyKitchenSummary(kitchen){
  if(!report)return;
  try{
   if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable. Use the CSV download instead.');
   await navigator.clipboard.writeText(kitchenHandoffText(report.serviceDate,kitchen));
   setError('');setNotice(kitchen.name+' production summary copied. You can share it with kitchen staff.');
  }catch(err){setError('Could not copy summary: '+err.message)}
 }
 function downloadProductionSheet(){
  if(!report)return;
  const file=new Blob([kitchenProductionCsv(report)],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(file);
  const anchor=document.createElement('a');anchor.href=url;anchor.download='kitchen-production-'+report.serviceDate+'.csv';
  document.body.appendChild(anchor);anchor.click();anchor.remove();URL.revokeObjectURL(url);
 }
 return <div className="office-admin manager-clean">
  <nav className="manager-tabs" aria-label="Manager dashboard sections">
   {tabs.map(item=><button key={item.id} type="button" className={tab===item.id?'manager-tab is-selected':'manager-tab'} aria-current={tab===item.id?'page':undefined} onClick={()=>{setTab(item.id);setError('');setNotice('')}}>{item.label}{item.id==='offices'&&pendingRepresentatives.length>0&&<span className="manager-approval-count" aria-label={pendingRepresentatives.length+' pending approval requests'}>{pendingRepresentatives.length}</span>}</button>)}
  </nav>
  {error&&<p role="alert" className="error">{error}</p>}
  {notice&&<p role="status" className="notice">{notice}</p>}
  {(tab==='overview'||tab==='orders'||tab==='kitchens')&&<div className="manager-toolbar">
   <div className="manager-toolbar-copy"><h2>{tab==='overview'?'Daily overview':tab==='orders'?'Office orders':'Kitchen production'}</h2><p>{tab==='overview'?'The numbers that matter, without the clutter.':tab==='orders'?'Review which offices have ordered and which still need a reminder.':'Prepare exact veg, non-veg and Jain counts for each kitchen.'}</p></div>
   <div className="manager-toolbar-actions">
    <label>Service date<input aria-label="Service date" type="date" value={date||report?.serviceDate||''} onChange={e=>setDate(e.target.value)}/></label>
    <button type="button" className="plain" disabled={busy} onClick={()=>load().catch(e=>setError(e.message))}>Refresh</button>
    <button type="button" className="office-export" disabled={!report} onClick={downloadProductionSheet}>Export CSV</button>
   </div>
  </div>}
  {tab==='overview'&&<div className="manager-overview manager-focus">
   {report?<>
    <section className="manager-briefing" aria-label="Today's confirmed lunch production">
     <div className="manager-briefing-lead">
      <span className="dash-eyebrow">CONFIRMED PRODUCTION</span>
      <strong>{report.totalBoxes}<small> / 250 boxes</small></strong>
      <div className="manager-briefing-progress" role="progressbar" aria-label="Daily orders relative to 250 typical boxes" aria-valuemin={0} aria-valuemax={250} aria-valuenow={Math.min(report.totalBoxes,250)}><div style={{width:Math.min(100,report.totalBoxes/250*100)+'%'}}/></div>
      <p>{Math.round(report.totalBoxes/250*100)}% of the 250-box daily capacity <span>· Both kitchens combined</span></p>
     </div>
     <div className="manager-briefing-metrics">
      <div><span>Vegetarian</span><strong>{report.totalVeg}</strong><small>lunch boxes</small></div>
      <div><span>Non-vegetarian</span><strong>{report.totalNonVeg}</strong><small>lunch boxes</small></div>
      <div><span>Jain</span><strong>{report.totalJain??0}</strong><small>lunch boxes</small></div>
      <div><span>Offices ordered</span><strong>{report.totalOffices}<small> / {activeOffices}</small></strong><small>{pendingOffices?pendingOffices+' awaiting orders':'All active offices covered'}</small></div>
     </div>
    </section>
    {(report.totalBoxes>250||report.totalUnclassified>0||pendingOffices>0)&&<div className="manager-alerts">
     {report.totalBoxes>250&&<p className="office-capacity-note" role="status">Existing records exceed the 250-box capacity by {report.totalBoxes-250}. No further increases can be accepted.</p>}
     {report.totalUnclassified>0&&<p className="office-legacy-notice" role="status">{report.totalUnclassified} boxes need a dietary classification.</p>}
     {pendingOffices>0&&<div className="manager-followup"><span><strong>{pendingOffices} {pendingOffices===1?'office':'offices'} awaiting orders</strong><small>Check which offices have not submitted.</small></span><button type="button" className="plain" onClick={()=>setTab('orders')}>Review orders</button></div>}
    </div>}
    <section className="manager-simple-kitchens" aria-labelledby="manager-kitchens-summary-title">
     <div className="manager-simple-head">
      <div><h3 id="manager-kitchens-summary-title">Kitchen allocation</h3><p>Confirmed boxes for the selected service date.</p></div>
      <button type="button" className="manager-text-link" onClick={()=>setTab('kitchens')}>View handoff →</button>
     </div>
     <div className="manager-simple-kitchen-list">{report.kitchens.map(k=><div key={k.id} className="manager-simple-kitchen-row">
      <div className="manager-simple-kitchen-name"><strong>{k.name}</strong><span>{k.offices} {k.offices===1?'office':'offices'}</span></div>
      <div className="manager-simple-kitchen-diet"><span>{k.vegCount} veg</span><span>{k.nonVegCount} non-veg</span><span>{k.jainCount??0} Jain</span>{k.unclassifiedBoxes>0&&<span>{k.unclassifiedBoxes} unclassified</span>}</div>
      <div className="manager-simple-kitchen-total"><strong>{k.boxes}</strong><small>boxes</small></div>
     </div>)}</div>
    </section>
    <div className="manager-overview-footer">
     <span><span className="manager-live-dot" aria-hidden="true"/> {lastSynced?'Updated '+lastSynced.toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' IST':'Waiting for counts'}</span>
     <label className="office-refresh-toggle"><input type="checkbox" checked={autoRefresh} onChange={e=>setAutoRefresh(e.target.checked)}/> Auto-refresh every 10s</label>
     <button type="button" className="manager-text-link" onClick={()=>setTab('orders')}>All office orders →</button>
    </div>
    <div className="manager-optional"><button type="button" className="manager-text-link" onClick={()=>setShowExample(value=>!value)} aria-expanded={showExample}>{showExample?'Hide':'Show'} sprint example</button>{showExample&&<BriefScenario/>}</div>
   </>:<div className="manager-empty">Loading production data…</div>}
  </div>}
  {tab==='orders'&&<>{report?<CompanyOrdersPanel offices={offices} report={report}/>:<div className="manager-empty">Loading office orders…</div>}</>}
  {tab==='kitchens'&&<div className="manager-kitchens-page">
   <div className="manager-live-strip"><span><span className="manager-live-dot" aria-hidden="true"/> Live kitchen report</span><span>{lastSynced?'Refreshed '+lastSynced.toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' IST':'Loading counts…'}</span><label className="office-refresh-toggle"><input type="checkbox" checked={autoRefresh} onChange={e=>setAutoRefresh(e.target.checked)}/> Auto-refresh</label></div>
   {report?<>
    <section className="manager-kitchen-panel" aria-labelledby="manager-kitchen-title">
     <div className="manager-section-head"><div><span className="dash-eyebrow">KITCHEN HANDOFF</span><h3 id="manager-kitchen-title">Production by kitchen</h3><p>Exact quantities for the selected date. No manual counting required.</p></div><button type="button" className="plain" onClick={()=>setShowHandoff(value=>!value)} aria-expanded={showHandoff}>{showHandoff?'Hide office breakdown':'Show office breakdown'}</button></div>
     <div className="manager-kitchen-grid">{report.kitchens.map(k=><article className="manager-kitchen-card" key={k.id}>
      <div className="manager-kitchen-card-head"><h4>{k.name}</h4><span>{k.offices} {k.offices===1?'office':'offices'}</span></div>
      <div className="manager-kitchen-boxes"><strong>{k.boxes}</strong><span>boxes</span></div>
      <div className="manager-kitchen-split"><span>Veg <strong>{k.vegCount}</strong></span><span>Non-veg <strong>{k.nonVegCount}</strong></span><span>Jain <strong>{k.jainCount??0}</strong></span>{k.unclassifiedBoxes>0&&<span>Unclassified <strong>{k.unclassifiedBoxes}</strong></span>}</div>
      <button type="button" className="office-copy" onClick={()=>copyKitchenSummary(k)}>Copy kitchen summary</button>
      {showHandoff&&<div className="manager-kitchen-orders">{k.orders.length?k.orders.map(o=><div key={o.id}><span>{o.officeName}<small>{o.vegCount==null?'Unclassified':o.vegCount+' veg · '+o.nonVegCount+' non-veg · '+(o.jainCount??0)+' Jain'}</small></span><strong>{o.boxes}</strong></div>):<p>No confirmed orders.</p>}</div>}
     </article>)}</div>
    </section>

   </>:<div className="manager-empty">Loading kitchen production…</div>}
  </div>}
  {tab==='offices'&&<div className="manager-management">
   <div className="manager-section-head"><div><span className="dash-eyebrow">OFFICE APPROVALS</span><h2>Office registrations</h2><p>Representatives submit their own office details. Review their requests and assign a production kitchen.</p></div><button type="button" className="plain" disabled={busy} onClick={()=>load().catch(e=>setError(e.message))}>Refresh requests</button></div>
   <section className="manager-pending-offices" aria-labelledby="pending-offices-title">
    <div className="manager-section-head"><div><h3 id="pending-offices-title">Awaiting approval <span className="manager-count">{pendingRepresentatives.length}</span></h3><p>Choose a kitchen and approve. Names and emails come directly from registration.</p></div></div>
    {pendingRepresentatives.length?<div className="manager-pending-list">{pendingRepresentatives.map(person=><article key={person.id}>
     <div className="manager-pending-identity"><strong>{person.officeName||'Office name missing'}</strong><small>Representative: {person.name}</small><small>{person.email}</small>{!person.officeName&&<small className="manager-pending-warning">The representative must provide an office name before approval.</small>}</div>
     {person.officeName&&<div className="manager-pending-actions"><label>Assign kitchen<select aria-label={'Kitchen for '+person.officeName} value={approvalKitchens[person.id]||'kitchen-1'} onChange={event=>setApprovalKitchens(v=>({...v,[person.id]:event.target.value}))}><option value="kitchen-1">Kitchen 1</option><option value="kitchen-2">Kitchen 2</option></select></label><button type="button" disabled={busy} onClick={()=>approveRegistration(person)}>Approve &amp; assign</button></div>}
    </article>)}</div>:<p className="manager-pending-empty">No requests awaiting approval. New representative registrations will appear here.</p>}
   </section>
   <section className="office-list manager-approved-list"><div className="manager-section-head"><div><h3>Approved offices <span className="manager-count">{offices.length}</span></h3><p>Change an existing office's kitchen or active status when needed.</p></div></div>
    {offices.length?offices.map(o=><article key={o.id}><div><strong>{o.name}</strong><p>{o.customerEmail}</p><small>{o.kitchenId==='kitchen-1'?'Kitchen 1':'Kitchen 2'} · {o.active?'Active':'Inactive'}</small></div><button type="button" className="plain" onClick={()=>editOffice(o)}>Manage</button></article>):<p>No approved offices yet. An office will appear here once its registration is approved.</p>}
   </section>
   {edit&&<section className="office-editor manager-edit-office"><div className="manager-section-head"><div><h3>Manage approved office</h3><p>Keep the representative's registered details; only update their kitchen or availability.</p></div><button type="button" className="plain" onClick={()=>{setEdit(null);setForm(blank)}}>Close</button></div>
    <form onSubmit={save}>
     <div className="manager-readonly-office"><strong>{form.name}</strong><span>{form.customerEmail}</span></div>
     <label>Assigned kitchen<select value={form.kitchenId} onChange={e=>setForm(v=>({...v,kitchenId:e.target.value}))}>{(kitchens.length?kitchens:[{_id:'kitchen-1',name:'Kitchen 1'},{_id:'kitchen-2',name:'Kitchen 2'}]).map(k=><option key={k._id} value={k._id}>{k.name}</option>)}</select></label>
     <label className="check"><input type="checkbox" checked={form.active} onChange={e=>setForm(v=>({...v,active:e.target.checked}))}/> Active office</label>
     <div className="line"><button disabled={busy}>Save assignment</button><button type="button" className="plain" onClick={()=>{setEdit(null);setForm(blank)}}>Cancel</button></div>
    </form>
   </section>}
  </div>}
  {tab==='staff'&&<section className="office-staff-section manager-management">
   <span className="dash-eyebrow">KITCHEN ACCESS</span><h2>Kitchen staff</h2>
   <p>Assign registered staff accounts to Kitchen 1 or Kitchen 2. Staff must sign in again after assignment.</p>
   <form className="office-staff-form" onSubmit={assignStaff}>
    <label>Registered staff email<input type="email" required value={staffEmail} onChange={e=>setStaffEmail(e.target.value)} placeholder="kitchen@example.com"/></label>
    <label>Kitchen<select value={staffKitchen} onChange={e=>setStaffKitchen(e.target.value)}><option value="kitchen-1">Kitchen 1</option><option value="kitchen-2">Kitchen 2</option></select></label>
    <button disabled={busy}>Assign staff</button>
   </form>
   <h3>Assigned team <span className="manager-count">{staff.length}</span></h3>
   {staff.length?<div className="office-staff-list">{staff.map(member=><div key={member.id}><strong>{member.name}</strong><span>{member.email} · {member.kitchenId==='kitchen-1'?'Kitchen 1':'Kitchen 2'}</span></div>)}</div>:<p>No kitchen staff assigned yet.</p>}
  </section>}
 </div>;
}
