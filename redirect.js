const destination = new URL('https://5.129.234.110/');
if (location.pathname.includes('/offer/')) {
  destination.pathname = '/offer/';
} else {
  const page = new URLSearchParams(location.search).get('page');
  if (page && /^[a-z0-9/-]{1,48}$/.test(page)) destination.searchParams.set('page', page);
  // Telegram signs the launch data and passes it in the URL fragment.
  destination.hash = location.hash;
}
location.replace(destination.href);
