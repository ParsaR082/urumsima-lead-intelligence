async function inspectDivarListing() {
  const res = await fetch('https://api.divar.ir/v8/posts-v2/web/QaK139gC', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  });
  const data = await res.json();
  console.log('Post schema desc:', data.seo?.post_seo_schema?.description);
  for (const s of data.sections || []) {
    for (const w of s.widgets || []) {
      if (w.widget_type === 'DESCRIPTION_ROW') {
        console.log('Description row:', w.data?.text);
      }
    }
  }
}

inspectDivarListing();

