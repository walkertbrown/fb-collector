import Link from "next/link";

import { BOARD_FILTERS } from "@/lib/board/constants";
import type { PostType } from "@/types/database";

interface BoardFiltersProps {
  activeType?: PostType;
}

export function BoardFilters({ activeType }: BoardFiltersProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {BOARD_FILTERS.map((filter) => {
        const isActive =
          filter.value === "all" ? !activeType : activeType === filter.value;
        const href =
          filter.value === "all" ? "/board" : `/board?type=${filter.value}`;

        return (
          <Link
            key={filter.value}
            href={href}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
              isActive
                ? "bg-stone-900 text-white"
                : "border border-stone-300 bg-white text-stone-700 hover:border-stone-400 hover:text-stone-900"
            }`}
          >
            {filter.label}
          </Link>
        );
      })}
    </div>
  );
}
