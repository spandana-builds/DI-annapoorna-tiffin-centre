import {useState,useEffect,useCallback,useRef} from 'react';
import {api} from './api.js';
import OfficeAdmin from './OfficeAdmin.jsx';
import {DonutChart,BarChart,chartColors} from './DashboardCharts.jsx';
const statuses=['placed','confirmed','preparing','ready','delivered','cancelled'];
const navItems=[['overview','▦','Overview','Sales & activity'],['menu','◫','Menu','Dishes & availability'],['orders','▤','Orders','Track fulfilment'],['offices','◈','Offices','Kitchens & offices']];
const blank={name:'',description:'',price:'',category:'',dietaryType:'veg',imageUrl:'/food/placeholder.svg',isAvailable:true};
const money=v=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(Number(v));
export default function Admin({token}){
 const menuFormRef=useRef(null);
 const [menuSearch,setMenuSearch]=useState('');
 const [tab,setTab]=useState('overview'),[stats,setStats]=useState(null),[orders,setOrders]=useState([]),[items,setItems]=useState([]),[filter,setFilter]=useState(''),[edit,setEdit]=useState(null),[form,setForm]=useState(blank),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{const [s,o,m]=await Promise.all([api('/admin/stats',{token}),api('/admin/orders'+(filter?'?status='+encodeURIComponent(filter):''),{token}),api('/admin/menu',{token})]);setStats(s.stats);setOrders(o.orders);setItems(m.items)},[token,filter]);
 useEffect(()=>{load().catch(e=>setError(e.message))},[load]);
 async function run(fn){if(busy)return;setBusy(true);setError('');setNotice('');try{await fn();await load();setNotice('Changes saved.')}catch(e){setError(e.message)}finally{setBusy(false)}}
 function field(key,value){setForm(f=>({...f,[key]:value}))}
 function start(item){
  setEdit(item?.id??null);
  setForm(item?{name:item.name,description:item.description,price:item.price,category:item.category,dietaryType:item.dietaryType==='non-veg'?'non-veg':'veg',imageUrl:item.imageUrl,isAvailable:item.isAvailable}:{...blank});
  setError('');setNotice('');
  if(item){
    menuFormRef.current?.scrollIntoView({behavior:'smooth',block:'start'});
    menuFormRef.current?.querySelector('input')?.focus({preventScroll:true});
  }
 }
 async function toggleAvailable(item){
  await run(()=>api('/admin/menu/'+item.id+'/availability',{token,method:'PATCH',body:{isAvailable:!item.isAvailable}}));
 }
 function save(e){e.preventDefault();run(async()=>{await api('/admin/menu'+(edit?'/'+edit:''),{token,method:edit?'PUT':'POST',body:form});start(null)})}
 const filteredItems=items.filter(i=>(i.name+' '+i.category+' '+i.description).toLowerCase().includes(menuSearch.toLowerCase()));
 return <section className="admin admin-v2">
  <div className="admin-shell">
   <aside className="admin-sidebar" aria-label="Management navigation">
    <div className="admin-sidebar-brand"><span className="admin-sidebar-logo" aria-hidden="true">✺</span><div><strong>Annapoorna</strong><small>MANAGEMENT STUDIO</small></div></div>
    <p className="admin-sidebar-label">WORKSPACE</p>
    <nav className="admin-side-nav" aria-label="Admin dashboard pages">{navItems.map(([key,icon,label,description])=><button key={key} type="button" aria-current={tab===key?'page':undefined} className={tab===key?'admin-side-link is-active':'admin-side-link'} onClick={()=>setTab(key)}><span className="admin-side-icon" aria-hidden="true">{icon}</span><span><strong>{label}</strong><small>{description}</small></span><span className="admin-side-arrow" aria-hidden="true">›</span></button>)}</nav>
    <div className="admin-side-foot"><span className="admin-side-online"/><div><strong>Kitchen operations</strong><small>Connected to live data</small></div></div>
   </aside>
   <div className="admin-workspace">
    <div className="admin-workspace-top"><div><span className="dash-eyebrow">ANNAPOORNA / ADMIN</span><h1>{tab==='overview'?'Good to see you.':tab==='menu'?'Your menu, simplified.':tab==='orders'?'Manage every order.':'Kitchen command centre.'}</h1><p>{tab==='overview'?'A clear view of what is happening across your tiffin centre.':tab==='menu'?'Update dishes, prices and availability in one place.':tab==='orders'?'Keep lunch orders moving from placed to delivered.':'Coordinate offices and production across both kitchens.'}</p></div><button type="button" className="admin-refresh" disabled={busy} onClick={()=>run(async()=>{})} aria-label="Refresh dashboard data"><span aria-hidden="true">↻</span> Refresh</button></div>
    <div className="admin-mobile-tabs" aria-label="Dashboard sections">{navItems.map(([key,,label])=><button key={key} type="button" aria-current={tab===key?'page':undefined} className={tab===key?'is-active':''} onClick={()=>setTab(key)}>{label}</button>)}</div>
    {error&&<p role="alert" className="error">{error}</p>}{notice&&<p role="status" className="notice">{notice}</p>}

 {tab==='overview'&&(stats?<div className="dash-overview">
  <div className="dash-overview-title"><div><span className="dash-eyebrow">AT A GLANCE</span><h2>Business overview</h2><p>Everything you need to know, all in one place.</p></div><span className="dash-date">Business date · {stats.businessDate}</span></div>
  <div className="dash-kpi-grid">
   {[
    ['Total orders',stats.totalOrders,'All-time orders','orders'],
    ['Today’s orders',stats.todayOrders,'Placed for today','today'],
    ['Open orders',stats.openOrders,'Need attention','open'],
    ['Total revenue',money(stats.revenue),'Recorded order revenue','revenue'],
    ['Today’s revenue',money(stats.todayRevenue),'Revenue for today','today-revenue'],
    ['Average order value',money(stats.averageOrderValue),'Average completed sale','average']
   ].map(([label,value,note,icon])=><article className="dash-kpi" key={label}><span className="dash-kpi-icon" aria-hidden="true">{icon==='revenue'||icon==='today-revenue'?'₹':icon==='orders'?'▤':icon==='today'?'◷':icon==='open'?'◈':'↗'}</span><small>{label}</small><strong>{value}</strong><span className="dash-kpi-note">{note}</span></article>)}
  </div>
  <div className="dash-chart-grid">
   <section className="dash-chart-card"><div className="dash-chart-title"><div><h3>Order status</h3><p>All orders by stage</p></div><span className="dash-chart-tag">Live</span></div><DonutChart centerLabel="orders" segments={statuses.map((s,i)=>({label:s[0].toUpperCase()+s.slice(1),value:stats.ordersByStatus?.[s]||0,color:chartColors[i]}))}/></section>
   <section className="dash-chart-card"><div className="dash-chart-title"><div><h3>Order activity</h3><p>Count of orders in each stage</p></div></div><BarChart items={statuses.map((s,i)=>({label:s[0].toUpperCase()+s.slice(1),value:stats.ordersByStatus?.[s]||0,color:chartColors[i]}))}/></section>
   <section className="dash-chart-card dash-chart-wide"><div className="dash-chart-title"><div><h3>Top-selling dishes</h3><p>Revenue contributed by each popular menu item</p></div><span className="dash-chart-tag">INR</span></div><BarChart emptyLabel="Sales will appear here when customers place orders." format={money} valueLabel="Revenue" items={(stats.topItems||[]).map((x,i)=>({label:x.name,value:Number(x.revenue),color:chartColors[i%chartColors.length]}))}/></section>
  </div>
 </div>:<p>Loading statistics…</p>)}


 {tab==='menu'&&<div className="admin-menu-page">
  <section className="admin-menu-editor" ref={menuFormRef}>
   <div className="admin-menu-editor-heading"><div><span className="dash-eyebrow">MENU MANAGEMENT</span><h2>{edit?'Editing: '+form.name:'Add menu item'}</h2><p>{edit?'Update the dish details and save your changes.':'Add a fresh dish to your customer-facing menu.'}</p></div>{edit&&<span className="admin-edit-indicator">Editing existing dish</span>}</div>
   <article className="admin-menu-form-card"><form className="admin-menu-form" onSubmit={save}>
    <div className="admin-menu-fields">
     <label className="admin-field-span">Dish name<input required minLength={2} maxLength={120} value={form.name} onChange={e=>field('name',e.target.value)} placeholder="e.g. Masala Dosa"/></label>
     <label className="admin-field-span">Description<textarea required minLength={4} maxLength={500} rows={3} value={form.description} onChange={e=>field('description',e.target.value)} placeholder="Describe the flavours and ingredients"/></label>
     <label>Category<input required minLength={2} maxLength={80} value={form.category} onChange={e=>field('category',e.target.value)} placeholder="e.g. Dosa"/></label>
     <label>Dietary type<select value={form.dietaryType} onChange={e=>field('dietaryType',e.target.value)}><option value="veg">Vegetarian</option><option value="non-veg">Non-vegetarian</option></select></label><label>Price (INR)<input type="number" min=".01" max="10000" step=".01" required value={form.price} onChange={e=>field('price',e.target.value)} placeholder="80.00"/></label>
     <label className="admin-field-span">Image URL or site path<input required minLength={1} maxLength={500} value={form.imageUrl} onChange={e=>field('imageUrl',e.target.value)} placeholder="https://example.com/dish.jpg"/></label>
    </div>
    <div className="admin-form-bottom"><label className="check"><input type="checkbox" checked={form.isAvailable} onChange={e=>field('isAvailable',e.target.checked)}/> Available to order</label><div className="admin-form-actions"><button disabled={busy}>{edit?'Save changes':'Add item'}</button><button type="button" className="plain" onClick={()=>start(null)}>{edit?'Cancel editing':'Clear form'}</button></div></div>
   </form></article>
  </section>
  <div className="admin-menu-list-heading"><div><span className="dash-eyebrow">YOUR CATALOGUE</span><h2>Menu items</h2></div><div className="admin-catalogue-tools"><label className="admin-search"><span aria-hidden="true">⌕</span><input type="search" value={menuSearch} onChange={e=>setMenuSearch(e.target.value)} placeholder="Search dishes..." aria-label="Search menu items"/></label><span>{filteredItems.length} / {items.length} dishes</span></div></div>
  <div className="grid admin-menu-list">{filteredItems.map(i=><article key={i.id} className="admin-menu-item"><div className="dish-card-meta"><small>{i.category}</small><span className={'dietary-tag dietary-tag-'+(i.dietaryType||'unspecified')}>{i.dietaryType==='non-veg'?'Non-veg':i.dietaryType==='veg'?'Veg':'Diet not set'}</span></div><h3>{i.name}</h3><p>{money(i.price)} · <span className={i.isAvailable?'admin-item-available':'admin-item-unavailable'}>{i.isAvailable?'Available':'Unavailable'}</span></p><div className="line"><button type="button" disabled={busy} onClick={()=>start(i)}>Edit</button><button type="button" className={i.isAvailable?'admin-deactivate':'admin-activate'} disabled={busy} onClick={()=>toggleAvailable(i)}>{i.isAvailable?'Deactivate':'Activate'}</button></div></article>)}</div>
 {filteredItems.length===0&&<p className="admin-empty">No dishes match this search.</p>}
 </div>}

 {tab==='offices'&&<OfficeAdmin token={token}/>}
 {tab==='orders'&&<section className="admin-orders-page">
  <div className="admin-section-heading"><div><span className="dash-eyebrow">ORDER MANAGEMENT</span><h2>Customer orders</h2><p>Review each order and keep its status up to date.</p></div><label className="admin-order-filter">Filter by status<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All statuses</option>{statuses.map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select></label></div>
  {orders.length?<div className="admin-order-list">{orders.map(o=><article className="admin-order" key={o.id}>
   <div className="admin-order-top"><div><strong>{o.orderNumber}</strong><small>{o.customer?.name||'Customer'} · {o.serviceDate}</small></div><strong className="admin-order-total">{money(o.total)}</strong></div>
   <div className="admin-order-lines">{o.items?.map(i=><span key={i.id||i.menuItemId}>{i.name} <strong>× {i.quantity}</strong></span>)}</div>
   {o.notes&&<p className="admin-order-notes">Notes: {o.notes}</p>}
   <div className="admin-order-bottom"><span className={'admin-status-pill admin-status-'+o.status}>{o.status}</span><label>Update status<select disabled={busy} value={o.status} onChange={e=>{const status=e.target.value;run(()=>api('/admin/orders/'+o.id,{token,method:'PATCH',body:{status}}))}}>{statuses.map(s=><option key={s} value={s}>{s[0].toUpperCase()+s.slice(1)}</option>)}</select></label></div>
  </article>)}</div>:<div className="admin-empty">No orders found for this status.</div>}
 </section>}
   </div>
  </div>
 </section>
}
