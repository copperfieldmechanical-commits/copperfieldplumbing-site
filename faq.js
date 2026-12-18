const search = document.querySelector('#faq-search');
const status = document.querySelector('#faq-count');
const groups = Array.from(document.querySelectorAll('.faq-group'), section => ({
  section,
  topic: document.querySelector('.faq-topics a[href="#' + section.querySelector('h2').id + '"]').closest('li'),
  items: Array.from(section.querySelectorAll('details'), item => ({
    item,
    text: item.textContent.toLowerCase()
  }))
}));
search.closest('.faq-search').hidden = false;
search.addEventListener('input', () => {
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let total = 0;
  for (const { section, topic, items } of groups) {
    let matches = 0;
    for (const { item, text } of items) {
      const visible = terms.every(term => text.includes(term));
      item.hidden = !visible;
      if (visible) matches += 1;
    }
    section.hidden = matches === 0;
    topic.hidden = matches === 0;
    total += matches;
  }
  status.hidden = terms.length === 0;
  status.textContent = total ? total + (total === 1 ? ' matching question' : ' matching questions') : 'No matching questions. Try another search.';
});
