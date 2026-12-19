export default async function handler(
  req: { method?: string; body?: any },
  res: { status: (code: number) => { json: (data: any) => any } }
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL;
  const fromEmail = process.env.FROM_EMAIL || 'notifications@imovex.site';

  if (!resendApiKey || !adminEmail) {
    return res.status(503).json({
      success: false,
      error: 'Service email non configuré (RESEND_API_KEY ou ADMIN_NOTIFICATION_EMAIL manquant).',
    });
  }

  const { subject, html } = req.body || {};
  if (typeof subject !== 'string' || subject.length > 200 || typeof html !== 'string' || html.length > 20000) {
    return res.status(400).json({ error: 'Contenu de notification invalide.' });
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `imovex Dakar <${fromEmail}>`,
        to: [adminEmail],
        subject,
        html,
      }),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({})) as { message?: string };
      return res.status(502).json({ success: false, error: errData?.message || 'Erreur Resend.' });
    }

    const data = await response.json() as { id: string };
    return res.status(200).json({ success: true, id: data.id, method: 'resend' });
  } catch {
    return res.status(502).json({ success: false, error: 'Erreur réseau lors de l’envoi.' });
  }
}
