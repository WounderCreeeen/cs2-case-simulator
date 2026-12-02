import { useState } from 'react';
import { LockKeyhole, LogIn, UserPlus } from 'lucide-react';

export default function AuthPage({ initialMode, onAuthenticated }) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isRegistering = mode === 'register';

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось выполнить запрос.');
      await onAuthenticated(data.user);
    } catch (requestError) {
      setError(requestError instanceof TypeError
        ? 'Не удалось подключиться к серверу. Проверьте, что сервер запущен.'
        : requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  return <section className="auth-page">
    <div className="auth-card">
      <div className="auth-icon">{isRegistering ? <UserPlus size={22}/> : <LogIn size={22}/>}</div>
      <span className="eyebrow">АККАУНТ CASE//DROP</span>
      <h1>{isRegistering ? 'Создать аккаунт' : 'С возвращением'}</h1>
      <p>{isRegistering ? 'Зарегистрируйтесь, чтобы открывать кейсы и сохранять предметы.' : 'Войдите, чтобы продолжить открывать кейсы и видеть свой баланс.'}</p>

      <form onSubmit={submit}>
        <label htmlFor="auth-email">Электронная почта</label>
        <input
          id="auth-email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          value={email}
          onChange={event => setEmail(event.target.value)}
        />
        <label htmlFor="auth-password">Пароль</label>
        <input
          id="auth-password"
          type="password"
          autoComplete={isRegistering ? 'new-password' : 'current-password'}
          minLength={8}
          maxLength={128}
          required
          value={password}
          onChange={event => setPassword(event.target.value)}
        />
        <span className="auth-hint"><LockKeyhole size={13}/> Не менее 8 символов</span>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="primary-btn auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'ПОДОЖДИТЕ...' : isRegistering ? 'ЗАРЕГИСТРИРОВАТЬСЯ' : 'ВОЙТИ'}
        </button>
      </form>

      <div className="auth-switch">
        {isRegistering ? 'Уже есть аккаунт?' : 'Впервые здесь?'}
        <button type="button" onClick={() => changeMode(isRegistering ? 'login' : 'register')}>
          {isRegistering ? 'Войти' : 'Создать аккаунт'}
        </button>
      </div>
    </div>
  </section>;
}
