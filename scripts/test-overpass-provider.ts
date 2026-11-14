import { OverpassDiscoveryProvider } from "../src/modules/discovery/providers/overpass.provider.js";

const provider = new OverpassDiscoveryProvider();

async function run() {
  console.log("Testing provider.testConnection()...");
  const res = await provider.testConnection();
  console.log("Result:", JSON.stringify(res, null, 2));
}

run();
