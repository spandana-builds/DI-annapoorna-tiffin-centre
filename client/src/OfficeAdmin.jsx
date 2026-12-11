import {useEffect,useState,useCallback} from 'react';
import {api} from './api.js';
import {DonutChart,BarChart} from './DashboardCharts.jsx';
const blank={name:'',customerEmail:'',kitchenId:'kitchen-1',active:true};
export default function OfficeAdmin({token}){
 const [offices,setOffices]=useState([]),[kitchens,setKitchens]=useState([]),[report,setReport]=useState(null),[date,setDate]=useState(''),[form,setForm]=useState(blank),[edit,setEdit]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{
  const [o,k,r]=await Promise.all([api('/admin/offices',{token}),api('/admin/kitchens',{token}),api('/admin/kitchen-counts'+(date?'?date='+encodeURIComponent(date):''),{token})]);
  setOffices(o.offices);setKitchens(k.kitchens);setReport(r.report);
 },[token,date]);
 useEffect(()=>{load().catch(e=>setError(e.message))},[load]);
 async function save(e){e.preventDefault();setBusy(true);setError('');setNotice('');try{
  await api('/admin/offices'+(edit?'/'+edit:''),{token,method:edit?'PUT':'POST',body:form});
  setEdit(null);setForm(blank);await load();setNotice('Office assignment saved.');
 }catch(err){setError(err.message)}finally{setBusy(false)}}
 function editOffice(o){setEdit(o.id);setForm({name:o.name,customerEmail:o.customerEmail||'',kitchenId:o.kitchenId,active:o.active});}
 return <div className="office-admin">
  <div className="office-heading"><div><h2>Office orders & kitchens</h2><p>Manage office assignments and get accurate daily lunch-box counts.</p></div><button className="plain" disabled={busy} onClick={()=>load().catch(e=>setError(e.message))}>Refresh</button></div>
  {error&&<p role="alert" className="error">{error}</p>}{notice&&<p role="status" className="notice">{notice}</p>}
  <section className="office-counts"><div className="office-counts-top"><h3>Kitchen production summary</h3><label>Service date<input aria-label="Service date" type="date" value={date||report?.serviceDate||''} onChange={e=>setDate(e.target.value)}/></label></div>
   {report?<><div className="office-kpi"><div><small>TOTAL BOXES</small><strong>{report.totalBoxes}</strong></div><div><small>VEG BOXES</small><strong>{report.totalVeg}</strong></div><div><small>NON-VEG BOXES</small><strong>{report.totalNonVeg}</strong></div><div><small>OFFICES ORDERED</small><strong>{report.totalOffices}</strong></div></div>{report.totalUnclassified>0&&<p className="office-legacy-notice">{report.totalUnclassified} older boxes have no veg/non-veg classification. Ask these offices to update their orders before the cutoff.</p>}<div className="dash-chart-grid office-charts">
  <section className="dash-chart-card"><div className="dash-chart-title"><div><h3>Meal type split</h3><p>Today's confirmed lunch-box mix</p></div></div><DonutChart centerLabel="boxes" segments={[{label:'Veg',value:report.totalVeg,color:'#245b43'},{label:'Non-veg',value:report.totalNonVeg,color:'#d0a36a'},{label:'Unclassified',value:report.totalUnclassified,color:'#a6acb0'}]}/></section>
  <section className="dash-chart-card"><div className="dash-chart-title"><div><h3>Kitchen production</h3><p>Boxes assigned to each kitchen</p></div></div><BarChart items={report.kitchens.map((k,i)=>({label:k.name,value:k.boxes,color:i===0?'#245b43':'#d0a36a'}))}/></section>
 </div>
   <div className="office-kitchens">{report.kitchens.map(k=><article key={k.id}><h4>{k.name}</h4><strong>{k.boxes} boxes</strong><div className="office-diet-summary"><span>Veg: <strong>{k.vegCount}</strong></span><span>Non-veg: <strong>{k.nonVegCount}</strong></span>{k.unclassifiedBoxes>0&&<span>Unclassified: <strong>{k.unclassifiedBoxes}</strong></span>}</div><p>{k.offices} {k.offices===1?'office':'offices'}</p>{k.orders.map(o=><div className="office-kitchen-line" key={o.id}><span>{o.officeName}<small>{o.vegCount==null?'Unclassified':o.vegCount+' veg · '+o.nonVegCount+' non-veg'}</small></span><strong>{o.boxes}</strong></div>)}</article>)}</div></>:<p>Loading counts…</p>}
  </section>
  <div className="office-admin-grid">
    <section className="office-editor"><span className="dash-eyebrow">OFFICE DIRECTORY</span><h3>{edit?'Edit office':'Register an office'}</h3><p>Link an existing customer account to one kitchen.</p>
     <form onSubmit={save}><label>Office name<input required minLength={2} maxLength={120} value={form.name} onChange={e=>setForm(f=>({...f,name:e.target.value}))}/></label>
      <label>Registered customer email<input required type="email" value={form.customerEmail} onChange={e=>setForm(f=>({...f,customerEmail:e.target.value}))} placeholder="office@example.com"/></label>
      <label>Assigned kitchen<select value={form.kitchenId} onChange={e=>setForm(f=>({...f,kitchenId:e.target.value}))}>{(kitchens.length?kitchens:[{_id:'kitchen-1',name:'Kitchen 1'},{_id:'kitchen-2',name:'Kitchen 2'}]).map(k=><option key={k._id} value={k._id}>{k.name}</option>)}</select></label>
      {edit&&<label className="check"><input type="checkbox" checked={form.active} onChange={e=>setForm(f=>({...f,active:e.target.checked}))}/> Active office</label>}
      <div className="line"><button disabled={busy}>{edit?'Save office':'Add office'}</button>{edit&&<button type="button" className="plain" onClick={()=>{setEdit(null);setForm(blank)}}>Cancel</button>}</div>
     </form></section>
    <section className="office-list"><span className="dash-eyebrow">ASSIGNMENTS</span><h3>Registered offices</h3>{offices.length?offices.map(o=><article key={o.id}><div><strong>{o.name}</strong><p>{o.customerEmail} · {o.kitchenId==='kitchen-1'?'Kitchen 1':'Kitchen 2'}</p><small>{o.active?'Active':'Inactive'}</small></div><button className="plain" onClick={()=>editOffice(o)}>Edit</button></article>):<p>No offices yet. Register an office to begin receiving lunch-box orders.</p>}</section>
  </div>
 </div>;
}
