import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { OFFER_BANNERS } from '../data/catalog';

export default function OffersCarousel() {
  const [idx, setIdx] = useState(0);
  const banner = OFFER_BANNERS[idx];
  const isDark = banner.theme === 'dark';

  return (
    <div className="px-4 mt-3">
      <Link
        to={`/category/${banner.categoryId}`}
        className={`block rounded-2xl p-4 border-2 transition ${
          isDark
            ? 'bg-black border-black text-white'
            : 'bg-white border-black text-black'
        }`}
      >
        <span
          className={`inline-block text-[10px] font-extrabold tracking-wider px-2 py-0.5 rounded-md mb-2 ${
            isDark ? 'bg-zinc-800 text-white' : 'bg-zinc-100 text-black'
          }`}
        >
          {banner.badge}
        </span>
        <h2 className="text-lg font-extrabold leading-tight">{banner.title}</h2>
        <p className={`text-xs mt-1 mb-3 ${isDark ? 'text-zinc-300' : 'text-zinc-600'}`}>
          {banner.subtitle}
        </p>
        <span
          className={`inline-block text-xs font-extrabold px-3 py-1.5 rounded-lg ${
            isDark ? 'bg-white text-black' : 'bg-black text-white'
          }`}
        >
          {banner.cta} →
        </span>
      </Link>

      <div className="flex items-center justify-center gap-1.5 mt-2.5">
        {OFFER_BANNERS.map((b, i) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setIdx(i)}
            aria-label={`Offer ${i + 1}`}
            className={`h-1.5 rounded-full transition-all ${
              i === idx ? 'w-5 bg-black' : 'w-1.5 bg-zinc-300'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
