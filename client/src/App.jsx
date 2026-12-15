import {useState} from 'react';
import Admin from './Admin.jsx';
import OfficePortal from './OfficePortal.jsx';
import KitchenPortal from './KitchenPortal.jsx';
import {api} from './api.js';

export default function App(){
 const [session,setSession]=useState(null);
 const [showRegister,setShowRegister]=useState(false);
 const [page,setPage]=useState('home');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const token=session?.token;
 const isAdmin=session?.user?.role==='admin';
 const isKitchen=session?.user?.role==='kitchen';
 const landing=isAdmin?'admin':isKitchen?'kitchen':'office';
 function navigate(next){setError('');setNotice('');setPage(next)}
 async function handleAuth(event){
  event.preventDefault();if(busy)return;
  const body=Object.fromEntries(new FormData(event.currentTarget));
  setBusy(true);setError('');setNotice('');
  try{
   const result=await api('/auth/'+(showRegister?'register':'login'),{method:'POST',body});
   setSession(result);setPage(result.user.role==='admin'?'admin':result.user.role==='kitchen'?'kitchen':'office');
   if(showRegister)setNotice('Account created with your office name. The manager will review it and assign a kitchen before you can order.');
  }catch(err){setError(err.message)}finally{setBusy(false)}
 }
 function signOut(){setSession(null);setShowRegister(false);navigate('home')}
 return <>
  <div className="announcement-bar">ANNAPOORNA TIFFIN CENTRE <span className="announcement-separator">•</span> OFFICE LUNCH-BOX ORDERING <span className="announcement-separator">•</span> MYSURU</div>
  <header className="site-header">
   <button type="button" className="brand" onClick={()=>navigate(token?landing:'home')}><span className="brand-name">Annapoorna</span> <small>OFFICE LUNCH BOXES</small></button>
   <nav aria-label="Main navigation">
    {token?<><button type="button" className="nav-active" onClick={()=>navigate(landing)}>{isAdmin?'Manager dashboard':isKitchen?'Kitchen production':'Office ordering'}</button><button type="button" onClick={signOut}>Sign out</button></>:<><button type="button" onClick={()=>navigate('home')}>How it works</button><button type="button" className="nav-active" onClick={()=>{setShowRegister(false);navigate('account')}}>Sign in</button></>}
   </nav>
  </header>
  <main className="office-only-main">
   {error&&<p className="error" role="alert">{error}</p>}
   {notice&&<p className="notice" role="status">{notice}</p>}
   {!token&&page==='home'&&<section className="office-home" aria-labelledby="office-home-title">
    <div className="office-hero">
     <div className="office-hero-copy">
      <span className="hero-kicker">MADE FOR MYSURU OFFICES</span>
      <h1 id="office-home-title">Good food.<br/><em>Perfect counts.</em></h1>
      <p className="office-home-lead">A simpler way to order office lunch boxes. Submit veg, non-veg and Jain quantities before <strong>10:00 AM IST</strong> and let both kitchens prepare exactly what's needed.</p>
      <div className="office-home-actions"><button type="button" onClick={()=>{setShowRegister(false);navigate('account')}}>Sign in to order <span aria-hidden="true">↗</span></button><button type="button" className="plain" onClick={()=>{setShowRegister(true);navigate('account')}}>Register your office</button></div>
      <div className="hero-trust"><span><strong>10 AM</strong> fixed cutoff</span><span><strong>2</strong> production kitchens</span><span><strong>250</strong> typical boxes / day</span></div>
     </div>
     <div className="office-hero-visual">
      <img className="office-hero-image" src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQQsbuZtV3KSea59ZqAupjzv1UIoZRmKiSSVNxwmL2i6vl_EmXcgCbdWoWQ&s=10" alt="Photograph of a traditional Karnataka lunch served on a banana leaf" fetchPriority="high" referrerPolicy="no-referrer"/>
      <div className="hero-image-note"><span><strong>Lunch, sorted.</strong><small>Office meals · Veg, non-veg & Jain counts</small></span></div>
     </div>
    </div>
    <div className="office-process-header"><span className="dash-eyebrow">HOW ANNAPOORNA WORKS</span><h2>From office to kitchen, in three steps.</h2><p>No WhatsApp confusion. No manual addition. Just the right number of lunch boxes.</p></div>
    <div className="office-home-steps">
     <article><div className="process-icon" aria-hidden="true">▦</div><span>01 / GET STARTED</span><h2>Assign your office</h2><p>Your representative registers. The manager assigns the office to Kitchen 1 or Kitchen 2.</p></article>
     <article><div className="process-icon" aria-hidden="true">◷</div><span>02 / BEFORE 10 AM</span><h2>Submit lunch counts</h2><p>Enter vegetarian, non-vegetarian and Jain lunch-box quantities. The server rejects late orders.</p></article>
     <article><div className="process-icon" aria-hidden="true">▥</div><span>03 / READY TO PREPARE</span><h2>Kitchen totals update</h2><p>The manager and assigned kitchen staff see accurate production counts automatically.</p></article>
    </div>
    <p className="office-home-scope">Purpose-built for office lunch production · No individual shopping carts, breakfast menus or payments.</p>
   </section>}
   {!token&&page==='account'&&<section className="panel office-auth">
    <span className="dash-eyebrow">OFFICE LUNCH-BOX SERVICE</span>
    <h1>{showRegister?'Create representative account':'Sign in'}</h1>
    <p>{showRegister?'Enter your office name and contact details. The manager will review the registration and assign a kitchen.':'Office representatives, managers, and assigned kitchen staff use the same secure sign-in.'}</p>
    <form onSubmit={handleAuth}>
     {showRegister&&<><label>Representative name<input name="name" required minLength={2} maxLength={100}/></label><label>Office name<input name="officeName" required minLength={2} maxLength={120} autoComplete="organization" placeholder="e.g. Hebbal Software Office"/></label><label>Phone (optional)<input name="phone" type="tel" pattern="[0-9]{10,15}"/></label></>}
     <label>Email<input name="email" type="email" required autoComplete="email"/></label>
     <label>Password<input name="password" type="password" required minLength={showRegister?8:1} maxLength={72} autoComplete={showRegister?'new-password':'current-password'}/></label>
     <button disabled={busy} type="submit">{busy?'Please wait…':showRegister?'Create representative account':'Sign in'}</button>
    </form>
    <button type="button" className="plain" onClick={()=>{setError('');setShowRegister(v=>!v)}}>{showRegister?'Already have an account? Sign in':'New office representative? Register'}</button>
   </section>}
   {token&&isAdmin&&<Admin token={token}/>}
   {token&&!isAdmin&&!isKitchen&&<OfficePortal token={token}/>}
   {token&&isKitchen&&<KitchenPortal token={token}/>}
  </main>
  <footer className="site-footer"><div className="simple-footer-inner"><div className="simple-footer-brand"><strong>Annapoorna</strong><p>Office lunch-box counts, confirmed before 10:00 AM IST.</p></div><div className="footer-meta"><span>Mysuru · Kitchen 1 &amp; Kitchen 2</span><small>Office lunch ordering, not a retail menu</small><small>Photos: <a href="https://commons.wikimedia.org/wiki/File:Lunch_from_Karnataka_on_a_plantain_leaf.jpg" target="_blank" rel="noopener noreferrer">Pamri (public domain)</a> · <a href="https://commons.wikimedia.org/wiki/File:Karnataka_Vegetarian_Meal.jpg" target="_blank" rel="noopener noreferrer">Kalesh (CC BY-SA 4.0)</a> · <a href="https://commons.wikimedia.org/wiki/File:South_Indian_Chicken_curry.jpg" target="_blank" rel="noopener noreferrer">Bluemantis07 (CC BY 4.0)</a></small><small>Photos are illustrative, not a guaranteed menu. <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">BY-SA 4.0</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">BY 4.0</a>. Cropped to fit.</small></div></div></footer>
 </>;
}
