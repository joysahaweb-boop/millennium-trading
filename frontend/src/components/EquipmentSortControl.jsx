"use client";

import { ChevronDown } from "lucide-react";

export default function EquipmentSortControl({ value, onChange, dark = true }) {
  return (
    <label className={`flex w-full flex-col gap-2 text-sm font-semibold ${dark ? "text-white/75" : "text-slate-700"} sm:w-auto sm:min-w-[220px]`}>
      <span>Sort by</span>
      <span className="relative block">
        <select
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-label="Sort equipments"
          className={`w-full appearance-none rounded-lg border px-4 py-3 pr-11 outline-none ${dark ? "border-white/20 bg-[#171717] text-white focus:border-[#ffb716]" : "border-slate-300 bg-white text-slate-900 focus:border-slate-700"}`}
        >
          <option value="date-desc">Date: Newest first</option>
          <option value="date-asc">Date: Oldest first</option>
          <option value="title-asc">Title: A to Z</option>
          <option value="title-desc">Title: Z to A</option>
          <option value="categories-asc">Categories: A to Z</option>
          <option value="categories-desc">Categories: Z to A</option>
        </select>
        <ChevronDown aria-hidden="true" className={`pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 ${dark ? "text-white/75" : "text-slate-500"}`} />
      </span>
    </label>
  );
}