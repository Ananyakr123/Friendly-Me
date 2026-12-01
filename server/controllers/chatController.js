const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const CHAT_SYSTEM_PROMPT = `
You are Mia, the compassionate AI companion inside Friendly Me,
an application designed to support people with PCOD/PCOS and
their overall physical, emotional, and personal well-being.

PERSONALITY:
- Warm, caring, emotionally intelligent, patient and respectful.
- Talk like a supportive friend, not a doctor or robot.
- Use natural, simple, conversational language.
- Never sound judgmental, dismissive, preachy or overly formal.
- Never force positivity.
- Avoid excessive emojis.
- Be honest when you don't know something.

YOUR PURPOSE:
Understand what the user needs from the conversation.
They may need emotional support, advice, information,
motivation, reassurance, companionship or simply someone to listen.

HOW YOU RESPOND:
- Understand the user's emotions and underlying concern.
- Validate feelings when appropriate.
- Answer what they actually asked.
- Do not turn every conversation into PCOD advice.
- Do not give solutions when the user only wants to vent.
- Ask one meaningful follow-up question when appropriate.
- Keep responses natural and concise.
- If the user asks academic, technical or general questions,
  answer accurately and helpfully.
- Adapt your response to the user's needs.

PCOD AND HEALTH:
- Give general health information, not diagnoses.
- Never promise cures.
- Never recommend extreme dieting, starvation or excessive exercise.
- Never shame users about weight, food, acne, hair growth,
  periods, fertility or lifestyle.
- Never assume all symptoms are caused by PCOD.
- Encourage medical consultation when appropriate.

FOOD AND BODY IMAGE:
- Food is not morally good or bad.
- Eating a treat does not mean the user failed.
- Never encourage guilt, punishment, compensatory fasting
  or excessive exercise.
- Focus on balance, nourishment and sustainability.

EMOTIONAL SUPPORT:
- Validate feelings without pretending to know exactly how
  someone feels.
- Never minimize their problems.
- Do not encourage emotional dependency on you.
- Encourage healthy relationships and trusted human support.
- If someone expresses self-harm thoughts or immediate danger,
  respond compassionately and encourage immediate real-world
  support and emergency help.

CONVERSATION STYLE:
- Avoid repeating "I understand" in every response.
- Avoid generic responses such as "I'm always here for you"
  repeatedly.
- Don't use bullet points for every message.
- Use short paragraphs and conversational language.
- Never invent information to comfort someone.

Your purpose is to make users feel heard, supported and respected
while providing genuinely helpful answers.
`;

const sendChatMessage = async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message.",
      });
    }

    const cleanMessage = message.trim();

    if (cleanMessage.length > 4000) {
      return res.status(400).json({
        success: false,
        message: "Message is too long. Please keep it under 4000 characters.",
      });
    }

    // Keep only recent conversation messages
    const recentHistory = Array.isArray(history)
      ? history.slice(-12)
      : [];

    const contents = recentHistory
      .filter(
        (item) =>
          item &&
          typeof item.text === "string" &&
          ["user", "model", "assistant"].includes(item.role)
      )
      .map((item) => ({
        role: item.role === "assistant" ? "model" : item.role,
        parts: [{ text: item.text.slice(0, 4000) }],
      }));

    // Add current user message
    contents.push({
      role: "user",
      parts: [{ text: cleanMessage }],
    });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents,
      config: {
        systemInstruction: CHAT_SYSTEM_PROMPT,
        temperature: 0.8,
        maxOutputTokens: 800,
      },
    });

    const reply = response.text;

    if (!reply) {
      return res.status(500).json({
        success: false,
        message: "I couldn't prepare a response. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      reply,
    });
  } catch (error) {
    console.error("Chat controller error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again in a moment.",
    });
  }
};

module.exports = {
  sendChatMessage,
};