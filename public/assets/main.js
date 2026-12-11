const nav = document.getElementById('nav');
const burger = document.querySelector('.burger');
burger.addEventListener('click', () => {
  burger.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
});

document.querySelectorAll('.has-sub > button').forEach((button) => {
  button.addEventListener('click', () => {
    button.setAttribute('aria-expanded', String(button.parentElement.classList.toggle('open')));
  });
});

const zoomLinks = document.querySelectorAll('a[data-zoom]');
if (zoomLinks.length) {
  const dialog = document.createElement('dialog');
  dialog.className = 'zoom';
  const image = document.createElement('img');
  dialog.append(image);
  document.body.append(dialog);
  dialog.addEventListener('click', () => dialog.close());
  zoomLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      image.src = link.href;
      image.alt = link.querySelector('img').alt;
      dialog.showModal();
    });
  });
}
