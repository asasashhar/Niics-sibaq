import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';

const ALL = '__all';

export function FilterSelect({ value, placeholder, options, onChange }: { value?: string; placeholder: string; options: { value: string; label: string }[]; onChange: (v: string | undefined) => void }) {
  return (
    <Select value={value ?? ALL} onValueChange={v => onChange(v === ALL ? undefined : v)}>
      <SelectTrigger className="w-full min-w-[150px] sm:w-auto rounded-xl bg-card"><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>{placeholder}</SelectItem>
        {options.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
