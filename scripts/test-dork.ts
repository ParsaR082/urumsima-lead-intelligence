async function test() {
  const queries = [
    'site:indiehackers.com OR site:producthunt.com "need developer" OR "need a website"',
    'site:forum.bubble.io OR site:forum.framer.com OR site:community.n8n.io "hire developer" OR "need developer"',
    '"website design" RFP site:sam.gov OR site:contractsfinder.service.gov.uk',
    'site:bark.com OR site:thumbtack.com "web design" OR "website"',
  ];

  for (const q of queries) {
    const encoded = encodeURIComponent(q);
    const res = await fetch('https://news.google.com/rss/search?q=' + encoded + '&hl=en-US&gl=US&ceid=US:en', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
    });
    const text = await res.text();
    const count = (text.match(/<item>/g) || []).length;
    console.log({ query: q.slice(0, 40), status: res.status, items: count });
  }
}
test();
