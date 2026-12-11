import OfficeAdmin from './OfficeAdmin.jsx';

export default function Admin({token}){
 return <section className="admin admin-v2">
  <div className="admin-workspace">
   <header className="admin-workspace-top manager-page-header">
    <div>
     <span className="dash-eyebrow">ANNAPOORNA / MANAGER PORTAL</span>
     <h1>Lunch operations</h1>
     <p>Today's confirmed orders, two kitchens, and office management in one workspace.</p>
    </div>
    <span className="manager-header-tag">Mysuru · Office lunch service</span>
   </header>
   <OfficeAdmin token={token}/>
  </div>
 </section>;
}
