import {useEffect,useState,useCallback} from 'react';
import {api} from './api.js';
export default function OfficePortal({token}){
 const [data,setData]=useState(null),[veg,setVeg]=useState(''),[nonVeg,setNonVeg]=useState(''),[jain,setJain]=useState('0'),[notes,setNotes]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const refresh=useCallback(async()=>{
  const result=await api('/offices/my',{token});
  setData(result);
  return result;
 },[token]);
 useEffect(()=>{
  let active=true;
  refresh().then(result=>{
   if(!active)return;
   setVeg(result.currentOrder?.vegCount==null?'':String(result.currentOrder.vegCount));
   setNonVeg(result.currentOrder?.nonVegCount==null?'':String(result.currentOrder.nonVegCount));
   setJain(String(result.currentOrder?.jainCount??0));
   setNotes(result.currentOrder?.notes||'');
  }).catch(e=>{if(active)setError(e.message)});
  const poll=()=>{if(document.visibilityState==='visible')refresh().catch(e=>{if(active)setError(e.message)})};
  const timer=setInterval(poll,10000);
  document.addEventListener('visibilitychange',poll);
  window.addEventListener('focus',poll);
  return ()=>{active=false;clearInterval(timer);document.removeEventListener('visibilitychange',poll);window.removeEventListener('focus',poll)};
 },[refresh]);
 async function submit(event){event.preventDefault();setBusy(true);setError('');setNotice('');try{
  const result=await api('/offices/order',{token,method:'POST',body:{vegCount:Number(veg),nonVegCount:Number(nonVeg),jainCount:Number(jain),notes}});
  const updated=await api('/offices/my',{token});setData(updated);
  setNotice(result.updated?'Today’s office order updated.':'Office order saved for the kitchen.');
 }catch(e){setError(e.message);refresh().catch(()=>{})}finally{setBusy(false)}}
 return <section className="office-portal panel">
  <div className="office-order-hero">
   <div><span className="cart-eyebrow">DAILY OFFICE LUNCH</span><h1>Let's plan your lunch.</h1>
    <p className="office-intro">One accurate order for your office. Your kitchen gets the exact veg, non-veg and Jain counts.</p>
    <span className="order-hero-pill"><span aria-hidden="true">◷</span> Order before 10:00 AM IST</span>
   </div>
   <div className="order-hero-mark"><img src="https://images.jdmagicbox.com/justdial/icons/website/dishes/south_indian_veg_thali.jpg" alt="Real Karnataka lunch served with rice and traditional side dishes" loading="lazy" referrerPolicy="no-referrer"/></div>
  </div>
  {error&&<p role="alert" className="error">{error}</p>}{notice&&<p role="status" className="notice">{notice}</p>}
  {!data&&!error&&<p>Loading office details…</p>}
  {data&&!data.office&&<div className="office-empty"><h2>Office approval pending</h2><p>{data.pendingOfficeName?<>Your request for <strong>{data.pendingOfficeName}</strong> is registered. </>:'Your account is registered. '}The manager will review your office and assign Kitchen 1 or Kitchen 2 before you can order.</p><p className="office-muted">Once approved, refresh this page to access lunch ordering.</p></div>}
  {data?.office&&<><div className="office-facts"><div><small>OFFICE</small><strong>{data.office.name}</strong></div><div><small>KITCHEN</small><strong>{data.office.kitchenId==='kitchen-1'?'Kitchen 1':'Kitchen 2'}</strong></div><div><small>SERVICE DATE</small><strong>{data.window.businessDate}</strong></div></div>
   <div className={data.window.open?'office-window-open':'cart-cutoff-note'} role="status">{data.window.message}</div>
   {data.capacity&&<div className="office-available-capacity" role="status"><div><small>DAILY KITCHEN CAPACITY · BOTH KITCHENS</small><strong>{data.capacity.available} boxes available</strong></div><span>{data.capacity.confirmed} / {data.capacity.limit} confirmed</span></div>}
   {data.capacity&&data.capacity.available===0&&<p className="office-capacity-note">Today's kitchen capacity is full. New orders cannot be accepted, but an existing office may reduce or correct its saved order before 10:00 AM IST.</p>}
   {data.currentOrder&&<p className="office-confirmation">Today's saved count: <strong>{data.currentOrder.boxes} boxes</strong> {data.currentOrder.vegCount!=null&&data.currentOrder.nonVegCount!=null?<span>({data.currentOrder.vegCount} veg, {data.currentOrder.nonVegCount} non-veg, {data.currentOrder.jainCount??0} Jain)</span>:<span>(previously saved without a dietary breakdown — enter meal quantities to update)</span>}</p>}
   <form onSubmit={submit}><div className="office-diet-grid"><label className="meal-quantity-card"><span className="meal-quantity-head"><img src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSwuOnmW1Lez89vxI8homAwiH_jlo5tkhvnyomNlM8gyepbbZ-MiwbHMnw0&s=10" alt="Karnataka vegetarian lunch with rice and vegetables" loading="lazy" className="meal-illustration" referrerPolicy="no-referrer"/><span><strong>Vegetarian lunch</strong><small>Veg lunch boxes</small></span></span><input aria-label="Veg lunch boxes" type="number" min="0" max="500" step="1" required value={veg} onChange={e=>setVeg(e.target.value)} placeholder="40"/></label><label className="meal-quantity-card"><span className="meal-quantity-head"><img src="https://commons.wikimedia.org/wiki/Special:FilePath/South_Indian_Chicken_curry.jpg?width=600" alt="Photograph of South Indian chicken curry served with rice" loading="lazy" className="meal-illustration" referrerPolicy="no-referrer"/><span><strong>Non-vegetarian lunch</strong><small>Non-veg lunch boxes</small></span></span><input aria-label="Non-veg lunch boxes" type="number" min="0" max="500" step="1" required value={nonVeg} onChange={e=>setNonVeg(e.target.value)} placeholder="20"/></label><label className="meal-quantity-card"><span className="meal-quantity-head"><span><strong>Jain lunch</strong><small>Jain lunch boxes</small></span></span><input aria-label="Jain lunch boxes" type="number" min="0" max="500" step="1" required value={jain} onChange={e=>setJain(e.target.value)} placeholder="0"/></label></div><div className="office-order-total" aria-live="polite"><span>Total lunch boxes</span><strong>{veg!==''&&nonVeg!==''&&Number.isInteger(Number(veg))&&Number.isInteger(Number(nonVeg))&&jain!==''&&Number.isInteger(Number(jain))?Number(veg)+Number(nonVeg)+Number(jain):'—'}</strong></div>
   {data.capacity&&veg!==''&&nonVeg!==''&&Number.isInteger(Number(veg))&&Number.isInteger(Number(nonVeg))&&jain!==''&&Number.isInteger(Number(jain))&&Number(veg)+Number(nonVeg)+Number(jain)>data.capacity.available+(data.currentOrder?.status==='confirmed'?data.currentOrder.boxes:0)&&<p className="office-capacity-note" role="status">This order exceeds available capacity. Up to {data.capacity.available+(data.currentOrder?.status==='confirmed'?data.currentOrder.boxes:0)} boxes can be confirmed for your office today, including your previously saved boxes.</p>}
   <label>Kitchen notes (optional)<textarea maxLength={300} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Special packing instructions…"/></label>
   <button disabled={busy||!data.window.open||veg===''||nonVeg===''||!Number.isInteger(Number(veg))||!Number.isInteger(Number(nonVeg))||jain===''||!Number.isInteger(Number(jain))||Number(jain)<0||Number(jain)>500||Number(veg)<0||Number(nonVeg)<0||Number(veg)+Number(nonVeg)+Number(jain)<1||Number(veg)+Number(nonVeg)+Number(jain)>500||(data.capacity&&Number(veg)+Number(nonVeg)+Number(jain)>data.capacity.available+(data.currentOrder?.status==='confirmed'?data.currentOrder.boxes:0))}>{busy?'Saving…':data.currentOrder?'Update today’s count':'Confirm office order'}</button></form>
   {!data.window.open&&<p className="office-muted">The 10:00 AM IST cutoff is strict: today's order cannot be submitted or changed after the deadline.</p>}
  </>}
 </section>;
}
