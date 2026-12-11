import {useState,useEffect} from 'react';
import Admin from './Admin.jsx';
import OfficePortal from './OfficePortal.jsx';
import {api} from './api.js';
import {dishImage} from './dishPhotos.js';
const money=v=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(Number(v));
export default function App(){
 const [session,setSession]=useState(null),[page,setPage]=useState('menu'),[menu,setMenu]=useState([]),[categories,setCategories]=useState([]),[category,setCategory]=useState(''),[dietaryFilter,setDietaryFilter]=useState(''),[cart,setCart]=useState(null),[orders,setOrders]=useState([]),[windowInfo,setWindowInfo]=useState(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[register,setRegister]=useState(false);
 const token=session?.token;
 const [search,setSearch]=useState('');
 const visibleMenu=menu.filter(m=>(!category||m.category===category)&&(!dietaryFilter||m.dietaryType===dietaryFilter)&&(!search||[m.name,m.description,m.category].join(' ').toLowerCase().includes(search.toLowerCase())));
 useEffect(()=>{let active=true;Promise.all([api('/menu'),api('/orders/window')]).then(([m,w])=>{if(active){setMenu(m.items);setCategories(m.categories);setWindowInfo(w.window);}}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[]);
 useEffect(()=>{if(!token)return;let active=true;Promise.all([api('/cart',{token}),api('/orders',{token})]).then(([c,o])=>{if(active){setCart(c);setOrders(o.orders)}}).catch(e=>{if(active)setError(e.message)});return()=>{active=false}},[token]);
 async function run(fn){if(busy)return;setBusy(true);setError('');setNotice('');try{await fn()}catch(e){setError(e.message)}finally{setBusy(false)}}
 function navigate(p){setError('');setNotice('');setPage(p)}
 function add(item){if(!token){navigate('account');return}run(async()=>{setCart(await api('/cart/items',{token,method:'POST',body:{menuItemId:item.id,quantity:1}}));setNotice(item.name+' added to cart')})}
 function change(item,quantity){run(async()=>setCart(await api('/cart/items/'+item.menuItemId,{token,method:quantity===0?'DELETE':'PATCH',...(quantity===0?{}:{body:{quantity}})})))}
 function auth(e){e.preventDefault();const body=Object.fromEntries(new FormData(e.currentTarget));run(async()=>{const s=await api('/auth/'+(register?'register':'login'),{method:'POST',body});setSession(s);navigate(s.user.role==='admin'?'admin':'menu')})}
 function checkout(e){e.preventDefault();const notes=new FormData(e.currentTarget).get('notes');run(async()=>{const result=await api('/orders/checkout',{token,method:'POST',body:{notes}});setCart({items:[],total:0,itemCount:0});setOrders(old=>[result.order,...old]);setPage('orders');setNotice('Order '+result.order.orderNumber+' placed successfully');})}
 return <><div className="announcement-bar"><span className="announcement-flower" aria-hidden="true">✳</span> A little comfort, made fresh every day <span className="announcement-separator" aria-hidden="true">•</span> SOUTH INDIAN FAVOURITES <span className="announcement-flower" aria-hidden="true">✳</span></div><header className="site-header"><button className="brand" onClick={()=>navigate('menu')}><span className="brand-mark" aria-hidden="true">✺</span> Annapoorna <small>TIFFIN CENTRE</small></button><nav aria-label="Main navigation">{session?.user?.role==='admin'&&<button onClick={()=>navigate('admin')}>Admin</button>}{token&&session?.user?.role!=='admin'&&<button className={page==='office'?'nav-active':''} onClick={()=>navigate('office')}>Office</button>}<button className={page==='menu'?'nav-active':''} onClick={()=>navigate('menu')}>Menu</button><button className={page==='cart'?'nav-active':''} onClick={()=>navigate(token?'cart':'account')}>Cart <span className="cart-count">{cart?.itemCount||0}</span></button><button className={page==='orders'?'nav-active':''} onClick={()=>navigate(token?'orders':'account')}>Orders</button>{token?<button onClick={()=>{setSession(null);setCart(null);setOrders([]);navigate('menu')}}>Sign out</button>:<button onClick={()=>navigate('account')}>Sign in</button>}</nav></header><main>{error&&<p role="alert" className="error">{error}</p>}{notice&&<p role="status" className="notice">{notice}</p>}
 {page==='admin'&&session?.user?.role==='admin'&&<Admin token={token}/>}
 {page==='office'&&token&&session?.user?.role!=='admin'&&<OfficePortal token={token}/>}
 {page==='menu'&&<><section className="hero" aria-labelledby="hero-title"><span className="hero-ornament hero-ornament-one" aria-hidden="true">✳</span><span className="hero-ornament hero-ornament-two" aria-hidden="true">✺</span>
   <div className="hero-copy">
     <span className="eyebrow"><span className="sparkle" aria-hidden="true">✳</span> FRESH SOUTH INDIAN FOOD</span>
     <h1 id="hero-title">A little taste of <em>home,</em> every day.</h1>
     <p className="hero-description">From fluffy idlis to golden dosas, enjoy your favourite comforting classics, freshly made.</p>
     <div className="hero-actions"><a className="hero-cta" href="#menu-heading">Explore our menu <span aria-hidden="true">↗</span></a><span className="hero-sidenote">Traditional flavours. Made with care.</span></div>
     {windowInfo&&<p className={windowInfo.open?'window is-open':'window is-closed'}><span className="status-dot" aria-hidden="true"/><span>{windowInfo.message || (windowInfo.open?'Ordering is open':'Ordering is closed')}</span></p>}
   </div>
   <div className="hero-art"><span className="hero-image-halo" aria-hidden="true"></span><img src="https://thesouthfirst.com/wp-content/uploads/2023/07/South-Indian-food.jpg" alt="Fresh idli with sambar and chutney on a banana leaf" /><span className="hero-photo-label"><span className="photo-label-star" aria-hidden="true">✦</span> Made fresh, served with love</span></div>
 </section>
 <div className="highlights" aria-label="Why Annapoorna"><div><span aria-hidden="true">✺</span><strong>Authentic flavours</strong><small>Recipes that feel like home</small></div><div><span aria-hidden="true">♨</span><strong>Freshly prepared</strong><small>Warm, wholesome favourites</small></div><div><span aria-hidden="true">♡</span><strong>Made with care</strong><small>Good food, good mornings</small></div></div>
 <div className="section-intro"><span className="section-eyebrow"><span aria-hidden="true">✦</span> FROM OUR KITCHEN <span aria-hidden="true">✦</span></span><h2 id="menu-heading">Your next favourite <em>is here.</em></h2><p>Explore the comforting classics and discover something delicious.</p><div className="section-divider" aria-hidden="true"><span>✳</span></div></div>
 <div className="menu-toolbar"><label className="menu-search"><span aria-hidden="true">⌕</span><input type="search" placeholder="Search your favourite dish…" aria-label="Search dishes" value={search} onChange={e=>setSearch(e.target.value)}/></label><span className="menu-result-count">{visibleMenu.length} {visibleMenu.length===1?'dish':'dishes'} to explore</span></div>
 <div className="dietary-filter" role="group" aria-label="Filter dishes by dietary type">{[['','All dishes'],['veg','Vegetarian'],['non-veg','Non-vegetarian']].map(([value,label])=><button type="button" key={value} className={dietaryFilter===value?'dietary-filter-active':''} aria-pressed={dietaryFilter===value} onClick={()=>setDietaryFilter(value)}>{label}</button>)}</div><div className="filters" aria-label="Menu categories">{['',...categories].map(c=><button key={c} className={category===c?'active':''} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c||'All'}</button>)}</div><div className="grid menu-grid">{visibleMenu.map((m,index)=><article className="dish-card" key={m.id} style={{'--card-index':index%8}}><div className="food"><span className="food-shine" aria-hidden="true"></span>{dishImage(m) ? <img src={dishImage(m)} alt={m.name} loading="lazy" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.hidden=true;e.currentTarget.parentElement.classList.add('food-unavailable')}}/> : null}<span className="food-fallback">Photo unavailable</span><span className="food-corner-icon" aria-hidden="true">✳</span></div><div className="dish-card-meta"><small>{m.category}</small><span className={'dietary-tag dietary-tag-'+(m.dietaryType||'unspecified')}>{m.dietaryType==='non-veg'?'Non-veg':m.dietaryType==='veg'?'Veg':'Diet not set'}</span></div><h3>{m.name}</h3><p>{m.description}</p><div className="line"><strong>{money(m.price)}</strong>{(cart?.items?.find(i=>i.menuItemId===m.id)?.quantity||0)>0 ? (
  <div className="quantity-stepper" role="group" aria-label={m.name+' quantity'}>
    <button className="quantity-button" type="button" disabled={busy} onClick={()=>{const i=cart.items.find(i=>i.menuItemId===m.id);change(i,i.quantity-1)}} aria-label={'Remove one '+m.name}>−</button>
    <output className="quantity-value" aria-live="polite" aria-label={'Quantity of '+m.name}>{cart.items.find(i=>i.menuItemId===m.id).quantity}</output>
    <button className="quantity-button" type="button" disabled={busy||cart.items.find(i=>i.menuItemId===m.id).quantity>=20} onClick={()=>{const i=cart.items.find(i=>i.menuItemId===m.id);change(i,i.quantity+1)}} aria-label={'Add one '+m.name}>+</button>
  </div>
) : <button disabled={busy||!m.isAvailable} onClick={()=>add(m)} aria-label={'Add '+m.name+' to cart'}>Add <span aria-hidden="true">+</span></button>}</div></article>)}</div>{!visibleMenu.length&&!error&&<div className="empty-state"><span aria-hidden="true">🍽</span><h3>No dishes found</h3><p>Try another search or choose a different category.</p><button onClick={()=>{setSearch('');setCategory('');setDietaryFilter('')}}>Show all dishes</button></div>}</>}
 {page==='account'&&<section className="panel"><h1>{register?'Create account':'Welcome back'}</h1><form onSubmit={auth}>{register&&<><label>Name<input name="name" required minLength={2} maxLength={100}/></label><label>Phone (optional)<input name="phone" type="tel" pattern="[0-9]{10,15}"/></label></>}<label>Email<input name="email" type="email" required autoComplete="email"/></label><label>Password<input name="password" type="password" required minLength={register?8:1} maxLength={72} autoComplete={register?'new-password':'current-password'}/></label><button disabled={busy}>{register?'Register':'Sign in'}</button></form><button className="plain" onClick={()=>setRegister(!register)}>{register?'Already registered? Sign in':'New here? Create account'}</button></section>}
 {page==='cart'&&<section className="cart-page">
   <div className="cart-page-heading"><div><span className="cart-eyebrow">YOUR SELECTIONS</span><h1>Your cart <span className="cart-heading-count">{cart?.itemCount||0} {cart?.itemCount===1?'item':'items'}</span></h1><p>Almost there! Review your favourites before placing your order.</p></div><button type="button" className="cart-continue" onClick={()=>navigate('menu')}>← Explore menu</button></div>
   {cart?.items?.length? <div className="cart-layout">
    <div className="cart-main"><div className="cart-list-heading"><h2>Items in your cart</h2><span>{cart.items.length} {cart.items.length===1?'dish':'dishes'}</span></div>
      <div className="cart-items">{cart.items.map(i=><article className="cart-item" key={i.menuItemId}>
        <div className="cart-item-photo">{dishImage(i)?<img src={dishImage(i)} alt={i.name} loading="lazy" onError={e=>{e.currentTarget.hidden=true;e.currentTarget.parentElement.classList.add('photo-missing')}}/>:null}<span className="cart-photo-fallback" aria-hidden="true">✺</span></div>
        <div className="cart-item-details"><span className="cart-item-kicker">FRESH FROM OUR KITCHEN</span><h3>{i.name}</h3><p>{money(i.price)} each</p><button type="button" className="cart-remove" disabled={busy} onClick={()=>change(i,0)}>Remove</button></div>
        <div className="cart-item-actions"><strong>{money(i.lineTotal)}</strong><div className="cart-stepper" role="group" aria-label={i.name+' quantity'}><button type="button" disabled={busy} onClick={()=>change(i,i.quantity-1)} aria-label={'Remove one '+i.name}>−</button><output aria-live="polite">{i.quantity}</output><button type="button" disabled={busy||i.quantity>=20} onClick={()=>change(i,i.quantity+1)} aria-label={'Add one '+i.name}>+</button></div></div>
       </article>)}</div>
       <div className="cart-bottom-note"><span aria-hidden="true">✦</span><span>Made fresh with traditional South Indian flavours.</span></div>
    </div>
    <aside className="cart-summary"><span className="cart-eyebrow">YOUR ORDER</span><h2>Order summary</h2>
      <div className="summary-line"><span>Subtotal ({cart.itemCount} {cart.itemCount===1?'item':'items'})</span><strong>{money(cart.total)}</strong></div>
      <div className="summary-line summary-total"><strong>Total</strong><strong>{money(cart.total)}</strong></div>
      <form onSubmit={checkout}><label htmlFor="cart-order-notes">Any special requests? <span className="optional">(optional)</span></label><textarea id="cart-order-notes" name="notes" maxLength={300} placeholder="For example, less spicy or extra chutney…"/><button className="cart-checkout" disabled={busy||windowInfo?.open===false}>Place order <span aria-hidden="true">→</span></button></form>
      {windowInfo?.open===false?<p className="cart-cutoff-note" role="status"><span aria-hidden="true">◷</span> Ordering is closed for today. {windowInfo.nextAvailableDateLabel?'Next available: '+windowInfo.nextAvailableDateLabel+'.':'Please check the next available ordering date.'}</p>:<p className="cart-checkout-hint">Your order will be confirmed after checkout.</p>}
    </aside>
   </div>:<div className="cart-empty"><span aria-hidden="true">🍽</span><h2>Nothing in your cart yet</h2><p>Explore our kitchen favourites and add something delicious.</p><button onClick={()=>navigate('menu')}>Browse the menu →</button></div>}
 </section>}
 {page==='orders'&&<section className="panel"><h1>Your orders</h1>{orders.length?orders.map(o=><article key={o.id}><div className="line"><strong>{o.orderNumber}</strong><span>{o.status}</span></div><p>{o.serviceDate} · {money(o.total)}</p>{o.items?.map(i=><p key={i.id||i.menuItemId}>{i.name} × {i.quantity}</p>)}</article>):<p>No orders yet.</p>}</section>}
 </main><footer className="site-footer" aria-label="Site footer">
  <div className="simple-footer-inner">
    <div className="simple-footer-brand">
      <strong><span aria-hidden="true">✺</span> Annapoorna</strong>
      <p>Rooted in tradition. Served with care.</p>
    </div>
    <div className="simple-footer-nav" aria-label="Footer links">
      <button type="button" onClick={()=>{navigate('menu');window.scrollTo({top:0,behavior:'smooth'})}}>Menu</button>
      <button type="button" onClick={()=>{navigate(token?'cart':'account');window.scrollTo({top:0,behavior:'smooth'})}}>Cart</button>
      <button type="button" onClick={()=>{navigate(token?'orders':'account');window.scrollTo({top:0,behavior:'smooth'})}}>Orders</button>
    </div>
  </div>
  <div className="simple-footer-bottom">
    <span>© {new Date().getFullYear()} Annapoorna Tiffin Centre</span>
    <span className="simple-footer-credit">Photo: <a href="https://commons.wikimedia.org/wiki/File:Idly_sambar_chutney.jpg" target="_blank" rel="noopener noreferrer">Dharani 31</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></span>
  </div>
</footer></>
}