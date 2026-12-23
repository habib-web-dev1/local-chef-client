import { Link } from "react-router";
import { FaCartPlus, FaShoppingCart } from "react-icons/fa";
import useCart from "../../Hooks/useCart";

export function CartLink() {
  const { items } = useCart(true);
  const count = items.reduce((sum, i) => sum + i.quantity, 0);
  return <Link to="/cart" aria-label={"Shopping cart, " + count + " portions"}
    className="relative grid size-11 shrink-0 place-items-center rounded-full bg-orange-50 text-orange-800 hover:bg-orange-100 dark:bg-gray-800 dark:text-orange-300">
    <FaShoppingCart aria-hidden />
    {count > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-orange-700 px-1.5 text-xs font-bold leading-5 text-white">{count > 99 ? "99+" : count}</span>}
  </Link>;
}

export function AddToCart({ meal }) {
  const { items, setQuantity, syncing, failed } = useCart();
  const item = items.find(i => i.mealId === meal._id);
  const style = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-orange-300 px-3 py-2 text-sm font-bold text-orange-800 hover:bg-orange-100 dark:text-orange-300 dark:hover:bg-gray-700";
  if (failed) return <Link className={style} to="/cart">Check cart</Link>;
  if (item || items.length >= 20) return <Link className={style} to="/cart">
    <FaShoppingCart aria-hidden /> {item ? "In cart (" + item.quantity + ")" : "Cart full"}
  </Link>;
  return <button type="button" disabled={syncing} className={style+" disabled:opacity-50"} onClick={() => setQuantity(meal._id, 1)}>
    <FaCartPlus aria-hidden /> Add to cart
  </button>;
}
