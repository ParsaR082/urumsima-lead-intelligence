async function testDivarV8Postlist() {
  const url = 'https://api.divar.ir/v8/postlist/w/search';
  const payload = {
    city_ids: ["1"], // Tehran or all cities
    search_data: {
      query: "طراحی سایت"
    }
  };
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    },
    body: JSON.stringify(payload)
  });
  console.log('Divar postlist status:', res.status);
  const data = await res.json();
  console.log('Top keys:', Object.keys(data));
  if (data.widget_list) {
    console.log('widget_list length:', data.widget_list.length);
    const postCards = data.widget_list.filter((w: any) => w.widget_type === 'POST_ROW');
    console.log('POST_ROW widgets count:', postCards.length);
    if (postCards.length > 0) {
      console.log('Sample POST_ROW:', JSON.stringify(postCards[0].data, null, 2));
    }
  }
}

testDivarV8Postlist();

