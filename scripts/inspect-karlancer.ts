async function inspectKarlancerChannel() {
  const url = 'https://t.me/s/karlancer_projects';
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
  });
  const html = await res.text();
  const messageRegex = /<div class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;
  let match;
  let count = 0;
  while ((match = messageRegex.exec(html)) !== null && count < 3) {
    count++;
    const rawText = match[1].replace(/<br\s*[\/]?>/gi, '\n').replace(/<[^>]+>/g, '').trim();
    console.log(`\n=== Message ${count} ===`);
    console.log(rawText.slice(0, 300));
  }
}

inspectKarlancerChannel();

