export const froxy = globalThis.document?.documentElement?.dataset.brand === 'froxy';
export const brandName = froxy ? 'FROXY' : 'FAST';
export const brandLogo = froxy ? './assets/froxy/brand-lockup.svg' : './assets/fast.svg';

export function froxyArt(scene) {
  const art = document.createElement(scene === 'planet' ? 'froxy-art' : 'div');
  art.className = 'art art-' + scene;
  art.dataset.scene = scene;
  art.setAttribute('aria-hidden', 'true');
  if (scene !== 'planet') {
    const print = document.createElement('div');
    print.className = 'art-print';
    const image = new Image(356, 414);
    image.alt = '';
    const source = './assets/froxy/' + scene;
    image.addEventListener('load', () => print.classList.add('is-ready'), { once: true });
    image.srcset = source + '-small.webp 1x, ' + source + '-print.webp 3x';
    image.src = source + '-small.webp';
    print.append(image);
    if (scene === 'lock') {
      for (let i = 0; i < 6; i++) {
        const spark = document.createElement('i');
        spark.className = 'lock-spark';
        spark.style.left = (i % 2 ? 72 - i : 25 + i) + '%';
        spark.style.top = (31 + i * 7) + '%';
        spark.style.animationDelay = (-i * 1.73) + 's';
        print.append(spark);
      }
    } else {
      const lens = document.createElement('i');
      lens.className = 'beacon-lens';
      print.append(lens);
    }
    art.append(print);
  }
  return art;
}
