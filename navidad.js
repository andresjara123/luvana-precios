// LUVANA — adornos de Navidad para el catálogo.
// Se activan solos del 1 de diciembre al 6 de enero (fecha del celular de la clienta).
// Incluye: luces bajo el menú, nieve suave, nieve sobre las fotos, moño en algunas
// tarjetas y una diapositiva navideña en el banner.
// Para probar fuera de temporada: ?navidad=1 (activar) · ?navidad=0 (desactivar).
// Respeta "reducir movimiento" del celular (sin animaciones).
(function () {
  const hoy = new Date(), mes = hoy.getMonth() + 1, dia = hoy.getDate();
  const temporada = mes === 12 || (mes === 1 && dia <= 6);
  const p = new URLSearchParams(location.search).get('navidad');
  const activo = p !== null ? p !== '0' : temporada;
  if (!activo) return;
  const nivel = 3;  // luces + nieve + fotos nevadas + banner (sin etiqueta de regalo)
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = `
  :root{--xred:#B3343A;--xgreen:#2E6B4E}
  /* Luces bajo el menú */
  .luces{position:relative;height:22px;margin-top:-1px;pointer-events:none;overflow:hidden;background:transparent}
  .luces svg{position:absolute;inset:0;width:100%;height:100%}
  .luces i{position:absolute;top:7px;width:8px;height:12px;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;box-shadow:0 0 8px 2px currentColor;background:currentColor}
  .luces i::before{content:"";position:absolute;top:-3px;left:2px;width:4px;height:4px;background:#8a7a70;border-radius:1px}
  @keyframes brilla{0%,100%{opacity:1}50%{opacity:.35}}
  .luces i{animation:brilla 2.4s ease-in-out infinite}
  /* Nieve */
  .nieve{position:fixed;inset:0;pointer-events:none;z-index:15;overflow:hidden}
  .nieve b{position:absolute;top:-12px;color:#fff;text-shadow:0 0 3px rgba(140,94,69,.55),0 0 1px rgba(140,94,69,.6);font-weight:400;user-select:none}
  @keyframes cae{to{transform:translate3d(var(--dx),105vh,0) rotate(220deg)}}
  /* Nieve sobre las fotos */
  .ph .gorro{position:absolute;left:-2px;right:-2px;top:-1px;height:18%;z-index:2;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(140,94,69,.25))}
  .ph .mono{position:absolute;right:6px;top:4%;width:34px;height:34px;z-index:3;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.18))}
  .ph .badges{top:calc(8px + 9%)}
  /* Diapositiva navideña */
  .slide.xmas{background:radial-gradient(circle at 20% 20%,#fff6 0 2px,transparent 3px) 0 0/38px 38px,radial-gradient(circle at 70% 60%,#fff8 0 1.5px,transparent 2.5px) 0 0/52px 52px,linear-gradient(135deg,#7E1F2A,#B3343A 60%,#C9584F)}
  .slide.xmas .in{min-height:inherit;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:34px 20px;color:#FFF4EC;gap:10px}
  .slide.xmas h2{font-family:'Cormorant Garamond',Georgia,serif;font-weight:600;font-size:clamp(34px,7vw,56px);line-height:1.05;margin:0}
  .slide.xmas p{margin:0;font-size:15px;max-width:30ch;opacity:.95}
  .slide.xmas .cta{margin-top:6px;background:#FFF4EC;color:#7E1F2A;border-radius:24px;padding:12px 22px;font-weight:700;text-decoration:none}
  .slide.xmas .hoja{font-size:34px;line-height:1}
  @media (prefers-reduced-motion:reduce){.luces i{animation:none}}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // Luces bajo el menú
  const top = document.querySelector('.top');
  if (top) {
    const l = document.createElement('div'); l.className = 'luces'; l.setAttribute('aria-hidden', 'true');
    l.innerHTML = '<svg preserveAspectRatio="none" viewBox="0 0 100 22"><path d="M0 4 Q5 12 10 4 T20 4 T30 4 T40 4 T50 4 T60 4 T70 4 T80 4 T90 4 T100 4" fill="none" stroke="#6b5a52" stroke-width=".35"/></svg>';
    const colores = ['#B3343A', '#C9A227', '#2E6B4E', '#BF886B', '#E8A0A8'];
    for (let k = 0; k < 20; k++) {
      const i = document.createElement('i'); const x = 2.5 + k * 5;
      i.style.left = `calc(${x}% - 4px)`; i.style.color = colores[k % colores.length];
      i.style.animationDelay = (k % 5) * 0.45 + 's'; l.appendChild(i);
    }
    top.insertAdjacentElement('afterend', l);
  }

  // Nieve suave
  if (!quieto) {
    const n = document.createElement('div'); n.className = 'nieve'; n.setAttribute('aria-hidden', 'true');
    const total = innerWidth < 600 ? 18 : 32;
    for (let k = 0; k < total; k++) {
      const b = document.createElement('b'); b.textContent = k % 3 ? '❄' : '•';
      const s = 8 + Math.random() * 10;
      b.style.cssText = `left:${Math.random() * 100}%;font-size:${s}px;opacity:${0.55 + Math.random() * 0.4};--dx:${(Math.random() * 60 - 30).toFixed(0)}px;animation:cae ${(9 + Math.random() * 9).toFixed(1)}s linear ${(-Math.random() * 18).toFixed(1)}s infinite`;
      n.appendChild(b);
    }
    document.body.appendChild(n);
  }

  if (nivel < 2) return;
  const GORRO = '<svg class="gorro" viewBox="0 0 100 18" preserveAspectRatio="none" aria-hidden="true"><path fill="#fff" d="M0 0H100V7C97 7 96.5 12 93.5 12S90 8 87 8 84 14 80.5 14 77 8 73 8 70 11 66.5 11 63 7 59 7 56 13 52 13 48.5 7 45 7 42 10 38.5 10 35 6 31 6 28 15 24 15 20.5 8 17 8 14 11 10.5 11 7 7 4 7 2 9 0 9Z"/></svg>';
  const MONO = '<svg class="mono" viewBox="0 0 40 40" aria-hidden="true"><path fill="#B3343A" d="M20 18c-6-9-16-10-16-3s9 7 16 3Zm0 0c6-9 16-10 16-3s-9 7-16 3Z"/><path fill="#8F2630" d="M18 18l-6 17 5-3 2 5 2-17Zm4 0l6 17-5-3-2 5-2-17Z"/><circle cx="20" cy="18" r="3.6" fill="#C9A227"/></svg>';
  function adornar() {
    document.querySelectorAll('.card .ph').forEach((ph, k) => {
      if (ph.querySelector('.gorro')) return;
      ph.insertAdjacentHTML('afterbegin', GORRO + (k % 3 === 0 ? MONO : ''));
    });
  }
  const grid = document.getElementById('grid') || document.querySelector('.grid');
  if (grid) new MutationObserver(adornar).observe(grid, { childList: true });
  adornar();

  if (nivel < 3) return;
  const slides = document.getElementById('slides');
  if (slides && !slides.querySelector('.xmas')) {
    const s = document.createElement('div'); s.className = 'slide xmas'; s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'diapositiva');
    s.innerHTML = '<div class="in"><span class="hoja" aria-hidden="true">🎄</span><h2>Regalos que enamoran</h2><p>Encuentra el detalle perfecto para esta Navidad. ¡Pídelo por WhatsApp!</p><a class="cta" href="#productos">Ver regalos</a></div>';
    slides.appendChild(s);
    if (typeof window.luvanaHeroRefrescar === 'function') window.luvanaHeroRefrescar();
  }
})();
