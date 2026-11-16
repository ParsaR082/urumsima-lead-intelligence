async function inspectDivarPosts() {
  const url = 'https://api.divar.ir/v8/postlist/w/search';
  const payload = {
    city_ids: ["1"], // Tehran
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
  const postCards = data.list_widgets?.filter((w: any) => w.data?.action?.payload?.token || w.data?.token);
  console.log('Real Post cards found:', postCards?.length);
  if (postCards && postCards.length > 0) {
    for (let i = 0; i < Math.min(3, postCards.length); i++) {
      const p = postCards[i].data;
      const token = p.action?.payload?.token || p.token;
      console.log(`\n--- Post ${i + 1} ---`);
      console.log('Title:', p.title);
      console.log('Token:', token);
      console.log('Middle description / top_description_text:', p.top_description_text, '| middle:', p.middle_description_text);
      console.log('URL: https://divar.ir/v/' + token);
    }
  }
}

inspectDivarPosts();

