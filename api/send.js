const { Resend } = require('resend');

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function safeError(res, status, publicMessage) {
    return res.status(status).json({ success: false, message: publicMessage });
}

module.exports = async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return safeError(res, 405, 'Method not allowed');
    }

    const body = req.body || {};
    const nama = typeof body.nama === 'string' ? body.nama.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const subjek = typeof body.subjek === 'string' ? body.subjek.trim() : '';
    const pesan = typeof body.pesan === 'string' ? body.pesan.trim() : '';

    if (!nama || !email || !subjek || !pesan) {
        return safeError(res, 400, 'Semua kolom wajib diisi.');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return safeError(res, 400, 'Format email tidak valid.');
    }

    if (nama.length > 100 || email.length > 254 || subjek.length > 150 || pesan.length > 5000) {
        return safeError(res, 400, 'Input terlalu panjang.');
    }

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
        console.error('Missing RESEND_API_KEY environment variable.');
        return safeError(res, 500, 'Layanan email belum dikonfigurasi.');
    }

    const recipient = process.env.CONTACT_EMAIL || 'rendiano712@gmail.com';
    const resend = new Resend(apiKey);

    try {
        const result = await resend.emails.send({
            from: 'onboarding@resend.dev',
            to: recipient,
            replyTo: email,
            subject: `[Portfolio Contact] ${subjek} - dari ${nama}`,
            html: `
                <h2>Pesan Baru dari Portfolio</h2>
                <p><strong>Nama Pengirim:</strong> ${escapeHtml(nama)}</p>
                <p><strong>Email Pengirim:</strong> ${escapeHtml(email)}</p>
                <p><strong>Subjek:</strong> ${escapeHtml(subjek)}</p>
                <p><strong>Isi Pesan:</strong></p>
                <p>${escapeHtml(pesan).replace(/\n/g, '<br>')}</p>
            `
        });

        if (result && result.error) {
            console.error('Resend error:', result.error);
            return safeError(res, 500, 'Gagal mengirim email.');
        }

        return res.status(200).json({ success: true, message: 'Pesan berhasil terkirim.' });
    } catch (error) {
        console.error('Resend exception:', error && error.message ? error.message : error);
        return safeError(res, 500, 'Gagal mengirim email.');
    }
};
