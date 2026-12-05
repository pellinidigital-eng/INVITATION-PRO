/** Original relief inspired by embossed stationery and wheat gathered around light. */
export default function CommunionEmblem({ className }: { className:string }) {
  return (
    <svg className={className} data-communion-emblem="" aria-hidden="true" focusable="false" width="300" height="168" viewBox="0 0 300 168" fill="none">
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path opacity=".36" d="M92 106C92 65 116 38 150 38S208 65 208 106M101 106c0-35 20-60 49-60s49 25 49 60"/>
        <circle cx="150" cy="80" r="20" strokeWidth="1.25" />
        <path opacity=".54" d="M150 55v-4m0 54v4m-25-29h-4m54 0h4m-47-18-3-3m39 39 3 3m-39-3-3 3m39-39 3-3"/>
        <path strokeWidth="1.4" d="M150 69v22m-8-15h16"/>
        {[false,true].map(mirror => (
          <g key={String(mirror)} transform={mirror ? "translate(300 0) scale(-1 1)" : undefined}>
            <path strokeWidth="1.32" d="M141 145C112 130 88 110 72 76c-8-15-13-30-14-43"/>
            <g fill="currentColor" fillOpacity=".29" strokeWidth=".82">
              <path d="M58 34c-6-4-10-12-9-22 8 6 11 13 9 22Z"/>
              <path d="M63 53c-10-2-17-10-20-20 11 4 17 10 20 20Zm0 0c-1-11 3-20 11-27 1 11-3 20-11 27Z"/>
              <path d="M70 72c-12-1-20-8-25-18 12 3 19 9 25 18Zm0 0c0-12 5-20 13-27 1 11-4 20-13 27Z"/>
              <path d="M80 91c-12 0-22-5-29-15 13 1 22 6 29 15Zm0 0c-1-12 3-20 10-28 3 12-1 22-10 28Z"/>
              <path d="M93 109c-14 3-23 0-32-8 13-3 23 0 32 8Zm0 0c-4-12-2-22 4-31 6 12 3 22-4 31Z"/>
              <path d="M110 125c-14 5-25 3-36-5 15-4 26-2 36 5Zm0 0c-5-11-4-22 1-32 6 11 6 22-1 32Z"/>
            </g>
          </g>
        ))}
        <path opacity=".68" d="M126 152c8-1 18-3 24-7 6 4 16 6 24 7m-28 0 4 4 4-4M84 135l-17 1m166 0-17-1"/>
        <circle opacity=".8" cx="39" cy="87" r="1.4" fill="currentColor"/><circle opacity=".8" cx="261" cy="87" r="1.4" fill="currentColor"/>
        <circle opacity=".6" cx="105" cy="34" r="1.1" fill="currentColor"/><circle opacity=".6" cx="195" cy="34" r="1.1" fill="currentColor"/>
      </g>
    </svg>
  );
}
