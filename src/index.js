import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { resolveMongoUri, seedDatabase } from "./seed.js";
import { syncSeedAssets } from "./seedAssets.js";

const port = Number(process.env.PORT || 4100);
const uri = resolveMongoUri();

await mongoose.connect(uri);

// Ensure uploads/ always has the bundled hero video/images (important on ephemeral disks like Render).
syncSeedAssets();

// Auto-seed once if the database is empty (set AUTO_SEED=false to disable).
if (process.env.AUTO_SEED !== "false") {
  await seedDatabase({ ifEmpty: true, reuseConnection: true });
}

const app = createApp();
app.listen(port, "0.0.0.0", () => {
  console.log(`Naulomatic API listening on port ${port}`);
});
