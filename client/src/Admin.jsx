import OfficeAdmin from './OfficeAdmin.jsx';

export default function Admin({token}){
 return <section className="admin admin-v2">
  <div className="admin-shell office-manager-shell">
   <aside className="admin-sidebar" aria-label="Management navigation">
    <div className="admin-sidebar-brand"><span className="admin-sidebar-logo" aria-hidden="true">✺</span><div><strong>Annapoorna</strong><small>OFFICE OPERATIONS</small></div></div>
    <p className="admin-sidebar-label">MANAGER WORKSPACE</p>
    <div className="admin-side-nav"><div className="admin-side-link is-active"><span className="admin-side-icon" aria-hidden="true">◈</span><span><strong>Kitchen counts</strong><small>Orders & office assignments</small></span></div></div>
    <div className="admin-side-foot"><span className="admin-side-online"/><div><strong>Two kitchens</strong><small>Daily lunch production</small></div></div>
   </aside>
   <div className="admin-workspace">
    <div className="admin-workspace-top"><div className="admin-workspace-intro"><span className="dash-eyebrow">ANNAPOORNA / MANAGER PORTAL</span><h1>Good morning, manager.</h1><p>Everything you need to plan today's lunch production, in one place.</p></div><div className="admin-workspace-stamp"><span aria-hidden="true">✦</span><strong>Office orders</strong><small>Kitchen 1 + Kitchen 2</small></div></div>
    <OfficeAdmin token={token}/>
   </div>
  </div>
 </section>;
}
