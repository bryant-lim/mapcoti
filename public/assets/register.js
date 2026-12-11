const form = document.getElementById('register');
const status = document.getElementById('status');
const LIMIT = 1.5 * 1024 * 1024;

// Shrink phone photos of receipts so they fit in the free database.
async function prepare(file) {
  if (!file.type.startsWith('image/')) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.82));
  return new File([blob], 'receipt.jpg', { type: 'image/jpeg' });
}

function fail(message) {
  status.className = 'error';
  status.textContent = message;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  status.className = '';
  status.textContent = 'Submitting…';
  try {
    const data = new FormData(form);
    const receipt = await prepare(data.get('payment_proof'));
    if (receipt.size > LIMIT) return fail('The payment proof is too large. Please upload a file under 1.5 MB.');
    data.set('payment_proof', receipt);
    const response = await fetch(form.action, { method: 'POST', body: data });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return fail(result.error || 'Something went wrong. Please try again or email enquiry@mapcoti.org.');
    const done = document.createElement('div');
    done.className = 'done';
    done.innerHTML = '<h2>Application received</h2><p></p><a class="btn" href="/">Back to home</a>';
    done.querySelector('p').textContent = `Thank you. Your reference number is ${result.reference}. Please keep it for follow-up.`;
    form.replaceWith(done);
    done.scrollIntoView({ block: 'center' });
  } catch {
    fail('We could not submit your application. Check your connection and the uploaded file, then try again.');
  } finally {
    button.disabled = false;
  }
});
