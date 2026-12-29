const form = document.querySelector<HTMLFormElement>('[data-quote-form]');
const success = document.querySelector<HTMLElement>('[data-quote-success]');

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (digits.length > 6) return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  if (digits.length > 3) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return digits ? `(${digits}` : '';
}

function initForm(form: HTMLFormElement, success: HTMLElement) {
  const name = form.querySelector<HTMLInputElement>('[name="name"]');
  const phone = form.querySelector<HTMLInputElement>('[name="phone"]');
  const button = form.querySelector<HTMLButtonElement>('[type="submit"]');
  const error = form.querySelector<HTMLElement>('[data-quote-error]');
  if (!name || !phone || !button || !error) return;
  const buttonText = button.textContent;

  // The services on the home page link here with their name.
  const service = form.querySelector<HTMLSelectElement>('[name="service"]');
  const requested = new URLSearchParams(location.search).get('service');
  if (service && [...service.options].some(({ value }) => value === requested)) {
    service.value = requested ?? '';
  }

  name.addEventListener('input', () => {
    if (/\d/.test(name.value)) name.value = name.value.replace(/\d/g, '');
  });
  phone.addEventListener('input', () => (phone.value = formatPhone(phone.value)));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    button.textContent = 'Sending…';
    error.hidden = true;

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      // Formspree refuses this kind of request while reCAPTCHA is on in its settings. A normal
      // form submission still works: Formspree then shows the reCAPTCHA on its own page.
      if (response.status === 403) {
        form.submit();
        return;
      }
      if (!response.ok) throw new Error(`Form service responded with ${response.status}`);
      const firstName = success.querySelector('[data-quote-name]');
      if (firstName) firstName.textContent = name.value.split(' ')[0] || 'there';
      form.hidden = true;
      success.hidden = false;
      success.focus();
    } catch {
      error.hidden = false;
    } finally {
      button.disabled = false;
      button.textContent = buttonText;
    }
  });
}

if (form && success) initForm(form, success);
