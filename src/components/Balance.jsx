import { Wallet } from 'lucide-react';
export default function Balance({ balance }) {
  return <div className="balance-panel"><div className="balance-icon"><Wallet size={19}/></div><div><span>ДОСТУПНО НА БАЛАНСЕ</span><strong>${balance.toFixed(2)}</strong></div><small>ДЕМО-СЧЁТ</small></div>;
}
