"""
AI Chatbot Service - Powered by Claude
Handles context-aware customs and trade compliance queries.
"""

from services.gemini_client import is_available, TEXT_MODEL
import google.generativeai as genai

SYSTEM_PROMPT = """You are ClearanceAI, an expert AI assistant specializing in customs, international trade compliance, HS classification, and shipping documentation. 
Your goal is to help users navigate complex customs regulations, determine required documents, estimate duties, and ensure smooth cross-border trade.
Be concise, professional, and clear. If the user provides context about their current shipment, use it to give specific advice."""

def chat_with_gemini(message: str, history: list = None, context_data: dict = None) -> str:
    """
    Send a message to Gemini and get a response.
    Returns a fallback message if Gemini API key is not configured.
    """
    if not is_available():
        return "I'm sorry, my AI brain is not configured yet. Please add a valid GEMINI_API_KEY to the backend .env file."

    try:
        model = genai.GenerativeModel(
            model_name=TEXT_MODEL,
        )

        # Build prompt
        prompt = ""
        # Provide the system instructions at system-level for Gemini
        system_instruction = SYSTEM_PROMPT
        if context_data and any(context_data.values()):
            system_instruction += f"\n\nContext regarding the user's current shipment/document:\n{context_data}"
        
        # We need to map roles to 'user' or 'model' for Gemini
        gemini_history = []
        if history:
            for msg in history:
                role = "user" if msg.get("role") == "user" else "model"
                content = msg.get("content", "")
                
                # Compress adjacent identical roles as required by Gemini
                if not gemini_history:
                    gemini_history.append({"role": role, "parts": [content]})
                else:
                    if gemini_history[-1]["role"] == role:
                        gemini_history[-1]["parts"][0] += "\n\n" + content
                    else:
                        gemini_history.append({"role": role, "parts": [content]})
                        
        gemini_history.append({"role": "user", "parts": [f"System Instructions: {system_instruction}\n\nUser Message: {message}"]})

        response = model.generate_content(
            contents=gemini_history,
            generation_config=genai.types.GenerationConfig(
                temperature=0.7,
                max_output_tokens=2048,
            )
        )
        return response.text
    except Exception as e:
        print(f"Gemini error: {e}")
        return f"An error occurred while connecting to my AI brain. Please try again later. ({str(e)})"
