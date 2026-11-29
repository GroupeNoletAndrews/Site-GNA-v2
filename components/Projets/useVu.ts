import { RefObject, useEffect, useRef, useState } from 'react';

/**
 * useVu — vrai à partir du moment où l'élément entre dans l'écran, et pour
 * toujours ensuite. C'est le déclencheur que `ContactPage` écrit pour sa pile,
 * mis en commun.
 *
 * `marge` est la `rootMargin` de l'observateur : par défaut l'élément doit
 * monter de 12 % au-dessus du bas de l'écran, pour que la révélation se voie
 * au lieu de se jouer au ras du bord.
 *
 * `racine` : le conteneur qui défile, quand ce n'est pas la page — la notice
 * d'un projet défile dans sa propre boîte, et c'est là-dedans que son montage
 * doit entrer pour s'assembler.
 *
 * ⚠️ Repli inconditionnel : sans IntersectionObserver, tout ce qui attend ce
 * drapeau resterait masqué. On le lève donc d'office.
 */
export default function useVu<T extends Element>(
  marge = '0px 0px -12% 0px',
  racine?: RefObject<Element | null>,
) {
  const ref = useRef<T>(null);
  const [vu, setVu] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setVu(true);
      return;
    }
    const cible = ref.current;
    if (!cible) return;
    const io = new IntersectionObserver(
      (entrees) => {
        if (!entrees.some((e) => e.isIntersecting)) return;
        setVu(true);
        io.disconnect();
      },
      { threshold: 0, rootMargin: marge, root: racine?.current ?? null },
    );
    io.observe(cible);
    return () => io.disconnect();
  }, [marge, racine]);

  return [ref, vu] as const;
}
