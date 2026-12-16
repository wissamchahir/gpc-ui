import { Select, type SelectOption } from "../select/select.tsx";

export type Reference = SelectOption<string>;

type ReferenceFieldProperties = {
  value: string | null;
  options: readonly Reference[];
  placeholder: string;
  onChange: (value: string | null) => void;
};

export function ReferenceField({
  value,
  options,
  placeholder,
  onChange,
}: ReferenceFieldProperties) {
  return <Select value={value} options={options} placeholder={placeholder} onChange={onChange} />;
}
