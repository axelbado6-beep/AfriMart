import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight, ArrowRight, Pause, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { catalogHref } from "@/lib/catalog-categories";
import saveurs from "@/assets/abidjan-saveurs.jpg";
import marche from "@/assets/marche-frais.jpg";
import mode from "@/assets/mode-abidjan.jpg";

const slides = [
  { title: "Restaurants & saveurs", subtitle: "Attiéké, alloco, poulet braisé. Vos envies ont une adresse.", cta: "Voir les restaurants", link: catalogHref("Alimentation", "Restaurants"), image: saveurs, alt: "Poulet braisé, attiéké et alloco accompagnés de salade fraîche", label: "À savourer" },
  { title: "Le marché frais", subtitle: "Les couleurs du marché, les plaisirs du quotidien.", cta: "Faire mon marché", link: catalogHref("Alimentation", "Marché"), image: marche, alt: "Panier de mangues, avocats, ananas et légumes frais", label: "À découvrir" },
  { title: "Mode & créateurs", subtitle: "Des pièces qui ont du caractère. Un style qui vous ressemble.", cta: "Découvrir la mode", link: catalogHref("Mode"), image: mode, alt: "Création contemporaine portée dans une boutique d’Abidjan", label: "À porter" },
];

export function HeroCarousel() {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const onSelect = useCallback(() => {
    if (emblaApi) setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => { emblaApi.off("select", onSelect); };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (!emblaApi || paused || interacting) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;
    const update = () => {
      if (timer) clearInterval(timer);
      if (!motion.matches) timer = setInterval(() => emblaApi.scrollNext(), 6000);
    };
    update();
    motion.addEventListener("change", update);
    return () => { if (timer) clearInterval(timer); motion.removeEventListener("change", update); };
  }, [emblaApi, paused, interacting]);

  return <section aria-label="À découvrir sur AfriMart" aria-roledescription="carrousel" className="py-4 md:py-6"
    onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)}
    onFocusCapture={() => setInteracting(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false); }}>
    <div className="container mx-auto px-4">
      <div className="relative overflow-hidden rounded-lg">
        <div className="overflow-hidden" ref={emblaRef}>
          <div className="flex touch-pan-y">
            {slides.map((slide, index) => <article key={slide.title} className="photo-slide relative flex-[0_0_100%] min-w-0 h-[350px] sm:h-80 md:h-[360px]" aria-hidden={index !== selectedIndex} aria-label={`${index + 1} sur ${slides.length}`}>
              <img src={slide.image} alt={slide.alt} fetchPriority={index === 0 ? "high" : "auto"} loading={index === 0 ? "eager" : "lazy"} className="absolute inset-0 w-full h-full object-cover object-[65%_center] sm:object-center" />
              <div className="relative z-10 h-full flex flex-col justify-end sm:justify-center items-start px-5 sm:px-9 md:px-12 pb-16 sm:pb-10 pt-6 max-w-lg">
                <span className="glass-control rounded-full px-3 py-1 text-xs mb-3">{slide.label}</span>
                {index === 0 ? <h1 className="text-3xl md:text-4xl font-display font-bold leading-tight">AfriMart<span className="block text-xl md:text-2xl mt-1 font-medium">{slide.title}</span></h1> : <h2 className="text-3xl md:text-4xl font-display font-bold leading-tight">{slide.title}</h2>}
                <p className="text-sm md:text-base mt-3 max-w-xs leading-relaxed">{slide.subtitle}</p>
                <Button asChild variant="glass" className="mt-5 h-11">
                  <Link to={slide.link} tabIndex={index === selectedIndex ? 0 : -1}>{slide.cta}<ArrowRight /></Link>
                </Button>
              </div>
            </article>)}
          </div>
        </div>
        <div className="absolute z-20 bottom-3 left-4 right-4 flex items-center justify-between">
          <div className="flex items-center" aria-label="Choisir une bannière">
            {slides.map((slide, index) => <Button key={slide.title} variant="glass-surface" aria-label={`Afficher ${slide.title}`} aria-pressed={index === selectedIndex} className="photo-indicator-control w-10 h-10 p-0" onClick={() => { setPaused(true); emblaApi?.scrollTo(index); }}><span className="photo-indicator" /></Button>)}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="glass" size="icon" title={paused ? "Reprendre le défilement" : "Mettre en pause"} aria-label={paused ? "Reprendre les bannières" : "Mettre les bannières en pause"} onClick={() => setPaused(value => !value)}>{paused ? <Play /> : <Pause />}</Button>
            <Button variant="glass" size="icon" className="hidden sm:inline-flex" title="Bannière précédente" aria-label="Bannière précédente" onClick={() => { setPaused(true); emblaApi?.scrollPrev(); }}><ChevronLeft /></Button>
            <Button variant="glass" size="icon" title="Bannière suivante" aria-label="Bannière suivante" onClick={() => { setPaused(true); emblaApi?.scrollNext(); }}><ChevronRight /></Button>
          </div>
        </div>
      </div>
    </div>
  </section>;
}