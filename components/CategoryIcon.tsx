import { Store, Shirt, UtensilsCrossed, Wrench, ShoppingCart, Truck, type LucideIcon } from "lucide-react";
const ICONS: Record<string, LucideIcon> = { retail: Store, garment: Shirt, food: UtensilsCrossed, service: Wrench, ecommerce: ShoppingCart, wholesale: Truck };
export default function CategoryIcon({ id, className = "h-5 w-5" }: { id: string; className?: string }) {
  const Icon = ICONS[id] ?? Store;
  return <Icon className={className} strokeWidth={1.6} />;
}
