'use client';

import { useEffect } from 'react';

/**
 * Анимации лендинга на GSAP.
 *  1. Вход героя: один раз при загрузке.
 *  2. «Дыхание» дуг: три цикла и покой.
 *  3. «Путь» в секции «Подход»: линия прорисовывается со скроллом.
 * При prefers-reduced-motion скрипт ничего не делает: страница уже в финальном состоянии.
 */
export function SiteMotion() {
  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      root.classList.remove('js-motion');
      return;
    }
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    const safety = window.setTimeout(() => root.classList.remove('js-motion'), 5000);

    (async () => {
      try {
        const [{ gsap }, { ScrollTrigger }, { SplitText }] = await Promise.all([
          import('gsap'),
          import('gsap/ScrollTrigger'),
          import('gsap/SplitText'),
        ]);
        await document.fonts.ready;
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger, SplitText);

        const ctx = gsap.context(() => {
          const hero = document.querySelector<HTMLElement>('[data-hero]');
          if (hero) {
            const title = hero.querySelector<HTMLElement>('[data-hero-title]');
            const items = hero.querySelectorAll('[data-hero-item]');
            const form = hero.querySelector('[data-hero-form]');
            const rings = hero.querySelectorAll<SVGPathElement>('.arcs__ring');
            const arcs = hero.querySelector('.arcs');

            const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
            if (title) {
              gsap.set(title, { visibility: 'visible' });
              const split = SplitText.create(title, {
                type: 'lines',
                mask: 'lines',
                linesClass: 'split-line',
              });
              tl.from(split.lines, { yPercent: 105, duration: 0.9, stagger: 0.1 }, 0.1);
            }
            gsap.set(items, { visibility: 'visible' });
            tl.from(
              items,
              { y: 18, autoAlpha: 0, duration: 0.7, stagger: 0.08, clearProps: 'transform' },
              0.35,
            );
            if (form) {
              gsap.set(form, { visibility: 'visible' });
              tl.from(form, { y: 28, autoAlpha: 0, duration: 0.9, clearProps: 'transform' }, 0.4);
            }
            if (rings.length) {
              gsap.set(rings, { strokeDasharray: 1, strokeDashoffset: 1 });
              tl.to(rings, { strokeDashoffset: 0, duration: 1.6, stagger: 0.12, ease: 'power2.inOut' }, 0.2);
              if (arcs) {
                // Три медленных вдоха (около 12 с), затем покой.
                tl.fromTo(
                  arcs,
                  { scale: 1 },
                  {
                    scale: 1.04,
                    duration: 2,
                    yoyo: true,
                    repeat: 5,
                    ease: 'sine.inOut',
                    transformOrigin: '50% 100%',
                  },
                  2,
                );
              }
            }
          }

          const scene = document.querySelector<HTMLElement>('[data-path-scene]');
          if (scene) {
            const fill = scene.querySelector<HTMLElement>('[data-path-fill]');
            const steps = Array.from(scene.querySelectorAll<HTMLElement>('[data-step]'));
            const mm = gsap.matchMedia();
            mm.add('(min-width: 900px)', () => {
              if (!fill) return;
              gsap.set(fill, { scaleX: 0, scaleY: 1 });
              runScene(fill, steps, 'scaleX');
            });
            mm.add('(max-width: 899px)', () => {
              if (!fill) return;
              gsap.set(fill, { scaleY: 0, scaleX: 1 });
              runScene(fill, steps, 'scaleY');
            });

            function runScene(el: HTMLElement, items: HTMLElement[], axis: 'scaleX' | 'scaleY') {
              steps.forEach((s) => s.classList.remove('is-active'));
              items[0]?.classList.add('is-active');
              gsap.to(el, {
                [axis]: 1,
                ease: 'none',
                scrollTrigger: {
                  trigger: scene!.querySelector('.steps'),
                  start: 'top 75%',
                  end: 'bottom 55%',
                  scrub: 0.6,
                  onUpdate: (self) => {
                    items.forEach((s, i) =>
                      s.classList.toggle('is-active', self.progress >= i / items.length - 0.001),
                    );
                  },
                },
              });
            }
          }
        });

        cleanup = () => ctx.revert();
        window.clearTimeout(safety);
      } catch (e) {
        console.error('Анимации отключены:', e);
        root.classList.remove('js-motion');
      }
    })();

    return () => {
      cancelled = true;
      window.clearTimeout(safety);
      cleanup?.();
    };
  }, []);

  return null;
}
