import { ArrowUpRight, Crosshair, Home, Package, PackageOpen, Trophy } from 'lucide-react';

export default function Header({ activeTab, setActiveTab, balance, user, authLoading, onLogout, loggingOut, onOpenAuth }) {
  return <header className="topbar">
    <div className="brand"><span className="brand-mark"><Crosshair size={22}/></span><span>CASE<span className="brand-accent">//</span>DROP</span></div>
    <nav>
      <button className={activeTab === 'home' ? 'nav-link active' : 'nav-link'} onClick={() => setActiveTab('home')}><Home size={15}/> ГЛАВНАЯ</button>
      <button className={activeTab === 'cases' ? 'nav-link active' : 'nav-link'} onClick={() => setActiveTab('cases')}><PackageOpen size={15}/> КЕЙСЫ</button>
      <button className={activeTab === 'inventory' ? 'nav-link active' : 'nav-link'} onClick={() => setActiveTab('inventory')}><Package size={15}/> ИНВЕНТАРЬ</button>
      <button className={activeTab === 'upgrader' ? 'nav-link active' : 'nav-link'} onClick={() => setActiveTab('upgrader')}><ArrowUpRight size={15}/> АПГРЕЙД</button>
      <button className={activeTab === 'drops' ? 'nav-link active' : 'nav-link'} onClick={() => setActiveTab('drops')}><Trophy size={15}/> ТОП ДРОПЫ</button>
    </nav>
    <div className="account-controls">
      {authLoading ? <span className="account-status">ПРОВЕРКА...</span> : user ? <>
        <span className="account-email" title={user.email}>{user.email}</span>
        <button className="account-action" disabled={loggingOut} onClick={onLogout}>{loggingOut ? 'ВЫХОД...' : 'ВЫЙТИ'}</button>
      </> : <button className={activeTab === 'auth' ? 'nav-link auth-link active' : 'nav-link auth-link'} onClick={() => onOpenAuth('login')}>ВОЙТИ</button>}
    </div>
    {user && <div className="wallet"><span className="wallet-label">ВАШ БАЛАНС</span><strong>${balance.toFixed(2)}</strong><span className="wallet-plus">+</span></div>}
  </header>;
}
