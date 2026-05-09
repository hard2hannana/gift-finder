// frontend/src/main.js
import { marked } from "marked";
import DOMPurify from "dompurify";
import {
  autoResizeTextarea,
  setLoading,
  showStream,
} from "../../utils.js";

const giftForm = document.getElementById("gift-form");
const userInput = document.getElementById("user-input");
const outputContent = document.getElementById("output-content");

function start() {
  userInput.addEventListener("input", () => autoResizeTextarea(userInput));
  giftForm.addEventListener("submit", handleGiftRequest);
}

async function handleGiftRequest(e) {
  e.preventDefault();

  const userPrompt = userInput.value.trim();
  if (!userPrompt) return;

  setLoading(true);
  showStream();
  outputContent.innerHTML = "";

  try {
    const res = await fetch("http://localhost:3001/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt: userPrompt }),
    });

    if (!res.ok || !res.body) {
      outputContent.textContent =
        "Sorry, I can't access what I need right now. Please try again in a bit.";
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();

    let sseBuffer = "";
    let streamedMarkdown = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      sseBuffer += decoder.decode(value, { stream: true });

      const events = sseBuffer.split("\n\n");
      sseBuffer = events.pop() ?? "";

      for (const eventChunk of events) {
        const dataLine = eventChunk
          .split("\n")
          .find((line) => line.startsWith("data: "));

        if (!dataLine) continue;

        const payload = JSON.parse(dataLine.slice(6));

        if (payload.error) {
          outputContent.textContent = payload.error;
          return;
        }

        if (payload.done) {
          return;
        }

        if (payload.delta) {
          streamedMarkdown += payload.delta;
          const html = marked.parse(streamedMarkdown);
          const safeHTML = DOMPurify.sanitize(html);
          outputContent.innerHTML = safeHTML;
        }
      }
    }
  } catch (err) {
    console.error(err);
    outputContent.textContent =
      "Sorry, I can't access what I need right now. Please try again in a bit.";
  } finally {
    setLoading(false);
  }
}

start();