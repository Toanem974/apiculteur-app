import { cn } from '@/lib/utils';

/** Queen bee mark shared by the full logo and the square icon. */
export const QueenBee = () => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <defs>
      <clipPath id="brand-body-clip">
        <ellipse cx="60" cy="74" rx="17" ry="30" transform="rotate(-18 60 74)" />
      </clipPath>
    </defs>
    <path
      d="M42 50 C24 30 28 6 46 6 C58 6 62 22 58 36 C56 44 50 50 42 50 Z"
      stroke="#FFFFFF"
      strokeWidth="2.4"
    />
    <path
      d="M60 44 C64 26 84 20 92 28 C98 36 88 50 76 54 C70 56 64 54 60 44 Z"
      stroke="#F5C518"
      strokeWidth="2.4"
    />
    <path d="M46 14 C40 24 44 36 50 42" stroke="#FFFFFF" strokeWidth="1.6" />
    <g clipPath="url(#brand-body-clip)">
      <g transform="rotate(-18 60 74)">
        <rect x="35" y="60" width="50" height="9" fill="#F5C518" stroke="none" />
        <rect x="35" y="77" width="50" height="9" fill="#F5C518" stroke="none" />
        <rect x="35" y="94" width="50" height="9" fill="#F5C518" stroke="none" />
      </g>
    </g>
    <ellipse
      cx="60"
      cy="74"
      rx="17"
      ry="30"
      transform="rotate(-18 60 74)"
      stroke="#FFFFFF"
      strokeWidth="2.4"
    />
    <circle cx="46" cy="52" r="9" stroke="#FFFFFF" strokeWidth="2.4" />
    <path
      d="M33 44 L35 34 L40 40 L44 31 L48 40 L52 34 L52 44 Z"
      fill="#F5C518"
      stroke="#F5C518"
      strokeWidth="1.2"
    />
    <path
      d="M64 102 C70 112 84 118 98 108 C106 102 108 92 104 84"
      stroke="#FFFFFF"
      strokeWidth="2.4"
    />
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
    <g transform="translate(555 10) scale(1.6)">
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
