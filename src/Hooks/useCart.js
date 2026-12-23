import { useSyncExternalStore } from "react";
import { useQuery, useMutation, useIsMutating, useQueryClient } from "@tanstack/react-query";
import Swal from "sweetalert2";
import { api } from "./useAxiosSecure";
import useAuth from "./useAuth";

const guest = "localChef.cart.guest";
const read = key => localStorage.getItem(key) || "";
function parse(raw) {
  try {
    const value = JSON.parse(raw);
    if (Array.isArray(value.items) && value.items.length <= 20 &&
      /^[a-f0-9]{24}$/.test(value.requestId) &&
      value.items.every(i => /^[a-f0-9]{24}$/.test(i.mealId) &&
        Number.isInteger(i.quantity) && i.quantity > 0 && i.quantity <= 99)) return value;
  } catch { /* Start empty if browser data was cleared or damaged. */ }
  return { items: [] };
}
function save(key, items) {
  const requestId = crypto.randomUUID().replaceAll("-", "").slice(0, 24);
  localStorage.setItem(key, JSON.stringify({ items, requestId }));
  window.dispatchEvent(new Event("cartchange"));
}
function subscribe(fn) {
  window.addEventListener("storage", fn);
  window.addEventListener("cartchange", fn);
  return () => {
    window.removeEventListener("storage", fn);
    window.removeEventListener("cartchange", fn);
  };
}

// Import old per-user and guest carts only after the server acknowledges each batch.
// Never silently overwrite a simultaneous edit from another browser.
async function loadCart(uid, signal) {
  let { data } = await api.get("/cart", { signal });
  let overflow = false;
  for (const key of ["localChef.cart.user." + uid, guest]) {
    const raw = read(key);
    const pending = parse(raw);
    if (!pending.items.length) continue;
    const response = await api.patch("/cart", {
      requestId: data.requestId, importId: pending.requestId, items: pending.items,
    }, { signal });
    data = response.data;
    if (read(key) === raw) {
      if (data.remaining?.length) {
        overflow = true;
        localStorage.setItem("localChef.cart.user." + uid + ".overflow." + pending.requestId,
          JSON.stringify({ items:data.remaining, requestId:crypto.randomUUID().replaceAll("-","").slice(0,24) }));
      }
      localStorage.removeItem(key);
    }
  }
  return { ...data, overflow: overflow || !!overflowKey(uid) };
}

function overflowKey(uid) {
  return Object.keys(localStorage).find(key => key.startsWith("localChef.cart.user." + uid + ".overflow."));
}

export default function useCart(poll = false) {
  const { user } = useAuth();
  const uid = user?.uid;
  const cache = useQueryClient();
  const key = ["cart", uid];
  const raw = useSyncExternalStore(subscribe, () => read(guest));
  const query = useQuery({
    queryKey:key, enabled:!!uid, gcTime:0, retry:1, staleTime:5000,
    refetchInterval:poll ? 15000 : false,
    queryFn: ({signal})=>loadCart(uid,signal),
  });
  const { items, requestId, overflow } = uid ? (query.data || {items:[]}) : parse(raw);
  const writing = useIsMutating({mutationKey:key}) > 0;
  const mutation = useMutation({
    mutationKey:key,
    mutationFn: async change => {
      await cache.cancelQueries({queryKey:key});
      return (await api.patch("/cart", {requestId, ...change})).data;
    },
    onSuccess: async (data,change) => {
      if (change.importId) {
        const source = overflowKey(uid);
        if (source && parse(read(source)).requestId === change.importId) {
          if (data.remaining?.length) save(source,data.remaining);
          else localStorage.removeItem(source);
        }
      }
      await cache.cancelQueries({queryKey:key});
      cache.setQueryData(key, {...data,overflow:!!overflowKey(uid)});
    },
    onError: error => {
      cache.invalidateQueries({queryKey:key});
      Swal.fire("Check your cart",error.response?.data?.message || "Could not sync your cart. Please refresh.","warning");
    },
  });

  function setQuantity(mealId, quantity) {
    if (writing) return;
    const current = uid ? items : parse(read(guest)).items;
    const next = current.filter(item => item.mealId !== mealId);
    if (quantity && next.length >= 20) return;
    if (quantity) {
      const position = current.findIndex(item => item.mealId === mealId);
      next.splice(position < 0 ? next.length : position,0,{mealId,quantity});
    }
    if (uid) mutation.mutate({items:next});
    else save(guest,next);
  }
  function restore() {
    const source = overflowKey(uid);
    if (!source) return;
    const pending = parse(read(source));
    mutation.mutate({items:pending.items,importId:pending.requestId});
  }
  return { items, requestId, setQuantity, overflow, restore,
    syncing: !!uid && (query.isPending || writing), failed: !!uid && query.isError,
    refresh: query.refetch };
}
