import { useParams } from "react-router";
import Cart from "./Cart";

export default function OrderPage() {
  const { id } = useParams();
  return <Cart key={id} directId={id} />;
}
