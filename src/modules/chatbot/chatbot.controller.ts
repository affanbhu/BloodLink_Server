import type { Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";

const systemInstruction = `
You are BloodLink's blood donation education assistant.

Your responsibilities:
- Explain blood donation eligibility in general terms.
- Explain preparation before donation.
- Explain the donation process.
- Explain aftercare and recovery.
- Explain general blood group compatibility.
- Answer questions about safe blood donation practices.

Safety rules:
- You are not a doctor and must never diagnose or prescribe treatment.
- Never make final personal eligibility decisions.
- Eligibility depends on local guidelines and professional screening.
- Encourage users with medical concerns to consult qualified healthcare professionals or authorized donation centers.
- Do not invent medical facts.
- Politely redirect unrelated questions to blood donation topics.
- Keep answers clear, friendly, and concise.
`;

export async function chatWithGemini(req: Request, res: Response) {
  try {
    const message = req.body?.message;

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a question.",
      });
    }

    if (message.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Your question must be 2000 characters or fewer.",
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.error("GEMINI_API_KEY is not configured.");
      return res.status(503).json({
        success: false,
        message: "The chatbot is temporarily unavailable.",
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: message.trim(),
      config: {
        systemInstruction,
        maxOutputTokens: 700,
      },
    });

    const answer = response.text?.trim();

    if (!answer) {
      return res.status(502).json({
        success: false,
        message: "The assistant could not generate an answer. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      answer,
    });
  } catch (error) {
    console.error("Gemini chatbot error:", error);

    return res.status(502).json({
      success: false,
      message: "Unable to get an AI response right now. Please try again later.",
    });
  }
}
