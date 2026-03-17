export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY not set in Vercel environment variables' });
  }

  const { prompt, fileName, fileType } = req.body || {};
  if (!prompt) return res.status(400).json({ error: 'prompt is required' });

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `You are a productivity assistant. The user will describe what they need to do with a file.
Generate a concise, numbered action plan as a JSON array of strings.
Return ONLY a valid JSON array — no markdown, no explanation, no backticks.
Each item should be one clear, actionable step (max 12 words each).
Include 4–7 steps. Example: ["Step 1 description here", "Step 2 description here"]`,
        messages: [{
          role: 'user',
          content: `File: "${fileName || 'unknown'}" (${fileType || 'file'})\n\nTask: ${prompt}\n\nGenerate the action steps as a JSON array.`
        }]
      })
    });

    const data = await response.json();
    return res.status(200).json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to reach Anthropic API' });
  }
}
