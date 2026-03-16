export default function handler(_req: { method?: string }, res: { status: (code: number) => { json: (body: unknown) => void } }) {
  return res.status(200).json({ status: 'ok' });
}
