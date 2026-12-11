import { brandName } from './brand.js?v=53a83d0ad2e3';

export function renderEntry(view, { loading = false, onLogin, message = '' } = {}) {
  const screen = document.createElement('section');
  screen.className = 'entry-screen';
  screen.classList.add('launch-screen');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = loading ? 'Открываем ' + brandName + '…' : (message || 'Откройте ' + brandName + ' через Telegram.');
  screen.append(status);
  if (!loading) {
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'entry-submit light-button';
    retry.textContent = message ? 'Повторить' : 'Открыть в Telegram';
    retry.onclick = async () => {
      retry.disabled = true;
      try { await onLogin(); } catch (error) { status.textContent = error.message; }
      finally { retry.disabled = false; }
    };
    screen.append(retry);
  }
  view.replaceChildren(screen);
  view.dataset.route = loading ? 'loading' : 'launch-help';
}

