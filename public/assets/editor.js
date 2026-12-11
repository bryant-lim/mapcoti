const message = document.getElementById('message');

// Shrink photos before upload so they stay small in the database.
async function shrink(file) {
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
  return new File([blob], 'photo.jpg', { type: 'image/jpeg' });
}

const editor = document.querySelector('.editor');
if (editor) {
  document.execCommand('defaultParagraphSeparator', false, 'p');
  // Paste as plain text so formatting from Word or other sites does not come along.
  editor.addEventListener('paste', (event) => {
    event.preventDefault();
    document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
  });
  document.querySelectorAll('.toolbar button').forEach((button) => {
    // Keeps the text selected while the toolbar is clicked.
    button.addEventListener('mousedown', (event) => event.preventDefault());
    button.addEventListener('click', () => {
      editor.focus();
      const { command, value } = button.dataset;
      if (command === 'createLink') {
        const address = prompt('Link address', 'https://');
        if (address && /^(https?:\/\/|mailto:).+/i.test(address)) document.execCommand(command, false, address);
      } else {
        document.execCommand(command, false, value || null);
      }
    });
  });
}

async function send(form, data) {
  const response = await fetch(form.action || location.href, { method: 'POST', body: data });
  if (!response.ok) throw new Error(await response.text());
  return response;
}

document.querySelectorAll('form[data-upload]').forEach((form) => {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const buttons = form.querySelectorAll('button:not([data-command])');
    const data = new FormData(form, event.submitter);
    buttons.forEach((button) => { button.disabled = true; });
    message.textContent = 'Saving…';
    try {
      if (editor) {
        data.set('body', editor.innerHTML);
        const cover = data.get('cover');
        if (cover?.size) data.set('cover', await shrink(cover));
        const response = await send(form, data);
        location.href = response.url;
      } else {
        const files = [...form.elements.photo.files];
        for (const [index, file] of files.entries()) {
          message.textContent = `Uploading ${index + 1} of ${files.length}…`;
          const one = new FormData();
          one.set('photo', await shrink(file));
          await send(form, one);
        }
        location.reload();
      }
    } catch (error) {
      message.textContent = error.message || 'Could not save. Please try again.';
      buttons.forEach((button) => { button.disabled = false; });
    }
  });
});

document.querySelectorAll('form[data-confirm]').forEach((form) => {
  form.addEventListener('submit', (event) => {
    if (!confirm(form.dataset.confirm)) event.preventDefault();
  });
});
