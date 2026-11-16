async function inspectRemoteOK() {
  const res = await fetch('https://remoteok.com/api', {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  });
  const data = await res.json();
  // first element is legal/meta, 2nd onward are jobs
  for (let i = 1; i <= 3; i++) {
    const job = data[i];
    console.log(`\n=== Job ${i} ===`);
    console.log('ID:', job.id);
    console.log('Position:', job.position);
    console.log('Company:', job.company);
    console.log('Tags:', job.tags);
    console.log('Location:', job.location);
    console.log('URL:', job.url);
    console.log('Apply URL:', job.apply_url);
    console.log('Description length:', job.description?.length);
  }
}

inspectRemoteOK();

