import Link from "next/link";
export default function CoffeeLayout({ children }) { return <div className="coffee-site"><div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-2"><Link href="/coffee-mug" className="font-semibold text-eucalyptus">Coffee Mug</Link><Link href="/outdoor-drinkware">Outdoor Drinkware</Link></div>{children}</div>; }
