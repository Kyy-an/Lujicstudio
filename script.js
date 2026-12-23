async function loadConfig() {
    try {
        const response = await fetch('./config.json');

        if (!response.ok) {
            throw new Error('Gagal membaca config.json');
        }

        const config = await response.json();

        if (!config.whatsapp) {
            throw new Error('Nomor WhatsApp tidak ditemukan');
        }

        document.querySelectorAll('[data-wa]').forEach(button => {
            const message = button.dataset.message || 'Halo, saya ingin bertanya.';

            button.href = `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(message)}`;

            button.target = '_blank';
            button.rel = 'noopener noreferrer';
        });

    } catch (error) {
        console.error('WhatsApp Error:', error);
    }
}

document.getElementById('year').textContent = new Date().getFullYear();
document.addEventListener('DOMContentLoaded', loadConfig);
