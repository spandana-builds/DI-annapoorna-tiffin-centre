const palette=['#245b43','#ddac6c','#719a81','#c77959','#547b9b','#9a90ac'];
const clean=v=>Math.max(0,Number(v)||0);
export function DonutChart({segments,centerLabel='Total',emptyLabel='No data yet'}){
 const values=segments.map(s=>({...s,value:clean(s.value)}));
 const total=values.reduce((sum,s)=>sum+s.value,0);
 let current=0;
 const gradient=total?values.filter(s=>s.value>0).map(s=>{
  const start=current/total*100;
  current+=s.value;
  return `${s.color} ${start}% ${current/total*100}%`;
 }).join(', '):'';
 return <div className="dash-donut-layout">
  <div className="dash-donut" role="img" aria-label={total?values.map(s=>s.label+': '+s.value).join(', '):emptyLabel}
   style={{background:total?`conic-gradient(${gradient})`:'conic-gradient(#e5ebe3 0% 100%)'}}>
    <div className="dash-donut-hole"><strong>{total}</strong><small>{centerLabel}</small></div>
  </div>
  <div className="dash-legend">{values.map(s=><div className="dash-legend-row" key={s.label}><span className="dash-legend-dot" style={{background:s.color}}/><span>{s.label}</span><strong>{s.value}</strong></div>)}</div>
 </div>;
}
export function BarChart({items,format=v=>v,emptyLabel='No data yet',valueLabel='Count'}){
 const values=items.map(i=>({...i,value:clean(i.value)}));
 const max=Math.max(0,...values.map(i=>i.value));
 return <div className="dash-bars" role="img" aria-label={values.map(v=>v.label+': '+format(v.value)).join(', ')||emptyLabel}>
  {max===0?<p className="dash-empty">{emptyLabel}</p>:values.map((v,i)=><div className="dash-bar-row" key={v.label}>
   <span className="dash-bar-label">{v.label}</span>
   <div className="dash-bar-track"><div className="dash-bar-fill" style={{width:(v.value/max*100)+'%',background:v.color||palette[i%palette.length]}}/></div>
   <strong title={valueLabel}>{format(v.value)}</strong>
  </div>)}
 </div>;
}
export const chartColors=palette;
