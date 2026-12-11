import OfficeAdmin from './OfficeAdmin.jsx';

export default function Admin({token}){
 return <section className="admin admin-v2">
  <div className="admin-workspace">
   <header className="admin-workspace-top manager-page-header">
    <div>
     <span className="dash-eyebrow">OPERATIONS / MANAGER</span>
     <h1>Lunch operations</h1>
     <p>Track orders, prepare kitchen handoffs and manage your office network.</p>
    </div>
    <span className="manager-header-tag">Mysuru · Two kitchens · 10 AM cutoff</span>
   </header>
   <OfficeAdmin token={token}/>
  </div>
 </section>;
}
