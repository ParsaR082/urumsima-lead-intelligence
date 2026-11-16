async function inspectWidgets() {
  const url = 'https://api.divar.ir/v8/postlist/w/search';
  const payload = {
    city_ids: ["1"], // 1 is Tehran
    search_data: {
      query: "طراحی سایت"
    }
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    },
    body: JSON.stringify(payload)
  });
  const data = await res.json();
  console.log('list_widgets count:', data.list_widgets?.length);
  if (data.list_widgets?.length > 0) {
    const postWidgets = data.list_widgets.filter((w: any) => w.widget_type === 'POST_ROW' || w.data?.token || w.data?.title);
    console.log('Posts count:', postWidgets.length);
    if (postWidgets.length > 0) {
      console.log('First post:', JSON.stringify(postWidgets[0], null, 2));
    }
  }
}

inspectWidgets();

