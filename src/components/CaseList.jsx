import CaseCard from './CaseCard';

export default function CaseList({ cases, onOpen, balance, isAuthenticated, authLoading }) {
  return <section><div className="section-heading"><div><span className="eyebrow">ВЫБЕРИ СВОЮ УДАЧУ</span><h2>Доступные кейсы</h2></div><span className="section-count">{cases.length} КЕЙСА</span></div>
    <div className="case-grid">{cases.map(item => <CaseCard key={item.id} item={item} onOpen={onOpen} disabled={balance < item.price} isAuthenticated={isAuthenticated} authLoading={authLoading}/>)}</div>
  </section>;
}
