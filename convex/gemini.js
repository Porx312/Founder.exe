export const modelId = "google/gemini-3.1-flash-lite";
export function geminiKey(env) {
  return (
    env.GOOGLE_GENERATIVE_AI_API_KEY?.trim() ||
    env.GEMINI_API_KEY?.trim() ||
    env.GOOGLE_API_KEY?.trim()
  );
}
