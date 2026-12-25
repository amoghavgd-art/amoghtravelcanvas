import { searchWikimediaImage } from '../../lib/driftCore.ts';

interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => { json: (data: unknown) => void };
  setHeader: (name: string, value: string) => void;
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const q = req.query?.q;
  const queryStr = Array.isArray(q) ? q[0] || '' : q || '';
  const result = await searchWikimediaImage(queryStr);
  res.status(200).json(result);
}
