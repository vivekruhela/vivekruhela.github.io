// Sends the "Get new posts by email" form in the background, so readers stay on the page and see a thank-you
// instead of the newsletter service's raw answer. Brevo's own embedded form calls the same address with isAjax=1.
const form = document.querySelector('form[data-subscribe]');
if (form) {
  const box = form.closest('.subscribe');
  const thanks = box.querySelector('.sub-thanks');
  const msg = form.querySelector('.sub-msg');
  const button = form.querySelector('button');
  const email = form.querySelector('input[type="email"]');
  const label = button.textContent;

  const fail = (text, withLink) => {
    msg.textContent = text;
    if (withLink) {
      const a = document.createElement('a');
      a.href = form.action;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = 'open the sign-up page';
      msg.append(' Please try again, or ', a, '.');
    }
    msg.hidden = false;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (button.disabled) return;
    msg.hidden = true;
    button.disabled = true;
    button.textContent = 'Subscribing…';
    try {
      const url = new URL(form.action);
      url.searchParams.set('isAjax', '1');
      const res = await fetch(url, { method: 'POST', body: new FormData(form), signal: AbortSignal.timeout(15000) });
      const data = await res.json();
      if (data.success) {
        form.hidden = true;
        thanks.hidden = false;
        thanks.focus({ preventScroll: true });
      } else if (data.errors && data.errors[email.name]) {
        fail('That email address was not accepted. Please check it and try again.');
        email.focus();
      } else {
        fail('The sign-up did not go through.', true);
      }
    } catch {
      fail('I could not confirm the sign-up.', true);
    }
    button.disabled = false;
    button.textContent = label;
  });
}
