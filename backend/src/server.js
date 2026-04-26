import "dotenv/config";

import cors from "cors";
import express from "express";
import multer from "multer";

import { getAiStatus, loadAiModel, predictGem } from "./ai.js";
import { connectDatabase, getCollection } from "./db.js";

const app = express();
const upload = multer({ storage: multer.memoryStorage() });
const port = Number(process.env.PORT || 8000);
const host = process.env.HOST || "127.0.0.1";

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ message: "Welcome to Pinnawala Gems Backend API. Server is running!" });
});

app.get("/api/ai-status", (_req, res) => {
  res.json(getAiStatus());
});

app.post("/api/predict-gem", upload.single("file"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ detail: "No image file uploaded." });
    }

    const result = await predictGem(req.file.buffer);
    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

app.get("/api/gemstones/", async (_req, res, next) => {
  try {
    const gemstones = await getCollection("gemstones").find({}).limit(100).toArray();
    return res.json(gemstones.map((gem) => ({ ...gem, _id: gem._id.toString() })));
  } catch (error) {
    return next(error);
  }
});

app.post("/api/gemstones/", async (req, res, next) => {
  try {
    const gem = normalizeGemstone(req.body);
    const result = await getCollection("gemstones").insertOne(gem);
    return res.json({ message: "Gemstone added successfully", id: result.insertedId.toString() });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/offers/", async (req, res, next) => {
  try {
    const offer = normalizeOffer(req.body);
    const result = await getCollection("offers").insertOne(offer);
    return res.json({ message: "Offer submitted successfully", offer_id: result.insertedId.toString() });
  } catch (error) {
    return next(error);
  }
});

app.use((error, _req, res, _next) => {
  const status = error.status || 500;
  res.status(status).json({ detail: error.message || "Internal server error." });
});

await connectDatabase();
await loadAiModel();

app.listen(port, host, () => {
  console.log(`Pinnawala Gems Node backend running at http://${host}:${port}`);
});

function normalizeGemstone(body) {
  const required = ["seller_id", "name", "gem_type", "color", "weight_carats", "base_price"];
  for (const field of required) {
    if (body[field] === undefined || body[field] === null || body[field] === "") {
      const error = new Error(`${field} is required.`);
      error.status = 422;
      throw error;
    }
  }

  return {
    seller_id: String(body.seller_id),
    name: String(body.name),
    gem_type: String(body.gem_type),
    color: String(body.color),
    weight_carats: Number(body.weight_carats),
    listing_type: body.listing_type || "Direct_Sale",
    base_price: Number(body.base_price),
    status: body.status || "Pending_Approval",
    image_url: body.image_url || "https://via.placeholder.com/250?text=No+Image",
  };
}

function normalizeOffer(body) {
  if (!body.gem_id) {
    const error = new Error("gem_id is required.");
    error.status = 422;
    throw error;
  }

  if (!body.offer_amount || Number(body.offer_amount) <= 0) {
    const error = new Error("offer_amount must be greater than 0.");
    error.status = 422;
    throw error;
  }

  return {
    gem_id: String(body.gem_id),
    buyer_id: body.buyer_id || "buyer_123",
    offer_amount: Number(body.offer_amount),
    status: body.status || "Pending",
  };
}
