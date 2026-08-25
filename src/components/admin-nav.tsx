"use client";

import { usePathname } from "next/navigation";
import { IconForm, IconGear, IconHouse, IconPeople } from "@/components/icons";
import { adminNavActive } from "@/components/ui";

export function AdminNav({
  seasonQuery,
  labels,
  variant = "top",
}: {
  seasonQuery: string;
  labels: { home: string; registration: string; placement: string; settings: string };
  variant?: "top" | "side";
}) {
  const pathname = usePathname();
  const items = [
    { href: `/admin${seasonQuery}`, item: "home" as const, label: labels.home, icon: IconHouse },
    { href: `/admin/registration${seasonQuery}`, item: "registration" as const, label: labels.registration, icon: IconForm },
    { href: `/admin/placement${seasonQuery}`, item: "placement" as const, label: labels.placement, icon: IconPeople },
    { href: `/admin/settings${seasonQuery}`, item: "settings" as const, label: labels.settings, icon: IconGear },
  ];
  if (variant === "top") {
    return (
      <nav className="-mx-1 flex gap-1 overflow-x-auto text-sm">
        {items.map((link) => {
          const on = adminNavActive(pathname, link.item);
          return (
            <a
              className={`whitespace-nowrap rounded-full px-3 py-1.5 ${
                on ? "bg-ink text-cream" : "text-ink/65 hover:bg-white"
              }`}
              href={link.href}
              key={link.item}
            >
              {link.label}
            </a>
          );
        })}
      </nav>
    );
  }
  return (
    <nav className="flex flex-col gap-1 p-3 text-sm">
      {items.map((link) => {
        const on = adminNavActive(pathname, link.item);
        const Icon = link.icon;
        return (
          <a
            className={`flex items-center gap-2 rounded-xl px-3 py-2 ${
              on ? "bg-terracotta text-white" : "text-ink/80 hover:bg-white/60"
            }`}
            href={link.href}
            key={link.item}
          >
            <Icon className="h-4 w-4" />
            {link.label}
          </a>
        );
      })}
    </nav>
  );
}
