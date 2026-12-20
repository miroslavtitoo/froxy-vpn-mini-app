const destination = new URL('https://froxy-app.tw1.ru/');
if (location.pathname.includes('/offer/')) {
  destination.pathname = '/agreement/';
} else {
  const page = new URLSearchParams(location.search).get('page');
  if (page && /^[a-z0-9/-]{1,48}$/.test(page)) destination.searchParams.set('page', page);
  // Telegram signs the launch data and passes it in the URL fragment.
  destination.hash = location.hash;
}
location.replace(destination.href);
