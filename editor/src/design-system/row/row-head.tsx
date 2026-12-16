import type { ReactNode } from "react";
import { Info } from "../info/info.tsx";
import "./row.css";

type RowHeadProperties = {
  label: string;
  description: string | undefined;
  children: ReactNode;
};

export function RowHead({ label, description, children }: RowHeadProperties) {
  return (
    <span className="row__head">
      {children}
      {description !== undefined && <Info label={label} description={description} />}
    </span>
  );
}
