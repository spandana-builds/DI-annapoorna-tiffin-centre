import OfficeAdmin from './OfficeAdmin.jsx';

export default function Admin({token}){
 return <section className="admin admin-v2">
  <div className="admin-workspace">
   <header className="admin-workspace-top manager-page-header manager-minimal-header">
    <div>
     <span className="dash-eyebrow">ANNAPOORNA / MANAGER</span>
     <h1>Operations dashboard</h1>
     <p>Office lunch orders and kitchen production, in one place.</p>
    </div>
   </header>
   <OfficeAdmin token={token}/>
  </div>
 </section>;
}
