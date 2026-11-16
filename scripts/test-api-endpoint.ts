async function main() {
  const res = await fetch("http://localhost:3000/api/projects/opportunities");
  const json = await res.json();
  console.log("Total Opportunities returned by API by default:", json.meta.total);
  for (const o of json.data) {
    console.log(`- [${o.projectListing?.sourcePlatform}] [Status: ${o.status}] [Score: ${o.scoreOverall}] ${o.title}`);
  }
}

main().catch(console.error);

