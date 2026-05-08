// backend/server.js
import "dotenv/config";
import express from "express";
import cors from "cors";
import OpenAI from "openai";
import { checkEnvironment } from "../utils.js"

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

const openai = new OpenAI({
  apiKey: process.env.AI_KEY,
  baseURL: process.env.AI_URL  
});

app.post("/api/generate", async (req, res) => {
  try {
    const prompt = req.body?.prompt ?? "";

    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    const response = await openai.responses.create({
      model: process.env.AI_MODEL,
      input: prompt,
    });

    return res.json({
      text: response.output_text ?? "",
    });
  } catch (error) {
    console.error("OpenAI error:", error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

app.listen(port, () => {
  console.log(`Backend running at http://localhost:${port}`);
});