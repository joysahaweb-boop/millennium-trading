import React from "react";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-20 py-5 text-center text-slate-500 text-sm">
      <div className="max-w-6xl mx-auto px-4">
        <p>
          &copy; {new Date().getFullYear()} Millennium Trading Blog. All rights
          reserved.
        </p>
        <p className="mt-2 text-[12px] text-slate-400">
          Clean, high-contrast, distraction-free reading experience.
        </p>
      </div>
    </footer>
  );
}
