(() => {
  const serviceId = 'service_ymcp91a';
  const templateId = 'template_2gmw4jb';
  const publicKey = 'hwNG-ShfplD0kHJwf';

  async function send(templateParams) {
    if (!templateId) throw new Error('Falta configurar el Template ID de EmailJS.');

    const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: serviceId,
        template_id: templateId,
        user_id: publicKey,
        template_params: templateParams
      })
    });
    if (!response.ok) {
      const error = await response.text();
      throw new Error(error || `EmailJS respondió con el estado ${response.status}.`);
    }
  }

  window.LearnCPNBEmailJS = Object.freeze({ send });
})();
