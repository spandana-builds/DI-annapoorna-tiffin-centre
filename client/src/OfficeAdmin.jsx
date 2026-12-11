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
 const [staff,setStaff]=useState([]),[staffEmail,setStaffEmail]=useState(''),[staffKitchen,setStaffKitchen]=useState('kitchen-1'),[offices,setOffices]=useState([]),[kitchens,setKitchens]=useState([]),[report,setReport]=useState(null),[date,setDate]=useState(''),[autoRefresh,setAutoRefresh]=useState(true),[lastSynced,setLastSynced]=useState(null),[form,setForm]=useState(blank),[edit,setEdit]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const activeOffices=offices.filter(o=>o.active).length;
 const pendingOffices=Math.max(0,activeOffices-(report?.totalOffices||0));
 const loadReport=useCallback(async()=>{
  const r=await api('/admin/kitchen-counts'+(date?'?date='+encodeURIComponent(date):''),{token});
  setReport(r.report);setLastSynced(new Date());
 },[token,date]);
 const load=useCallback(async()=>{
  const [o,k,team]=await Promise.all([api('/admin/offices',{token}),api('/admin/kitchens',{token}),api('/admin/kitchen-staff',{token})]);
  setOffices(o.offices);setKitchens(k.kitchens);setStaff(team.staff);
  await loadReport();
 },[token,loadReport]);
 useEffect(()=>{load().catch(e=>setError(e.message))},[load]);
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
   {tabs.map(item=><button key={item.id} type="button" className={tab===item.id?'manager-tab is-selected':'manager-tab'} aria-current={tab===item.id?'page':undefined} onClick={()=>{setTab(item.id);setError('');setNotice('')}}>{item.label}</button>)}
  </nav>
  {error&&<p role="alert" className="error">{error}</p>}
  {notice&&<p role="status" className="notice">{notice}</p>}
  {(tab==='overview'||tab==='orders'||tab==='kitchens')&&<div className="manager-toolbar">
   <div className="manager-toolbar-copy"><h2>{tab==='overview'?'Daily overview':tab==='orders'?'Office orders':'Kitchen production'}</h2><p>{tab==='overview'?'The numbers that matter, without the clutter.':tab==='orders'?'Review which offices have ordered and which still need a reminder.':'Prepare exact veg and non-veg counts for each kitchen.'}</p></div>
   <div className="manager-toolbar-actions">
    <label>Service date<input aria-label="Service date" type="date" value={date||report?.serviceDate||''} onChange={e=>setDate(e.target.value)}/></label>
    <button type="button" className="plain" disabled={busy} onClick={()=>load().catch(e=>setError(e.message))}>Refresh</button>
    <button type="button" className="office-export" disabled={!report} onClick={downloadProductionSheet}>Export CSV</button>
   </div>
  </div>}
  {tab==='overview'&&<div className="manager-overview">
   <div className="manager-live-strip">
    <span><span className="manager-live-dot" aria-hidden="true"/> Confirmed orders</span>
    <span>{lastSynced?'Updated '+lastSynced.toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit'})+' IST':'Loading counts…'}</span>
    <label className="office-refresh-toggle"><input type="checkbox" checked={autoRefresh} onChange={e=>setAutoRefresh(e.target.checked)}/> Auto-refresh</label>
   </div>
   {report?<>
    <div className="manager-kpis" aria-label="Daily lunch order totals">
     <article className="manager-kpi manager-kpi-primary"><small>Confirmed lunch boxes</small><strong>{report.totalBoxes}</strong><span>Typical daily volume: 250</span></article>
     <article className="manager-kpi"><small>Vegetarian</small><strong>{report.totalVeg}</strong><span>Confirmed veg boxes</span></article>
     <article className="manager-kpi"><small>Non-vegetarian</small><strong>{report.totalNonVeg}</strong><span>Confirmed non-veg boxes</span></article>
     <article className="manager-kpi"><small>Offices ordered</small><strong>{report.totalOffices}<small> / {activeOffices}</small></strong><span>{pendingOffices?`${pendingOffices} awaiting orders`:'All active offices covered'}</span></article>
    </div>
    {report.totalBoxes>250&&<p className="office-capacity-note" role="status">Orders exceed the usual 250-box reference by {report.totalBoxes}. Confirm preparation capacity with both kitchens.</p>}
    {report.totalUnclassified>0&&<p className="office-legacy-notice" role="status">{report.totalUnclassified} older boxes are missing a veg/non-veg classification.</p>}
    <section className="manager-glance" aria-labelledby="manager-glance-title">
     <div className="manager-section-head"><div><span className="dash-eyebrow">PRODUCTION SNAPSHOT</span><h3 id="manager-glance-title">Your two kitchens</h3><p>Confirmed orders assigned to each kitchen.</p></div><button type="button" className="plain" onClick={()=>setTab('kitchens')}>Open kitchen details</button></div>
     <div className="manager-glance-grid">{report.kitchens.map(k=><article key={k.id} className="manager-glance-kitchen">
      <div><strong>{k.name}</strong><span>{k.offices} {k.offices===1?'office':'offices'}</span></div>
      <strong className="manager-glance-total">{k.boxes}<small> boxes</small></strong>
      <div className="manager-glance-split"><span>Veg <b>{k.vegCount}</b></span><span>Non-veg <b>{k.nonVegCount}</b></span></div>
     </article>)}</div>
    </section>
    {pendingOffices>0&&<div className="manager-followup"><div><strong>{pendingOffices} {pendingOffices===1?'office hasn’t':'offices haven’t'} ordered</strong><p>See who still needs a follow-up before the 10:00 AM cutoff.</p></div><button type="button" className="plain" onClick={()=>setTab('orders')}>View office orders</button></div>}
    <section className="manager-reference" aria-label="Typical daily volume">
     <div><strong>{Math.round(report.totalBoxes/250*100)}%</strong><span>of typical 250-box daily volume</span></div>
     <div className="manager-reference-track"><div style={{width:Math.min(100,report.totalBoxes/250*100)+'%'}}/></div>
     <span>250 is a planning reference, not an order limit.</span>
    </section>
    <button type="button" className="manager-text-link" onClick={()=>setTab('orders')}>View company-wise orders →</button>
    <div className="manager-optional"><button type="button" className="manager-text-link" onClick={()=>setShowExample(value=>!value)} aria-expanded={showExample}>{showExample?'Hide':'Show'} original sprint example</button>{showExample&&<BriefScenario/>}</div>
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
      <div className="manager-kitchen-split"><span>Veg <strong>{k.vegCount}</strong></span><span>Non-veg <strong>{k.nonVegCount}</strong></span>{k.unclassifiedBoxes>0&&<span>Unclassified <strong>{k.unclassifiedBoxes}</strong></span>}</div>
      <button type="button" className="office-copy" onClick={()=>copyKitchenSummary(k)}>Copy kitchen summary</button>
      {showHandoff&&<div className="manager-kitchen-orders">{k.orders.length?k.orders.map(o=><div key={o.id}><span>{o.officeName}<small>{o.vegCount==null?'Unclassified':o.vegCount+' veg · '+o.nonVegCount+' non-veg'}</small></span><strong>{o.boxes}</strong></div>):<p>No confirmed orders.</p>}</div>}
     </article>)}</div>
    </section>

   </>:<div className="manager-empty">Loading kitchen production…</div>}
  </div>}
  {tab==='offices'&&<div className="manager-management">
   <div className="manager-section-head"><div><span className="dash-eyebrow">OFFICE DIRECTORY</span><h2>Office assignments</h2><p>Manage registered offices and their kitchen destinations.</p></div></div>
   <div className="office-admin-grid">
    <section className="office-editor"><h3>{edit?'Edit office':'Add an office'}</h3><p>Link a registered office representative to one kitchen.</p>
     <form onSubmit={save}><label>Office name<input required minLength={2} maxLength={120} value={form.name} onChange={e=>setForm(v=>({...v,name:e.target.value}))}/></label>
      <label>Representative email<input required type="email" value={form.customerEmail} onChange={e=>setForm(v=>({...v,customerEmail:e.target.value}))} placeholder="office@example.com"/></label>
      <label>Assigned kitchen<select value={form.kitchenId} onChange={e=>setForm(v=>({...v,kitchenId:e.target.value}))}>{(kitchens.length?kitchens:[{_id:'kitchen-1',name:'Kitchen 1'},{_id:'kitchen-2',name:'Kitchen 2'}]).map(k=><option key={k._id} value={k._id}>{k.name}</option>)}</select></label>
      {edit&&<label className="check"><input type="checkbox" checked={form.active} onChange={e=>setForm(v=>({...v,active:e.target.checked}))}/> Active office</label>}
      <div className="line"><button disabled={busy}>{edit?'Save changes':'Add office'}</button>{edit&&<button type="button" className="plain" onClick={()=>{setEdit(null);setForm(blank)}}>Cancel</button>}</div>
     </form>
    </section>
    <section className="office-list"><h3>Registered offices <span className="manager-count">{offices.length}</span></h3>
     {offices.length?offices.map(o=><article key={o.id}><div><strong>{o.name}</strong><p>{o.customerEmail}</p><small>{o.kitchenId==='kitchen-1'?'Kitchen 1':'Kitchen 2'} · {o.active?'Active':'Inactive'}</small></div><button type="button" className="plain" onClick={()=>editOffice(o)}>Edit</button></article>):<p>No offices yet. Register an office to begin receiving lunch-box orders.</p>}
    </section>
   </div>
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
