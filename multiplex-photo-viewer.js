(() => {
  const modal = document.getElementById('project-photo-modal');
  if (!modal || typeof modal.showModal !== 'function') return;
  const zoom = document.getElementById('project-photo-zoom');
  const modalCaption = document.getElementById('project-photo-caption');
  document.querySelectorAll('.progress-gallery figure a').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const image = link.querySelector('img');
      const caption = link.closest('figure').querySelector('figcaption');
      if (!image || !caption) return;
      event.preventDefault();
      zoom.alt = image.alt;
      zoom.className = image.className;
      zoom.src = link.href;
      modalCaption.textContent = caption.textContent;
      modal.showModal();
    });
  });
})();
