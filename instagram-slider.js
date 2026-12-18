(async function () {
  const section = document.getElementById('instagram-updates');
  if (!section) return;
  const instagram = url => typeof url === 'string' && /^https:\/\/www\.instagram\.com\/(reel|p)\/[A-Za-z0-9_-]+\/$/.test(url);
  const youtube = url => typeof url === 'string' && /^https:\/\/www\.youtube\.com\/shorts\/[A-Za-z0-9_-]{11}$/.test(url);
  const facebook = url => typeof url === 'string' && /^https:\/\/(www\.)?facebook\.com\/reel\/\d+\/$/.test(url);
  let posts;
  try {
    const response = await fetch('./instagram-posts.json');
    if (!response.ok) return;
    const payload = await response.json();
    if (!Array.isArray(payload)) return;
    posts = payload.filter(p =>
      p && typeof p.title === 'string' && p.title.trim() &&
      typeof p.caption === 'string' && p.caption.trim() &&
      instagram(p.url) && facebook(p.facebookUrl) && youtube(p.youtubeUrl) &&
      typeof p.image === 'string' && /^instagram-covers\/[A-Za-z0-9_-]+\.(webp|jpg|png)$/.test(p.image)
    ).slice(0, 10);
  } catch { return; }
  if (!posts.length) return;
  const slide = section.querySelector('.instagram-slide');
  const controls = section.querySelector('.instagram-controls');
  const pause = section.querySelector('[data-instagram-pause]');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0, paused = motion.matches || Boolean(posts[0].clip), hovered = false, timer;
  const el = (tag, cls, content) => {
    const item = document.createElement(tag);
    if (cls) item.className = cls;
    if (content) item.textContent = content;
    return item;
  };
  function socialAction(platform, name, href, action = 'View on') {
    const link = el('a', 'instagram-cta');
    link.href = href;
    const label = el('span', 'social-platform');
    const icon = el('img', 'social-platform-icon');
    icon.src = './icons/' + platform + '.svg';
    icon.alt = '';
    icon.width = 24;
    icon.height = 24;
    if (action) label.append(el('span', 'instagram-cta-text', action + ' '));
    label.append(icon, el('span', 'instagram-cta-text', name));
    link.append(label);
    return link;
  }
  function show(index) {
    current = (index + posts.length) % posts.length;
    const post = posts[current];
    const card = el('article','instagram-card');
    const cover = el('a','instagram-cover');
    cover.href = youtube(post.youtubeUrl) ? post.youtubeUrl : post.url;
    cover.setAttribute('aria-label', 'Watch ' + post.title + (youtube(post.youtubeUrl) ? ' on YouTube' : ' on Instagram'));
    const img = el('img');
    img.src = './' + post.image;
    img.alt = typeof post.alt === 'string' ? post.alt : '';
    img.width = 360;
    img.height = 640;
    img.decoding = 'async';
    const copy = el('div','instagram-copy');
    const actions = el('div','instagram-card-links');
    actions.append(
      socialAction('instagram', 'Instagram', post.url),
      socialAction('facebook', 'Facebook', post.facebookUrl),
      socialAction('youtube', 'YouTube', post.youtubeUrl, 'Watch on')
    );
    copy.append(el('h3','',post.title), el('p','',post.caption), actions);
    cover.append(img);
    let media = cover;
    if (typeof post.clip === 'string' && /^clips\/[a-z0-9-]+\.mp4$/.test(post.clip)) {
      const video = el('video', 'instagram-video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'none';
      video.poster = './' + post.image;
      video.src = './' + post.clip;
      video.setAttribute('aria-label', 'Play ' + post.title);
      video.addEventListener('play', () => { paused = true; sync(); });
      video.addEventListener('error', () => { if (media === video) video.replaceWith(cover); }, {once:true});
      media = video;
      if (post.credit === true) {
        const credit = el('p', 'instagram-credit', 'Illustrative visuals. Music: “Undertow” by ');
        const artist = el('a', '', 'Scott Buckley'); artist.href = 'https://www.scottbuckley.com.au/';
        const license = el('a', '', 'CC BY 4.0'); license.href = 'https://creativecommons.org/licenses/by/4.0/';
        credit.append(artist, ' · ', license, ' · Trimmed and faded.');
        copy.append(credit);
      }
    }
    card.append(media,copy);
    slide.replaceChildren(card);
  }
  function sync() {
    pause.textContent = paused ? 'Play' : 'Pause';
    clearInterval(timer);
    if (!paused) timer = setInterval(() => {
      if (!document.hidden && !hovered && !slide.contains(document.activeElement)) show(current + 1);
    }, 5000);
  }
  show(0);
  section.hidden = false;
  if (posts.length < 2) return;
  controls.hidden = false;
  controls.querySelectorAll('[data-instagram-step]').forEach(button => {
    button.addEventListener('click', () => {
      paused = true;
      show(current + Number(button.dataset.instagramStep));
      sync();
    });
  });
  pause.addEventListener('click', () => { paused = !paused; sync(); });
  slide.addEventListener('mouseenter', () => { hovered = true; });
  slide.addEventListener('mouseleave', () => { hovered = false; });
  motion.addEventListener('change', e => { if (e.matches) { paused = true; sync(); } });
  sync();
})();
