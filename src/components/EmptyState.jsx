import React from 'react';
import { PackageOpen } from 'lucide-react';

export default function EmptyState({ icon: Icon = PackageOpen, title, subtitle, actionLabel, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6">
      <div className="w-16 h-16 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-black" />
      </div>
      <h2 className="text-lg font-extrabold text-zinc-950">{title}</h2>
      {subtitle && <p className="text-sm text-zinc-500 mt-1.5 max-w-xs">{subtitle}</p>}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 bg-black text-white text-sm font-bold px-5 py-2.5 rounded-xl hover:bg-zinc-800 transition"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
