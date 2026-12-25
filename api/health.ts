interface VercelRes {
  status: (code: number) => { json: (data: unknown) => void };
}

export default function handler(_req: unknown, res: VercelRes) {
  res.status(200).json({
    ok: true,
    geminiConfigured: Boolean((process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()),
    geminiModel: (process.env.GEMINI_MODEL || 'gemini-helium').trim(),
  });
}
