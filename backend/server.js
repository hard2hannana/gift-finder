// backend/server.js
import express from "express";
import cors from "cors";
import OpenAI from "openai";
import "dotenv/config";
import {checkEnvironment} from "../utils.js";
const app = express();

app.use(cors());
app.use(express.json());

const openai = new OpenAI({
  apiKey: process.env.AI_KEY,
  baseURL: process.env.AI_URL,
});
checkEnvironment()
const SYSTEM_PROMPT = `You are the Gift Genie!
    Make your gift suggestions thoughtful and practical.
    The user will describe the gift's recipient. 
    Your response must be in structured Markdown.
    Each gift must: 
      - Have a clear heading
      - A short explanation of why it would work

    Skip intros and conclusions. 
    Only output gift suggestions.
    
    End with a section with an H2 heading titled "Questions for you" 
    that contains follow-ups that would help improve the 
    gift suggestions`;

app.post("/api/generate", async (req, res) => {
  try {
    const userPrompt = req.body?.prompt?.trim() ?? "";

    if (!userPrompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    res.status(200);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const stream = await openai.responses.create({
      model: process.env.AI_MODEL,
      instructions: SYSTEM_PROMPT,
      input: userPrompt,
      stream: true,
    });

    for await (const event of stream) {
      if (event.type !== "response.output_text.delta") continue;

      const delta = event.delta ?? "";
      if (!delta) continue;

      res.write(`data: ${JSON.stringify({ delta })}\n\n`);
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    console.error(error);

    if (!res.headersSent) {
      return res.status(500).json({ error: "Failed to generate response" });
    }

    res.write(
      `data: ${JSON.stringify({
        error: "Sorry, I can't access what I need right now. Please try again in a bit.",
      })}\n\n`,
    );
    res.end();
  }
});

app.listen(3001, () => {
  console.log("Server running on http://localhost:3001");
});
