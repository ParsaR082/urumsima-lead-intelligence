async function inspectDivarPostDetail() {
  const token = 'ga2bQJLT';
  const url = `https://api.divar.ir/v8/posts-v2/web/${token}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
  });
  console.log('Post detail status:', res.status);
  if (res.ok) {
    const data = await res.json();
    console.log('Post detail top keys:', Object.keys(data));
    const title = data.data?.share?.title || data.widgets?.header?.title;
    const description = data.data?.description || data.widgets?.description;
    console.log('Title:', title);
    console.log('Description:', description?.slice(0, 300));
    console.log('Web widgets count:', data.widgets?.list_data?.length);
    if (data.widgets?.contact) {
      console.log('Contact widget:', data.widgets.contact);
    }
  }
}

inspectDivarPostDetail();

