import {
  Cpu,
  Droplets,
  Hammer,
  Layers,
  Paintbrush,
  Refrigerator,
  Sun,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';

export function CategoryIcon({
  icon,
  className = 'h-5 w-5',
}: {
  icon: string | null | undefined;
  className?: string;
}) {
  switch (icon) {
    case 'zap':
      return <Zap className={className} aria-hidden="true" />;
    case 'droplets':
      return <Droplets className={className} aria-hidden="true" />;
    case 'wind':
      return <Wind className={className} aria-hidden="true" />;
    case 'refrigerator':
      return <Refrigerator className={className} aria-hidden="true" />;
    case 'sun':
      return <Sun className={className} aria-hidden="true" />;
    case 'hammer':
      return <Hammer className={className} aria-hidden="true" />;
    case 'paintbrush':
      return <Paintbrush className={className} aria-hidden="true" />;
    case 'layers':
      return <Layers className={className} aria-hidden="true" />;
    case 'cpu':
      return <Cpu className={className} aria-hidden="true" />;
    default:
      return <Wrench className={className} aria-hidden="true" />;
  }
}
