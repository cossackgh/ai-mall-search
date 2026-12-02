"use client";

import { useEffect, useState } from "react";
import HeroSection from "./HeroSection";

const seasonStart = Date.parse("2026-12-01T00:00:00+03:00");
const seasonEnd = Date.parse("2027-02-01T00:00:00+03:00");

export function isNewYearSeason(now: number): boolean {
  return now >= seasonStart && now < seasonEnd;
}

const gifts = [
  {
    title: "Для маленьких мечтателей",
    description: "Конструкторы, настольные игры и игрушки",
    shops: "Детский мир · Lego Store",
    className: "holiday-gift-purple",
    question: "Помоги выбрать новогодний подарок ребёнку. Какие магазины и варианты есть в ТРЦ?",
  },
  {
    title: "Для уютных вечеров",
    description: "Текстиль, декор и книги для зимних каникул",
    shops: "Zara Home · Читай-город",
    className: "holiday-gift-gold",
    question: "Ищу новогодний подарок для уютного дома: книги, текстиль или декор. Куда зайти в ТРЦ?",
  },
  {
    title: "Для самых близких",
    description: "Украшения, ароматы и приятные мелочи",
    shops: "Sunlight · Л’Этуаль",
    className: "holiday-gift-rose",
    question: "Помоги выбрать новогодний подарок близкому человеку среди украшений и парфюмерии в ТРЦ. Сначала уточни, кому подарок и какой бюджет.",
  },
];

export default function SeasonalHero() {
  // The initial render stays identical to the static page until the browser checks the date.
  const [festive, setFestive] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      const now = Date.now();
      setFestive(isNewYearSeason(now));
      const nextBoundary = now < seasonStart ? seasonStart : seasonEnd;
      if (now < nextBoundary) {
        timer = setTimeout(update, Math.min(60_000, nextBoundary - now));
      }
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <>
      <HeroSection festive={festive} />
      {festive && (
        <section id="new-year-gifts" className="holiday-gifts scroll-mt-20" aria-labelledby="holiday-gifts-title">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="holiday-gifts-heading">
              <div>
                <p className="holiday-eyebrow">Дарить — маленькое волшебство</p>
                <h2 id="holiday-gifts-title">Подарки, в которых есть тепло</h2>
              </div>
              <p>Идеи для тех, кого хочется порадовать.<br />Ассистент поможет выбрать магазин.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {gifts.map((gift) => (
                <article key={gift.title} className={`holiday-gift-card ${gift.className}`}>
                  <div className="holiday-gift-art" aria-hidden="true">
                    <div className="holiday-gift-box"><i /><b /></div>
                    <span>✦</span><span>✧</span>
                  </div>
                  <div className="holiday-gift-content">
                    <h3>{gift.title}</h3>
                    <p>{gift.description}</p>
                    <p className="holiday-gift-shops">{gift.shops}</p>
                    <button onClick={() => window.dispatchEvent(new CustomEvent("open-chat", { detail: { message: gift.question } }))}>
                      Подобрать подарок<span className="sr-only"> — {gift.title}</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
            <p className="holiday-gifts-note">Подборка идей. Наличие и стоимость уточняйте в магазинах.</p>
          </div>
        </section>
      )}
    </>
  );
}
