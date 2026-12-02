import { useEffect, useRef, useState } from 'react';
import './App.css';
import { Zap, ShieldCheck, CircleHelp, PackageOpen } from 'lucide-react';
import Header from './components/Header';
import Balance from './components/Balance';
import CaseList from './components/CaseList';
import CaseOpening from './components/CaseOpening';
import Inventory from './components/Inventory';
import Upgrader from './components/Upgrader';
import AuthPage from './components/AuthPage';
import SkinCard from './components/SkinCard';
import Footer from './components/Footer';
import { cases } from './data/cases';
import { skins } from './data/skins';

export default function App() {
  const [balance, setBalance] = useState(250);
  const [inventory, setInventory] = useState([]);
  const [activeTab, setActiveTab] = useState('home');
  const [opening, setOpening] = useState(null);
  const [notice, setNotice] = useState('');
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState('login');
  const [loggingOut, setLoggingOut] = useState(false);
  const stateSaveQueue = useRef(Promise.resolve());

  async function loadAccountState() {
    const response = await fetch('/api/account/state');
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Не удалось загрузить баланс и инвентарь.');
    return data;
  }

  function saveAccountState(nextBalance, nextInventory) {
    const request = stateSaveQueue.current.catch(() => {}).then(async () => {
      const response = await fetch('/api/account/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ balance: nextBalance, inventory: nextInventory })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось сохранить баланс и инвентарь.');
    });
    stateSaveQueue.current = request;
    request.catch(error => {
      setNotice(error instanceof TypeError
        ? 'Не удалось подключиться к серверу. Изменения не сохранены.'
        : error.message);
    });
  }

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const response = await fetch('/api/auth/me');
        if (!response.ok) throw new Error('Не удалось проверить сессию.');
        const data = await response.json();
        if (data.user) {
          const accountState = await loadAccountState();
          if (!cancelled) {
            setBalance(accountState.balance);
            setInventory(accountState.inventory);
            setUser(data.user);
          }
        } else if (!cancelled) {
          setUser(null);
        }
      } catch {
        if (!cancelled) setNotice('Сервер авторизации недоступен. Запустите проект командой npm run dev.');
      } finally {
        if (!cancelled) setAuthLoading(false);
      }
    }

    restoreSession();
    return () => { cancelled = true; };
  }, []);

  function openAuth(mode) {
    setAuthMode(mode);
    setActiveTab('auth');
    setNotice('');
  }

  async function handleAuthenticated(authenticatedUser) {
    setAuthLoading(true);
    try {
      const accountState = await loadAccountState();
      setBalance(accountState.balance);
      setInventory(accountState.inventory);
      setUser(authenticatedUser);
      setActiveTab('home');
      setNotice('');
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    let saveError;
    try {
      try {
        await stateSaveQueue.current;
      } catch (error) {
        saveError = error;
      }
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось выйти из аккаунта.');
      setUser(null);
      setBalance(250);
      setInventory([]);
      setOpening(null);
      setActiveTab('home');
      setNotice(saveError
        ? `Баланс и инвентарь не сохранены: ${saveError.message}`
        : '');
    } catch (error) {
      setNotice(error instanceof TypeError
        ? 'Не удалось подключиться к серверу. Выход не выполнен.'
        : error.message);
    } finally {
      setLoggingOut(false);
    }
  }

  function openCase(item) {
    if (!user) {
      openAuth('login');
      return;
    }
    if (balance < item.price) { setNotice('Недостаточно средств на балансе'); return; }
    const pool = item.drops.map(name => skins.find(s => s.name === name)).filter(Boolean);
    if (!pool.length) {
      setNotice('Для этого кейса пока не настроен список предметов');
      return;
    }
    const nextBalance = balance - item.price;
    const rarityOdds = {
      'mil-spec': 0.7992,
      restricted: 0.1598,
      classified: 0.032,
      covert: 0.0064,
      special: 0.0026
    };
    const rarityCounts = pool.reduce((counts, skin) => {
      counts[skin.rarity] = (counts[skin.rarity] || 0) + 1;
      return counts;
    }, {});
    const weights = pool.map(s => rarityOdds[s.rarity] / rarityCounts[s.rarity]);
    const total = weights.reduce((a,b) => a+b, 0);
    let random = Math.random() * total;
    let selected = pool[0];
    for (let i = 0; i < pool.length; i++) { random -= weights[i]; if (random <= 0) { selected = pool[i]; break; } }
    const nextInventory = [...inventory, selected];
    setBalance(nextBalance);
    setInventory(nextInventory);
    saveAccountState(nextBalance, nextInventory);
    setOpening({ item, result: selected, pool });
    setNotice('');
  }
  function sellOne(index) {
    const item = inventory[index];
    const nextBalance = balance + item.price;
    const nextInventory = inventory.filter((_, i) => i !== index);
    setBalance(nextBalance);
    setInventory(nextInventory);
    saveAccountState(nextBalance, nextInventory);
  }
  function sellAll() {
    const nextBalance = balance + inventory.reduce((sum, item) => sum + item.price, 0);
    setInventory([]);
    setBalance(nextBalance);
    saveAccountState(nextBalance, []);
  }
  function upgradeSkin(index, target) {
    const source = inventory[index];
    if (!user || !source || target.price <= source.price) return false;
    const success = Math.random() < source.price / target.price;
    const nextInventory = inventory.filter((_, itemIndex) => itemIndex !== index);
    if (success) nextInventory.push(target);
    setInventory(nextInventory);
    saveAccountState(balance, nextInventory);
    return success;
  }
  function sellDrop() {
    const nextBalance = balance + opening.result.price;
    const index = inventory.lastIndexOf(opening.result);
    const nextInventory = index < 0 ? inventory : inventory.filter((_, i) => i !== index);
    setBalance(nextBalance);
    setInventory(nextInventory);
    saveAccountState(nextBalance, nextInventory);
    setOpening(null);
    setNotice(`Предмет продан за $${opening.result.price.toFixed(2)}`);
  }
  function keepDrop() { setOpening(null); setNotice('Предмет сохранён в инвентаре'); }

  return <div className="app-shell">
    <Header
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      balance={balance}
      user={user}
      authLoading={authLoading}
      loggingOut={loggingOut}
      onLogout={handleLogout}
      onOpenAuth={openAuth}
    />
    <main>
      {activeTab === 'home' && <section className="hero">
        <div className="hero-copy"><span className="eyebrow"><span className="live-dot"></span> CASE OPENING SIMULATOR</span><h1>ТВОЯ УДАЧА.<br/><em>ТВОЙ ДРОП.</em></h1><p>Открывай кейсы, охоться за редкими предметами и собери коллекцию мечты.</p>
          <div className="hero-features"><span><Zap size={15}/> Мгновенные открытия</span><span><ShieldCheck size={15}/> Без реальных платежей</span></div>
          <button className="primary-btn hero-cta" onClick={() => setActiveTab('cases')}><PackageOpen size={16}/> ВЫБРАТЬ КЕЙС</button>
        </div>
        <div className="hero-visual"><div className="hero-orbit orbit-one"></div><div className="hero-orbit orbit-two"></div><div className="hero-crate">📦</div><div className="hero-floating float-one">★</div><div className="hero-floating float-two">✦</div><div className="hero-sticker">LUCK<br/><b>IS ON</b></div></div>
      </section>}
      {user && <Balance balance={balance}/>}
      {notice && <div className="notice"><CircleHelp size={16}/>{notice}<button onClick={() => setNotice('')}>×</button></div>}
      {activeTab === 'cases' && <CaseList cases={cases} onOpen={openCase} balance={balance} isAuthenticated={Boolean(user)} authLoading={authLoading}/>}
      {activeTab === 'inventory' && (user
        ? <Inventory items={inventory} onSellAll={sellAll} onSellOne={sellOne}/>
        : <section className="auth-required">
          <PackageOpen size={42}/>
          <h2>Инвентарь доступен после входа</h2>
          <p>Создайте аккаунт или войдите, чтобы открывать кейсы и сохранять предметы.</p>
          <div className="auth-required-actions">
            <button className="primary-btn" onClick={() => openAuth('register')}>Зарегистрироваться</button>
            <button className="secondary-btn" onClick={() => openAuth('login')}>Войти</button>
          </div>
        </section>)}
      {activeTab === 'upgrader' && (user
        ? <Upgrader items={inventory} onUpgrade={upgradeSkin}/>
        : <section className="auth-required">
          <PackageOpen size={42}/>
          <h2>Апгрейдер доступен после входа</h2>
          <p>Войдите в аккаунт, чтобы использовать предметы из своего инвентаря.</p>
          <div className="auth-required-actions">
            <button className="primary-btn" onClick={() => openAuth('register')}>Зарегистрироваться</button>
            <button className="secondary-btn" onClick={() => openAuth('login')}>Войти</button>
          </div>
        </section>)}
      {activeTab === 'auth' && !user && <AuthPage key={authMode} initialMode={authMode} onAuthenticated={handleAuthenticated}/>}
      {(activeTab === 'home' || activeTab === 'drops') && <section className="featured-section">
        <div className="section-heading"><div><span className="eyebrow">РЕДКИЕ НАХОДКИ</span><h2>{activeTab === 'home' ? 'На что охотимся?' : 'Топ дропы'}</h2></div><span className="section-count">TOP DROPS</span></div>
        <div className={`featured-grid ${activeTab === 'drops' ? 'featured-grid-expanded' : ''}`}>{skins.filter(s => s.rarity === 'special').slice(0, activeTab === 'drops' ? 12 : 3).map(s => <SkinCard key={s.id} skin={s} compact/>)}</div>
      </section>}
    </main>
    <Footer/>
    {opening && <CaseOpening caseItem={opening.item} result={opening.result} dropPool={opening.pool} onClose={() => setOpening(null)} onSell={sellDrop} onKeep={keepDrop}/>}
  </div>;
}
