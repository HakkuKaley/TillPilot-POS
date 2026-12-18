import {
  SegmentedControl as BoardSegments,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import type { ReactNode } from "react";

export function SegmentedControl({
  label,
  options,
  icons,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  icons?: Record<string, ReactNode>;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <BoardSegments
      aria-label={label}
      className="max-w-full flex-wrap"
      selectedKeys={[value]}
      onSelectionChange={(keys) => {
        const selected = keys.values().next().value;
        if (typeof selected === "string") onChange(selected);
      }}
    >
      {options.map((option) => (
        <SegmentedControlItem
          id={option}
          key={option}
          aria-label={icons ? option : undefined}
          className={icons ? "[&_svg]:size-4" : undefined}
        >
          {icons?.[option] ?? option}
        </SegmentedControlItem>
      ))}
    </BoardSegments>
  );
}
