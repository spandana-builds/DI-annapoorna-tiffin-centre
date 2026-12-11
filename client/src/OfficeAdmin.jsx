import {useEffect,useState,useCallback} from 'react';
import {api} from './api.js';
import {DonutChart,BarChart} from './DashboardCharts.jsx';
import BriefScenario from './BriefScenario.jsx';
import {businessContext,kitchenProductionCsv} from './operationsMetrics.js';
import {kitchenHandoffText} from './kitchenHandoff.js';
import CompanyOrdersPanel from './CompanyOrdersPanel.jsx';
const blank={name:'',customerEmail:'',kitchenId:'kitchen-1',active:true};
export default function OfficeAdmin({token}){
 const [staff,setStaff]=useState([]),[staffEmail,setStaffEmail]=useState(''),[staffKitchen,setStaffKitchen]=useState('kitchen-1'),[offices,setOffices]=useState([]),[kitchens,setKitchens]=useState([]),[report,setReport]=useState(null),[date,setDate]=useState(''),[autoRefresh,setAutoRefresh]=useState(true),[lastSynced,setLastSynced]=useState(null),[form,setForm]=useState(blank),[edit,setEdit]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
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
 function editOffice(o){setEdit(o.id);setForm({name:o.name,customerEmail:o.customerEmail||'',kitchenId:o.kitchenId,active:o.active});}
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
 return <div className="office-admin">
  <div className="office-heading"><div><h2>Office orders & kitchens</h2><p>Manage office assignments and get accurate daily lunch-box counts.</p></div><div className="office-live-controls"><label className="office-refresh-toggle"><input type="checkbox" checked={autoRefresh} onChange={e=>setAutoRefresh(e.target.checked)}/> Auto-refresh every 10s</label><button className="plain" disabled={busy} onClick={()=>load().catch(e=>setError(e.message))}>Refresh now</button></div></div>
  {error&&<p role="alert" className="error">{error}</p>}{notice&&<p role="status" className="notice">{notice}</p>}
  <section className="office-counts"><div className="office-counts-top"><div><h3>Kitchen production summary</h3><p className="office-muted">Confirmed daily orders, grouped by assigned kitchen. {lastSynced?`Last refreshed ${lastSynced.toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit'})} IST`:'Waiting for first refresh'}{report?.lastOrderUpdate?' · Last order update '+new Date(report.lastOrderUpdate).toLocaleTimeString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',minute:'2-digit',second:'2-digit'})+' IST':''}</p></div><div className="office-report-controls"><label>Service date<input aria-label="Service date" type="date" value={date||report?.serviceDate||''} onChange={e=>setDate(e.target.value)}/></label><button type="button" className="office-export" disabled={!report} onClick={downloadProductionSheet}>Download kitchen sheet (CSV)</button></div></div>
   {report?<><div className="office-kpi"><div><small>TOTAL BOXES</small><strong>{report.totalBoxes}</strong></div><div><small>VEG BOXES</small><strong>{report.totalVeg}</strong></div><div><small>NON-VEG BOXES</small><strong>{report.totalNonVeg}</strong></div><div><small>OFFICES ORDERED</small><strong>{report.totalOffices}</strong></div></div>
   <CompanyOrdersPanel offices={offices} report={report}/>
   <div className="office-planning">
    <div className="office-planning-header"><span className="dash-eyebrow">OPERATIONAL PLANNING · BRIEF ASSUMPTIONS</span><h4>Daily production reference</h4></div>
    <div className="office-planning-grid">
     <div><small>Daily service reference</small><strong>250 boxes</strong><span>The brief's typical production volume, not a booking limit.</span></div>
     <div><small>Current selected-date total</small><strong>{report.totalBoxes} boxes</strong><span>{businessContext(report.totalBoxes).referencePercent}% of the 250-box reference.</span></div>
     <div><small>Loss on a wrong-count day</small><strong>₹{businessContext(report.totalBoxes).hypotheticalLossOnErrorDay.toLocaleString('en-IN')}</strong><span>15 affected boxes × ₹80 (illustrative).</span></div>
     <div><small>Historical frequency</small><strong>1 in 20 days</strong><span>Reported in the brief; not a measured app metric.</span></div>
    </div>
    {report.totalBoxes>250&&<p className="office-capacity-note">This day's orders exceed the brief's 250-box production reference by {report.totalBoxes-250}. Verify kitchen capacity; orders are not automatically rejected.</p>}
    <p className="office-planning-foot">The previous manual counting process could cause shortages or waste. The live kitchen counts above remove the need to total office orders by hand. ₹1,200 is a hypothetical error-day cost, not savings already achieved.</p>
   </div>{report.totalUnclassified>0&&<p className="office-legacy-notice">{report.totalUnclassified} older boxes have no veg/non-veg classification. Ask these offices to update their orders before the cutoff.</p>}<div className="dash-chart-grid office-charts">
  <section className="dash-chart-card"><div className="dash-chart-title"><div><h3>Meal type split</h3><p>Today's confirmed lunch-box mix</p></div></div><DonutChart centerLabel="boxes" segments={[{label:'Veg',value:report.totalVeg,color:'#245b43'},{label:'Non-veg',value:report.totalNonVeg,color:'#d0a36a'},{label:'Unclassified',value:report.totalUnclassified,color:'#a6acb0'}]}/></section>
  <section className="dash-chart-card"><div className="dash-chart-title"><div><h3>Kitchen production</h3><p>Boxes assigned to each kitchen</p></div></div><BarChart items={report.kitchens.map((k,i)=>({label:k.name,value:k.boxes,color:i===0?'#245b43':'#d0a36a'}))}/></section>
 </div>
   <div className="office-kitchens">{report.kitchens.map(k=><article key={k.id}><div className="office-kitchen-head"><h4>{k.name}</h4><button type="button" className="office-copy" onClick={()=>copyKitchenSummary(k)}>Copy kitchen summary</button></div><strong>{k.boxes} boxes</strong><div className="office-diet-summary"><span>Veg: <strong>{k.vegCount}</strong></span><span>Non-veg: <strong>{k.nonVegCount}</strong></span>{k.unclassifiedBoxes>0&&<span>Unclassified: <strong>{k.unclassifiedBoxes}</strong></span>}</div><p>{k.offices} {k.offices===1?'office':'offices'}</p>{k.orders.map(o=><div className="office-kitchen-line" key={o.id}><span>{o.officeName}<small>{o.vegCount==null?'Unclassified':o.vegCount+' veg · '+o.nonVegCount+' non-veg'}</small></span><strong>{o.boxes}</strong></div>)}</article>)}</div></>:<p>Loading counts…</p>}
  </section>
  <section className="office-staff-section">
   <span className="dash-eyebrow">KITCHEN ACCESS</span><h3>Kitchen staff accounts</h3>
   <p>Staff register with an email like an office representative. Assign their account below. Staff then sign in again and see only their assigned kitchen's production counts.</p>
   <form className="office-staff-form" onSubmit={assignStaff}>
    <label>Registered staff email<input type="email" required value={staffEmail} onChange={e=>setStaffEmail(e.target.value)} placeholder="kitchen@example.com"/></label>
    <label>Kitchen<select value={staffKitchen} onChange={e=>setStaffKitchen(e.target.value)}><option value="kitchen-1">Kitchen 1</option><option value="kitchen-2">Kitchen 2</option></select></label>
    <button disabled={busy}>Assign staff</button>
   </form>
   {staff.length>0&&<div className="office-staff-list">{staff.map(member=><div key={member.id}><strong>{member.name}</strong><span>{member.email} · {member.kitchenId==='kitchen-1'?'Kitchen 1':'Kitchen 2'}</span></div>)}</div>}
  </section>
  <BriefScenario/>
  <div className="office-admin-grid">
    <section className="office-editor"><span className="dash-eyebrow">OFFICE DIRECTORY</span><h3>{edit?'Edit office':'Register an office'}</h3><p>Link an existing office representative account to one kitchen.</p>
     <form onSubmit={save}><label>Office name<input required minLength={2} maxLength={120} value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/></label>
      <label>Registered representative email<input required type="email" value={form.customerEmail} onChange={e=>setForm(f=>({...f,customerEmail:e.target.value}))} placeholder="office@example.com"/></label>
      <label>Assigned kitchen<select value={form.kitchenId} onChange={e=>setForm(f=>({...f,kitchenId:e.target.value}))}>{(kitchens.length?kitchens:[{_id:'kitchen-1',name:'Kitchen 1'},{_id:'kitchen-2',name:'Kitchen 2'}]).map(k=><option key={k._id} value={k._id}>{k.name}</option>)}</select></label>
      {edit&&<label className="check"><input type="checkbox" checked={form.active} onChange={e=>setForm(f=>({...f,active:e.target.checked}))}/> Active office</label>}
      <div className="line"><button disabled={busy}>{edit?'Save office':'Add office'}</button>{edit&&<button type="button" className="plain" onClick={()=>{setEdit(null);setForm(blank)}}>Cancel</button>}</div>
     </form></section>
    <section className="office-list"><span className="dash-eyebrow">ASSIGNMENTS</span><h3>Registered offices</h3>{offices.length?offices.map(o=><article key={o.id}><div><strong>{o.name}</strong><p>{o.customerEmail} · {o.kitchenId==='kitchen-1'?'Kitchen 1':'Kitchen 2'}</p><small>{o.active?'Active':'Inactive'}</small></div><button className="plain" onClick={()=>editOffice(o)}>Edit</button></article>):<p>No offices yet. Register an office to begin receiving lunch-box orders.</p>}</section>
  </div>
 </div>;
}
