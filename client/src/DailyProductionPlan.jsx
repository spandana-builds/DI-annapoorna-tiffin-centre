import {dailyProductionPlan} from './productionPlanning.js';

export default function DailyProductionPlan({report}){
 if(!report)return null;
 const plan=dailyProductionPlan(report);
 const isOver=plan.aboveReference>0;
 return <section className="daily-production-plan" aria-labelledby="production-plan-title">
  <div className="daily-production-head">
   <div>
    <span className="dash-eyebrow">DAILY LUNCH PRODUCTION · MYSURU</span>
    <h3 id="production-plan-title">Two kitchens. One production plan.</h3>
    <p>Based on confirmed office lunch-box orders for {report.serviceDate}.</p>
   </div>
   <div className="daily-reference"><strong>250</strong><span>typical boxes per day</span></div>
  </div>
  <div className="daily-production-count">
   <div><span>Confirmed lunch boxes</span><strong>{plan.total}<small> / {plan.reference} typical</small></strong></div>
   <span className={isOver?'production-variance over':'production-variance'}>
    {isOver?`${plan.aboveReference} above typical volume`:`${plan.remaining} below typical volume`}
   </span>
  </div>
  <div className="daily-progress" role="progressbar" aria-label="Confirmed orders compared with typical daily volume" aria-valuemin={0} aria-valuemax={250} aria-valuenow={Math.min(plan.total,250)}>
   <div className={isOver?'daily-progress-fill over':'daily-progress-fill'} style={{width:plan.progress+'%'}}/>
  </div>
  <p className="daily-plan-disclaimer">The 250-box figure describes the client's usual daily output, not a maximum order limit. Each kitchen's capacity is not specified.</p>
  <div className="daily-kitchen-grid">
   {plan.kitchens.map(k=><article key={k.id} className="daily-kitchen-card">
    <div className="daily-kitchen-title"><span className="daily-kitchen-symbol" aria-hidden="true">▥</span><div><strong>{k.name}</strong><small>{k.offices} {k.offices===1?'office':'offices'} ordered</small></div></div>
    <div className="daily-kitchen-count"><strong>{k.boxes}</strong><span>lunch boxes</span></div>
    <div className="daily-kitchen-types"><span>Veg <strong>{k.veg}</strong></span><span>Non-veg <strong>{k.nonVeg}</strong></span>{k.unclassified>0&&<span>Unclassified <strong>{k.unclassified}</strong></span>}</div>
    <div className="daily-share"><div style={{width:k.share+'%'}}/></div>
    <small>{k.share}% of today's confirmed lunch boxes</small>
   </article>)}
  </div>
  {isOver&&<p className="office-capacity-note" role="status">Today's confirmed orders are {plan.aboveReference} boxes above the usual 250-box volume. The manager should verify kitchen preparation capacity; valid orders remain accepted before 10:00 AM IST.</p>}
 </section>;
}
