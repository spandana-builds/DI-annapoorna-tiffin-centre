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
   if(showRegister)setNotice('Account created. The manager must link your email to an office before you can order.');
  }catch(err){setError(err.message)}finally{setBusy(false)}
 }
 function signOut(){setSession(null);setShowRegister(false);navigate('home')}
 return <>
  <div className="announcement-bar">ANNAPOORNA TIFFIN CENTRE <span className="announcement-separator">•</span> OFFICE LUNCH-BOX ORDERING <span className="announcement-separator">•</span> MYSURU</div>
  <header className="site-header">
   <button type="button" className="brand" onClick={()=>navigate(token?landing:'home')}><span className="brand-mark" aria-hidden="true">✺</span> Annapoorna <small>OFFICE LUNCH BOXES</small></button>
   <nav aria-label="Main navigation">
    {token?<><button type="button" className="nav-active" onClick={()=>navigate(landing)}>{isAdmin?'Manager dashboard':isKitchen?'Kitchen production':'Office ordering'}</button><button type="button" onClick={signOut}>Sign out</button></>:<><button type="button" onClick={()=>navigate('home')}>How it works</button><button type="button" className="nav-active" onClick={()=>{setShowRegister(false);navigate('account')}}>Sign in</button></>}
   </nav>
  </header>
  <main className="office-only-main">
   {error&&<p className="error" role="alert">{error}</p>}
   {notice&&<p className="notice" role="status">{notice}</p>}
   {!token&&page==='home'&&<section className="office-home" aria-labelledby="office-home-title">
    <span className="dash-eyebrow">MYSURU · TWO-KITCHEN LUNCH SERVICE</span>
    <h1 id="office-home-title">Office lunch orders, <em>without the morning confusion.</em></h1>
    <p className="office-home-lead">Replace WhatsApp counts with one confirmed daily order. Office representatives enter veg and non-veg box quantities before <strong>10:00 AM IST</strong>. The manager sees accurate totals for each kitchen.</p>
    <div className="office-home-actions"><button type="button" onClick={()=>{setShowRegister(false);navigate('account')}}>Office / Manager sign in</button><button type="button" className="plain" onClick={()=>{setShowRegister(true);navigate('account')}}>Register an office representative</button></div>
    <div className="office-home-steps">
     <article><span>01</span><h2>Register and get assigned</h2><p>An office representative signs up; the manager links the account to an office and Kitchen 1 or Kitchen 2.</p></article>
     <article><span>02</span><h2>Submit before 10 AM</h2><p>Enter veg and non-veg lunch-box quantities. Late submissions are rejected by the server.</p></article>
     <article><span>03</span><h2>Prepare exact counts</h2><p>Manager and kitchen staff see their current production totals; kitchen staff see only their assigned kitchen.</p></article>
    </div>
    <p className="office-home-scope">Built for office lunch-box production. Individual food ordering, shopping carts, and payments are not part of this workflow.</p>
   </section>}
   {!token&&page==='account'&&<section className="panel office-auth">
    <span className="dash-eyebrow">OFFICE LUNCH-BOX SERVICE</span>
    <h1>{showRegister?'Create representative account':'Sign in'}</h1>
    <p>{showRegister?'Register your office contact account, then ask the manager to assign it to your office.':'Office representatives, managers, and assigned kitchen staff use the same secure sign-in.'}</p>
    <form onSubmit={handleAuth}>
     {showRegister&&<><label>Representative name<input name="name" required minLength={2} maxLength={100}/></label><label>Phone (optional)<input name="phone" type="tel" pattern="[0-9]{10,15}"/></label></>}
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
  <footer className="site-footer"><div className="simple-footer-inner"><div className="simple-footer-brand"><strong>✺ Annapoorna</strong><p>Office lunch-box counts, confirmed before 10:00 AM IST.</p></div><span>Mysuru · Kitchen 1 & Kitchen 2</span></div></footer>
 </>;
}
