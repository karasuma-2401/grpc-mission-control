import type { ReactNode } from "react";

import { panelClass } from "./styles";

type PanelProps = {
  children: ReactNode;
  className?: string;
};

export default function Panel({ children, className = "" }: PanelProps) {
  return <section className={`${panelClass} ${className}`}>{children}</section>;
}
