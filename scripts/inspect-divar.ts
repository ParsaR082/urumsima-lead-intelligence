async function inspectDivar() {
  const url = 'https://api.divar.ir/v8/web-search/iran/services';
  const payload = {
    query: 'طراحی سایت'
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    },
    body: JSON.stringify(payload)
  });
  console.log('Divar status:', res.status);
  const data = await res.json();
  console.log('Top keys:', Object.keys(data));
  if (data.web_widgets) {
    console.log('web_widgets keys:', Object.keys(data.web_widgets));
  }
  if (data.action_log) {
    console.log('action_log:', data.action_log);
  }
  // Let's print first 300 chars of stringified
  const str = JSON.stringify(data);
  console.log('JSON length:', str.length);
  console.log('First 600 chars:', str.slice(0, 600));
}

inspectDivar();

