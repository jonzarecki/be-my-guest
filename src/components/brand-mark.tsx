import Image from "next/image";

export function BrandMark({
  title,
  subtitle,
  stacked = false,
  logoAlt,
}: {
  title: string;
  subtitle: string;
  stacked?: boolean;
  logoAlt: string;
}) {
  return (
    <div className={stacked ? "flex flex-col items-center text-center" : "flex items-center gap-2"}>
      <Image
        alt={logoAlt}
        className={`${stacked ? "h-14 w-14" : "h-10 w-10"} rounded-full bg-white object-cover ring-2 ring-white`}
        height={80}
        src="/brand/bmg-logo-mark.png"
        width={80}
      />
      <div>
        <p className="font-display text-base leading-tight text-white">{title}</p>
        <p className="text-[10px] text-white/75">{subtitle}</p>
      </div>
    </div>
  );
}

export function BrandMarkInk({ title, subtitle, logoAlt }: { title: string; subtitle: string; logoAlt: string }) {
  return (
    <div className="flex flex-col items-center text-center">
      <Image
        alt={logoAlt}
        className="h-16 w-16 rounded-full object-cover shadow-sm"
        height={128}
        src="/brand/bmg-logo-mark.png"
        width={128}
      />
      <p className="mt-2 font-display text-sm leading-tight text-terracotta">{title}</p>
      <p className="text-[11px] text-ink/45">{subtitle}</p>
    </div>
  );
}
