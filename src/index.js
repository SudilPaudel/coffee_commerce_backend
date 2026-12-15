import "dotenv/config";
import mongoose from "mongoose";
import { createApp } from "./app.js";

const port = Number(process.env.PORT || 4100);
const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/solenne_commerce";

await mongoose.connect(uri);
const app = createApp();
app.listen(port, () => {
  console.log(`Solenne API listening on http://localhost:${port}`);
});
