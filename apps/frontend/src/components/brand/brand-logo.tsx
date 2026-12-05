import { cn } from '@/lib/utils';

/** Queen bee mark shared by the full logo and the square icon. */
export const QueenBee = () => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4">
    <path d="M66 46 C64 28 76 14 90 14 C98 14 98 26 90 34 C84 42 74 46 66 46 Z" fill="#F5C518" stroke="none"/>
    <path d="M60 54 C52 28 70 5 91 6 C106 7 107 25 97 39 C90 48 78 53 66 55" stroke="#FFFFFF"/>
    <path d="M86 52 C96 47 107 54 102 65 C95 71 85 63 86 52 Z" stroke="#FFFFFF"/>
    <path d="M60 75 C70 74 82 82 88 92 C80 97 67 92 59 82 Z" fill="#F5C518" stroke="none"/>
    <path d="M52 66 C60 61 78 70 88 84 C96 96 96 107 90 109 C74 104 54 88 52 66 Z" stroke="#FFFFFF"/>
    <path d="M90 109 C95 119 108 123 115 115 C119 108 114 100 107 103" stroke="#FFFFFF"/>
    <path d="M34 54 C32 46 42 44 44 52 C46 44 57 46 53 57 C50 64 45 68 42 71 C38 67 34 62 34 54 Z" stroke="#FFFFFF"/>
    <path d="M27 41 L29 29 L35 36 L39 27 L43 36 L49 30 L48 43 Z" fill="#F5C518" stroke="#F5C518" strokeWidth="1.2"/>
  </g>
);

/** Full "De la Fleur Au Miel" logo (transparent, made for dark backgrounds). */
export const BrandLogo = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 760 330"
    role="img"
    aria-label="De la Fleur Au Miel"
    className={cn('h-auto', className)}
  >
    <text
      x="30"
      y="130"
      fill="#D6E563"
      fontSize="104"
      fontStyle="italic"
      fontWeight="600"
      style={{
        fontFamily:
          "'Cormorant Garamond','Playfair Display',Georgia,serif",
      }}
    >
      De la Fleur
    </text>
    <text
      x="200"
      y="270"
      fill="#FFFFFF"
      fontSize="132"
      style={{
        fontFamily: "'Great Vibes','Alex Brush','Segoe Script',cursive",
      }}
    >
      Au Miel
    </text>
    <g transform="translate(540 4) scale(1.8)">
      <QueenBee />
    </g>
  </svg>
);

/** Black header block showing the logo; used in the sidebar and header. */
export const BrandBanner = ({ className }: { className?: string }) => (
  <div
    className={cn(
      'flex items-center justify-center bg-[#0B0B0B] px-3 py-2',
      className,
    )}
  >
    <BrandLogo className="h-12 w-auto" />
  </div>
);
