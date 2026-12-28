"use client";

import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface BreadcrumbItem {
  label: string;
  href: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export const Breadcrumb: React.FC<BreadcrumbProps> = ({ items }) => {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Breadcrumb"
      className="mb-6 sm:mb-8"
    >
      <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[10px] font-black uppercase tracking-[0.12em] sm:gap-x-2 sm:tracking-[0.2em] text-gray-400" role="breadcrumbs">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          const isActive = pathname === item.href;
          const isMiddle = i > 0 && !isLast;
          return (
            <li key={item.href} className={cn("flex items-center gap-1.5 sm:gap-2", isMiddle && "hidden sm:flex")}>
              {i > 0 && <ChevronRight size={13} className="shrink-0 text-gray-300" aria-hidden="true" />}
              {isLast || isActive ? (
                <span className="text-primary font-black leading-snug" aria-current="page">
                  {item.label}
                </span>
              ) : (
                <Link
                  to={item.href}
                  className="text-gray-600 hover:text-accent transition-colors"
                >
                  {item.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
