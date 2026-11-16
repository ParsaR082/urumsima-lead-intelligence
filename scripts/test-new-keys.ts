async function testMore() {
  // Groq test with llama-3.1-8b-instant
  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer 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",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        messages: [{ role: "user", content: "Say hello in Persian" }],
        max_tokens: 15,
      }),
    });
    const data = await res.json();
    console.log("Groq 8b:", { status: res.status, reply: data.choices?.[0]?.message?.content, error: data.error });
  } catch (e: any) {
    console.error("Groq err:", e.message);
  }

  // OpenRouter test completion with free model
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer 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",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "meta-llama/llama-3.1-8b-instruct:free",
        messages: [{ role: "user", content: "Say hello in Persian" }],
        max_tokens: 15,
      }),
    });
    const data = await res.json();
    console.log("OpenRouter Chat:", { status: res.status, reply: data.choices?.[0]?.message?.content, error: data.error });
  } catch (e: any) {
    console.error("OpenRouter err:", e.message);
  }

  // Cohere v2 chat test
  try {
    const res = await fetch("https://api.cohere.com/v2/chat", {
      method: "POST",
      headers: {
        Authorization: "Bearer B0gw81qxlgyO54MlQyMv86yvi8YDmQ6Tw6CQEMZ3",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "command-r-plus-08-2024",
        messages: [{ role: "user", content: "Say hello in Persian" }],
      }),
    });
    const data = await res.json();
    console.log("Cohere Chat:", { status: res.status, reply: data.message?.content?.[0]?.text?.slice(0, 30), error: data.message });
  } catch (e: any) {
    console.error("Cohere err:", e.message);
  }
}

testMore();
