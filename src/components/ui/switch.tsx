import * as SwitchPrimitives from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

export function Switch({
  className,
  checked,
  onCheckedChange,
  ...props
}: React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>) {
  return (
    <SwitchPrimitives.Root
      checked={checked}
      onCheckedChange={onCheckedChange}
      className={cn(
        'peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-zinc-700/80 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-zinc-200 data-[state=unchecked]:bg-zinc-800',
        className
      )}
      {...props}
    >
      <SwitchPrimitives.Thumb
        className={cn(
          'pointer-events-none block h-4 w-4 rounded-full bg-zinc-950 shadow-sm ring-0 transition-transform data-[state=checked]:translate-x-4 data-[state=checked]:bg-zinc-950 data-[state=unchecked]:translate-x-0 data-[state=unchecked]:bg-zinc-400'
        )}
      />
    </SwitchPrimitives.Root>
  );
}
