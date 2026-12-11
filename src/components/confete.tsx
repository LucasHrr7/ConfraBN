/** Confete do resultado: dois canhões nos cantos de baixo e um estouro no número. */
import * as React from 'react';

import { semMovimento } from '@/lib/movimento';

/** Sem o branco do texto, que passa por cima dele. */
const CORES = ['--palco-destaque', '--brand-mark', '--confete-ouro'];
const POR_ONDA = 60;
/** Quando cada onda sai, em segundos. */
const ONDAS = [0, 0.35, 0.8];
const DURACAO = 6;

interface Papel {
  nasce: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  lado: number;
  gira: number;
  vira: number;
  cor: string;
}

const entre = (a: number, b: number) => a + Math.random() * (b - a);

export function Confete() {
  const tela = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = tela.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || semMovimento()) return;

    const escala = Math.min(window.devicePixelRatio, 2);
    let w = 0;
    let h = 0;
    // De novo a cada mudança: girar o celular esticaria os papéis.
    const medir = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * escala;
      canvas.height = h * escala;
      ctx.scale(escala, escala);
    };
    medir();
    window.addEventListener('resize', medir);

    const estilo = getComputedStyle(document.documentElement);
    const cores = CORES.map((c) => estilo.getPropertyValue(c).trim());
    // A força cresce com a tela, para o papel chegar ao alto em qualquer uma.
    const g = h * 0.75;

    const papeis: Papel[] = ONDAS.flatMap((nasce, onda) =>
      Array.from({ length: POR_ONDA }, (_, i) => {
        const doNumero = onda === 0;
        const daEsquerda = i % 2 === 0;
        const angulo = entre(0, Math.PI * 2);
        const impulso = entre(0.1, 0.75) * h;
        const largura = Math.min(w, 1100);
        return {
          nasce,
          x: doNumero ? w / 2 : daEsquerda ? 0 : w,
          y: doNumero ? h * 0.38 : h,
          vx: doNumero ? Math.cos(angulo) * impulso * 0.8 : (daEsquerda ? 1 : -1) * entre(0.05, 0.75) * largura,
          vy: doNumero ? Math.sin(angulo) * impulso - h * 0.25 : -entre(0.75, 1.35) * h,
          lado: entre(5, 10),
          gira: entre(-7, 7),
          vira: entre(5, 13),
          cor: cores[Math.floor(Math.random() * cores.length)],
        };
      })
    );

    const inicio = performance.now();
    let antes = inicio;
    let quadro = requestAnimationFrame(function cair(agora) {
      const s = (agora - inicio) / 1000;
      const dt = Math.min(Math.max(agora - antes, 0) / 1000, 0.05);
      antes = agora;
      ctx.clearRect(0, 0, w, h);
      for (const p of papeis) {
        const idade = s - p.nasce;
        if (idade < 0) continue;
        p.vy += g * dt;
        // O ar segura: papel cai flutuando, não despenca.
        p.vx *= 1 - 1.1 * dt;
        if (p.vy > h * 0.22) p.vy = h * 0.22;
        p.x += (p.vx + Math.sin(idade * 3 + p.vira) * 22) * dt;
        p.y += p.vy * dt;
        if (p.y > h + 20) continue;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(idade * p.gira);
        ctx.scale(1, Math.cos(idade * p.vira));
        ctx.globalAlpha = Math.min(Math.max(DURACAO - s, 0), 1);
        ctx.fillStyle = p.cor;
        ctx.fillRect(-p.lado / 2, -p.lado * 0.8, p.lado, p.lado * 1.6);
        ctx.restore();
      }
      if (s < DURACAO) quadro = requestAnimationFrame(cair);
      else ctx.clearRect(0, 0, w, h);
    });
    return () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener('resize', medir);
    };
  }, []);

  // Acima do verde e atrás do texto: a festa não atrapalha a leitura.
  return <canvas ref={tela} aria-hidden className="pointer-events-none fixed inset-0 -z-10 size-full" />;
}
