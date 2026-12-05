import { useId } from "react";

/** Original engraving, inlined so guests never depend on an additional protected asset request. */
export default function BaptismWaterEmblem({ className }: { className: string }) {
  const instance = useId();
  const gold = `baptism-gold-${instance}`;
  const water = `baptism-water-${instance}`;
  return (
    <svg className={className} data-baptism-emblem="" aria-hidden="true" focusable="false" width="360" height="230" viewBox="0 0 360 230" fill="none">
    <defs><linearGradient id={gold} x1="140" y1="25" x2="221" y2="176" gradientUnits="userSpaceOnUse"><stop stopColor="#846939"/><stop offset=".53" stopColor="#c5a468"/><stop offset="1" stopColor="#8f703f"/></linearGradient><linearGradient id={water} x1="170" y1="72" x2="195" y2="149" gradientUnits="userSpaceOnUse"><stop stopColor="#f8eed3"/><stop offset="1" stopColor="#abc6c0"/></linearGradient></defs>
    <g stroke={`url(#${gold})`} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M75 186c25-26 56-40 105-40s80 14 105 40M100 202c20-17 45-25 80-25s60 8 80 25M137 212c13-6 28-9 43-9s30 3 43 9"/><path d="M132 123V94a48 48 0 0 1 96 0v29M119 126V94a61 61 0 0 1 122 0v32" opacity=".8"/><path d="M180 64c-4 18-21 34-21 50a21 21 0 0 0 42 0c0-16-17-32-21-50Z" fill={`url(#${water})`}/><path d="M170 112c-1 7 3 12 9 13M180 13v13m-7-6h14m-83 43v11m-5-6h10m147 3v11m-5-6h10"/><path d="M67 149c-9-13-6-29 7-43 7 17 6 30-7 43Zm226 0c9-13 6-29-7-43-7 17-6 30 7 43Z"/><circle cx="87" cy="147" r="2"/><circle cx="273" cy="147" r="2"/><circle cx="136" cy="42" r="2"/><circle cx="224" cy="42" r="2"/></g>
    </svg>
  );
}
