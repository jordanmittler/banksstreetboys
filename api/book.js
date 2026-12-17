module.exports = async function (req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { RESEND_API_KEY, BOOKING_FROM } = process.env;

    if (!RESEND_API_KEY || !BOOKING_FROM) {
        console.error('Missing email configuration');
        return res.status(503).json({ error: 'Service unavailable' });
    }

    let b = req.body;

    if (typeof b === 'string') {
        try {
            b = JSON.parse(b);
        } catch {
            return res.status(400).json({ error: 'Invalid request' });
        }
    }

    if (!b || typeof b !== 'object' || Array.isArray(b) || b.website) {
        return res.status(400).json({ error: 'Invalid request' });
    }

    const limits = {
        first_name: 100,
        last_name: 100,
        email: 254,
        phone: 40,
        message: 5000,
        source: 200
    };

    const p = {};

    for (const [field, limit] of Object.entries(limits)) {
        if (b[field] != null && typeof b[field] !== 'string') {
            return res.status(400).json({ error: 'Invalid field' });
        }

        p[field] = (b[field] || '').trim();

        if (p[field].length > limit) {
            return res.status(400).json({ error: 'Field too long' });
        }
    }

    if (
        !p.first_name ||
        !p.last_name ||
        !p.message ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) ||
        typeof b.id !== 'string' ||
        !/^[a-f0-9-]{36}$/i.test(b.id)
    ) {
        return res.status(400).json({ error: 'Invalid booking details' });
    }

    const email = {
        from: BOOKING_FROM,
        to: ['banksstreetboys@gmail.com'],
        reply_to: p.email,
        subject: 'New BSB Booking Inquiry',
        text: [
            'NEW BANKS STREET BOYS BOOKING INQUIRY',
            '',
            `Name: ${p.first_name} ${p.last_name}`,
            `Email: ${p.email}`,
            `Phone: ${p.phone || 'Not provided'}`,
            '',
            'Message:',
            p.message,
            '',
            `How they heard about us: ${p.source || 'Not provided'}`
        ].join('\n')
    };

    const body = JSON.stringify(email);
    const hash = require('node:crypto')
        .createHash('sha256')
        .update(body)
        .digest('hex');

    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const response = await fetch(
                'https://api.resend.com/emails',
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${RESEND_API_KEY}`,
                        'Content-Type': 'application/json',
                        'Idempotency-Key': `${b.id}-${hash}`
                    },
                    body,
                    signal: AbortSignal.timeout(5000)
                }
            );

            if (response.ok) {
                return res.status(200).json({ saved: true });
            }

            console.error('Resend HTTP status:', response.status);

            if (response.status < 500 && response.status !== 429) {
                break;
            }
        } catch (err) {
            console.error('Email request failed:', err.name);
        }

        if (attempt === 0) {
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }

    return res.status(503).json({
        error: 'Unable to send inquiry'
    });
};
