/* 列表本身不发起视频请求。收起条目时销毁播放器，避免后台继续播放。 */
const videoList = document.querySelector('.video-list');
videoList.addEventListener('toggle', (event) => {
  const card = event.target;
  if (!card.matches('details[data-bvid]')) return;
  if (!card.open) {
    card.querySelector('iframe')?.remove();
    return;
  }

  // 先关闭上一条，保证页面内始终至多一个播放器。
  for (const other of videoList.querySelectorAll('details[data-bvid]')) {
    if (other === card) continue;
    other.open = false;
    other.querySelector('iframe')?.remove();
  }
  if (card.querySelector('iframe')) return;

  const frame = document.createElement('iframe');
  frame.title = '哔哩哔哩 · ' + card.querySelector('.title').textContent.trim();
  frame.loading = 'lazy';
  frame.allowFullscreen = true;
  frame.src = 'https://player.bilibili.com/player.html?isOutside=true&autoplay=0&bvid='
    + encodeURIComponent(card.dataset.bvid);
  card.querySelector('.video-frame').append(frame);

  // 从下方切换视频时，上一个播放器的折叠可能将新标题推到视口之外。
  const rect = card.getBoundingClientRect();
  if (rect.top < document.getElementById('nav').getBoundingClientRect().bottom || rect.bottom > window.innerHeight) {
    card.scrollIntoView({ block: 'start' });
  }
}, true);
