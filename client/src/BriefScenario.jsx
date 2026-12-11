import {useState} from 'react';
import {DonutChart,BarChart} from './DashboardCharts.jsx';
import {calculateSampleScenario} from './briefScenario.js';

const scenario=calculateSampleScenario();
export default function BriefScenario(){
 const [expanded,setExpanded]=useState(false);
 return <section className="brief-demo">
  <div className="brief-demo-heading">
   <div><span className="dash-eyebrow">SPRINT BRIEF · READ-ONLY EXAMPLE</span><h3>Try the four sample orders</h3><p>See how the 10:00 AM IST cutoff changes kitchen production. These are example calculations, not saved orders.</p></div>
   <button type="button" className="brief-demo-toggle" aria-expanded={expanded} onClick={()=>setExpanded(v=>!v)}>{expanded?'Hide example':'View example'} <span aria-hidden="true">{expanded?'−':'+'}</span></button>
  </div>
  {expanded&&<div className="brief-demo-content">
   <div className="brief-demo-stats"><div><small>Accepted boxes</small><strong>{scenario.totalBoxes}</strong></div><div><small>Veg</small><strong>{scenario.totalVeg}</strong></div><div><small>Non-veg</small><strong>{scenario.totalNonVeg}</strong></div><div><small>Rejected orders</small><strong>{scenario.rejectedOrders}</strong></div></div>
   <div className="brief-demo-table-wrap"><table className="brief-demo-table"><thead><tr><th scope="col">Office</th><th scope="col">Time (IST)</th><th scope="col">Veg</th><th scope="col">Non-veg</th><th scope="col">Status</th></tr></thead><tbody>{scenario.rows.map(row=><tr key={row.office}><td>{row.office}</td><td>{row.time}</td><td>{row.vegCount}</td><td>{row.nonVegCount}</td><td><span className={row.accepted?'brief-status-accepted':'brief-status-late'}>{row.accepted?'Accepted':'Late · rejected'}</span></td></tr>)}</tbody></table></div>
   <div className="dash-chart-grid brief-demo-charts"><section className="dash-chart-card"><div className="dash-chart-title"><div><h3>Accepted meal mix</h3><p>Rejected boxes excluded</p></div></div><DonutChart centerLabel="boxes" segments={[{label:'Veg',value:scenario.totalVeg,color:'#245b43'},{label:'Non-veg',value:scenario.totalNonVeg,color:'#d0a36a'}]}/></section><section className="dash-chart-card"><div className="dash-chart-title"><div><h3>Example kitchen totals</h3><p>Kitchen assignments are illustrative</p></div></div><BarChart items={scenario.kitchens.map(k=>({label:k.name,value:k.boxes}))}/></section></div>
   <p className="brief-demo-disclaimer">The example uses the sample times from the sprint brief and assumes Hebbal + Saraswathipuram go to Kitchen 1 and Hospital + Law College go to Kitchen 2. No real customer records are created. Actual orders still require registered office accounts and must pass the live server-side cutoff.</p>
  </div>}
 </section>;
}
