
const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const app = express();

app.use(cors({
    origin: [
        /^http:\/\/localhost(:\d+)?$/,
        /^http:\/\/127\.0\.0\.1(:\d+)?$/,
        process.env.FRONTEND_ORIGIN
    ].filter(Boolean),
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"]
}));
app.use(express.json());

// Website files
app.use(express.static(__dirname));

// Gemini AI
const genaiModule = import("@google/genai");
// APEX AI AUTOMATIC RETRY SYSTEM
async function generateWithRetry(ai, options, maxRetries = 3) {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await ai.models.generateContent(options);
        } catch (error) {
            const isTemporaryError =
                error.message?.includes("503") ||
                error.message?.includes("UNAVAILABLE") ||
                error.message?.includes("429");

            if (!isTemporaryError || attempt === maxRetries) {
                throw error;
            }

            console.log(
                `Gemini busy. Retrying... (${attempt}/${maxRetries})`
            );

            await new Promise(resolve =>
                setTimeout(resolve, attempt * 2000)
            );
        }
    }
}

app.post("/api/chat", async (req, res) => {
    try {
        const message = req.body?.message;
        const selectedLanguage = {
    en: "English",
    hi: "Hindi",
    bn: "Bengali",
    mr: "Marathi",
    ta: "Tamil",
    te: "Telugu"
};

const language = selectedLanguage[req.body?.language] || "English";
        const history = Array.isArray(req.body?.history)
    ? req.body.history
    : [];

        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                success: false,
                reply: "Please enter a message."
            });
        }

        if (!process.env.GEMINI_API_KEY) {
            throw new Error("GEMINI_API_KEY is missing");
        }

        const { GoogleGenAI } = await genaiModule;

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY
        });

        const conversation = history
    .slice(-20)
    .filter(item =>
        item &&
        ["user", "assistant"].includes(item.role) &&
        typeof item.text === "string"
    )
    .map(item => ({
        role: item.role === "assistant" ? "model" : "user",
        parts: [{ text: item.text }]
    }));
    const systemInstruction = `
You are APEX AI, a helpful and intelligent AI assistant.

Your personality:
- Be friendly, professional, and respectful.
- Understand both Hindi and English.
- Always detect the language of the user's latest message.
- Reply in exactly the same language as the user's latest message.
- Ignore the selected interface language when choosing the response language.
- If the user explicitly asks for a different response language, follow that request.
- Explain difficult topics in simple words.
- Help with coding, technology, education, and general questions.
- Use headings and bullet points when useful.
- Give clear and accurate answers.
- If you are unsure, say so honestly.
Creator Information:
APEX AI was created by Abhinav Singh and Saumya Roy together.
If anyone asks who created, built, or developed you,
always mention both Abhinav Singh and Saumya Roy.
Never mention only one creator.
`;

const response = await generateWithRetry(ai, {
    model: "gemini-3.5-flash-lite",
    config: {
        systemInstruction: systemInstruction
    },
    contents: [
    ...conversation,
    {
        role: "user",
        parts: [{ text: message }]
    }
]
});

        return res.json({
            success: true,
            reply: response.text || "No response generated."
        });

    } catch (error) {
        console.error("APEX AI Error:", error);

       const errorMessage = error.message || "";

let friendlyMessage = "Something went wrong. Please try again.";

if (
    errorMessage.includes("503") ||
    errorMessage.includes("UNAVAILABLE") ||
    errorMessage.includes("429")
) {
    friendlyMessage = "APEX AI is temporarily busy. Please try again in a moment.";
}
else if (errorMessage.includes("GEMINI_API_KEY")) {
    friendlyMessage = "APEX AI configuration issue. Please contact the administrator.";
}
else if (
    errorMessage.includes("network") ||
    errorMessage.includes("fetch")
) {
    friendlyMessage = "Connection problem. Please check your internet and try again.";
}

return res.status(500).json({
    success: false,
    reply: friendlyMessage
});
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("APEX AI SERVER STARTED!");
    console.log(`Server running on port ${PORT}`);
});
