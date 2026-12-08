import { cn } from '@/lib/utils';

/** Full official "De la Fleur Au Miel" logo (transparent PNG, made for dark backgrounds). */
export const BrandLogo = ({ className }: { className?: string }) => (
  <img
    src="/logo-de-la-fleur-au-miel.png"
    alt="De la Fleur Au Miel"
    draggable={false}
    className={cn('h-auto object-contain select-none', className)}
  />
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
