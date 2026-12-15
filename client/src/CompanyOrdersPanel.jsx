import {useMemo,useState} from 'react';
import {companyOrderRows,companyOrderSummary,filterCompanyOrders} from './companyOrders.js';

const labels={
 confirmed:'Confirmed',
 pending:'Not ordered',
 unclassified:'Needs classification',
 inactive:'Inactive'
};
function whenIST(value){
 if(!value)return '—';
 const date=new Date(value);
 if(Number.isNaN(date.getTime()))return '—';
 return date.toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',
  hour:'2-digit',minute:'2-digit',hour12:true})+' IST';
}
export default function CompanyOrdersPanel({offices,report}){
 const [search,setSearch]=useState('');
 const [status,setStatus]=useState('all');
 const [kitchen,setKitchen]=useState('all');
 const rows=useMemo(()=>companyOrderRows(offices,report),[offices,report]);
 const summary=useMemo(()=>companyOrderSummary(rows),[rows]);
 const shown=useMemo(()=>filterCompanyOrders(rows,{search,kitchen,status}),[rows,search,kitchen,status]);
 if(!report)return null;
 return <section className="manager-orders" aria-labelledby="company-orders-title">
  <div className="manager-orders-heading">
   <div><span className="dash-eyebrow">OFFICE-WISE ORDERS</span>
    <h3 id="company-orders-title">Company orders at a glance</h3>
    <p>Saved orders for <strong>{report.serviceDate}</strong>. Unsubmitted offices are listed for follow-up, not counted as boxes.</p>
   </div>
   <div className="manager-order-count"><strong>{summary.ordered}/{summary.registered}</strong><span>active offices ordered</span></div>
  </div>
  <div className="manager-order-highlights" aria-label="Order completion summary">
   <div><small>Confirmed offices</small><strong>{summary.ordered}</strong></div>
   <div><small>Awaiting orders</small><strong>{summary.pending}</strong></div>
   <div><small>Unclassified orders</small><strong>{summary.unclassified}</strong></div>
  </div>
  <div className="manager-order-controls">
   <label>Search company<input type="search" value={search} onChange={event=>setSearch(event.target.value)}
    placeholder="Office name or email" aria-label="Search company orders"/></label>
   <label>Kitchen<select value={kitchen} onChange={event=>setKitchen(event.target.value)} aria-label="Filter by kitchen">
    <option value="all">Both kitchens</option>
    {(report.kitchens||[]).map(k=><option key={k.id} value={k.id}>{k.name}</option>)}
   </select></label>
   <label>Order status<select value={status} onChange={event=>setStatus(event.target.value)} aria-label="Filter by order status">
    <option value="all">All statuses</option>
    <option value="ordered">Orders received</option>
    <option value="pending">Not ordered</option>
    <option value="unclassified">Unclassified</option>
    <option value="inactive">Inactive offices</option>
   </select></label>
  </div>
  <div className="manager-order-table-scroll">
   <table className="manager-order-table">
    <thead><tr><th scope="col">Office / company</th><th scope="col">Kitchen</th><th scope="col">Status</th>
     <th scope="col" className="manager-num">Veg</th><th scope="col" className="manager-num">Non-veg</th>
     <th scope="col" className="manager-num">Jain</th><th scope="col" className="manager-num">Boxes</th><th scope="col">Order time / notes</th></tr></thead>
    <tbody>{shown.map(row=><tr key={row.id}>
     <td><strong>{row.name}</strong>{row.email&&<small>{row.email}</small>}</td>
     <td>{row.kitchenName}</td>
     <td><span className={'manager-order-status manager-order-status-'+row.state}>{labels[row.state]}</span></td>
     <td className="manager-num">{row.vegCount??'—'}</td>
     <td className="manager-num">{row.nonVegCount??'—'}</td>
     <td className="manager-num">{row.jainCount??'—'}</td><td className="manager-num manager-total-cell">{row.state==='pending'||row.state==='inactive'?'—':row.boxes}</td>
     <td><small>{whenIST(row.updatedAt||row.placedAt)}</small>{row.notes&&<span className="manager-order-note">{row.notes}</span>}</td>
    </tr>)}</tbody>
   </table>
  </div>
  {!shown.length&&<p className="manager-order-empty">No offices match these filters.</p>}
  <div className="manager-order-foot">
   <span>Showing {shown.length} of {rows.length} offices</span>
   <span>Production totals include confirmed orders only. Late orders are not accepted.</span>
  </div>
 </section>;
}
