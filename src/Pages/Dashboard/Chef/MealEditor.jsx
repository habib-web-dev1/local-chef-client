import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import axios from "axios";
import Swal from "sweetalert2";
import useAuth from "../../../Hooks/useAuth";
import useAxiosSecure from "../../../Hooks/useAxiosSecure";

const field = "mt-2 block min-h-12 w-full rounded-xl border border-gray-300 bg-white px-3 py-3 font-normal dark:border-gray-600 dark:bg-gray-900";
const group = "grid min-w-0 gap-5 rounded-3xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-800 sm:grid-cols-2 sm:p-7";
const diets = ["Vegetarian", "Vegan", "Halal", "Gluten-free", "Dairy-free", "Kosher"];
const list = value => [...new Set(value.split(",").map(item => item.trim()).filter(Boolean))];

async function upload(photo) {
  if (photo.url) return photo.url;
  const key = import.meta.env.VITE_IMAGE_HOSTING_KEY;
  if (!key) throw new Error("Photo uploads are unavailable. Please try again later.");
  const body = new FormData();
  body.append("image", photo.file);
  const { data } = await axios.post("https://api.imgbb.com/1/upload", body, {
    params: { key }, timeout: 45000,
  });
  if (!data.success || !data.data?.display_url) throw new Error("Could not upload the photo.");
  return data.data.display_url;
}

export default function MealEditor({ meal }) {
  const api = useAxiosSecure();
  const { dbUser } = useAuth();
  const navigate = useNavigate();
  const cache = useQueryClient();
  const [photos, setPhotos] = useState(() => (meal?.photos?.length ? meal.photos : [meal?.foodImage])
    .filter(Boolean).map(url => ({ url, preview: url })));
  const previews = useRef(new Set());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [price, setPrice] = useState(meal?.listPrice ?? meal?.price ?? "");
  const [discount, setDiscount] = useState(meal?.discountPercent ?? 0);
  const cents = Math.round(Math.round(Number(price) * 100) * (100 - Number(discount)) / 100);
  const categories = [...new Set(["breakfast", "lunch", "dinner", "dessert", "drinks", meal?.category].filter(Boolean))];
  const options = [...new Set([...diets, ...(meal?.dietaryPreferences ?? [])])];

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach(url => URL.revokeObjectURL(url));
  }, []);

  function addPhotos(event) {
    const files = [...event.target.files];
    event.target.value = "";
    if (photos.length + files.length > 6) return setError("Choose up to six photos in total.");
    if (files.some(file => !["image/jpeg", "image/webp", "image/png"].includes(file.type) || file.size > 5242880)) {
      return setError("Use JPEG, PNG or WebP files up to 5 MB each.");
    }
    setError("");
    setPhotos([...photos, ...files.map(file => {
      const preview = URL.createObjectURL(file);
      previews.current.add(preview);
      return { preview, file };
    })]);
  }

  function removePhoto(photo) {
    if (previews.current.delete(photo.preview)) URL.revokeObjectURL(photo.preview);
    setPhotos(photos.filter(item => item !== photo));
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    if (!photos.length) return setError("Add at least one photo.");
    if (cents < 50) return setError("The discounted price must be at least $0.50.");
    if (!form.get("foodName").trim() || !list(form.get("ingredients")).length) return setError("Enter a dish name and ingredients.");
    const stock = form.get("stock") === "" ? null : Number(form.get("stock"));
    const estimate = form.get("estimatedDeliveryTime").trim();
    const values = {
      foodName: form.get("foodName").trim(), category: form.get("category"),
      cuisine: form.get("cuisine").trim(), description: form.get("description").trim(),
      ingredients: list(form.get("ingredients")), portion: form.get("portion").trim(),
      dietaryPreferences: form.getAll("diet"), allergens: list(form.get("allergens")),
      deliveryZones: list(form.get("deliveryZones")),
      estimatedDeliveryTime: /^\d+$/.test(estimate) ? estimate + " mins" : estimate,
      listPrice: Number(price), discountPercent: Number(discount), deliveryFee: Number(form.get("deliveryFee")),
    };
    if (!meal || stock !== (meal.stock ?? null)) {
      values.stock = stock;
      values.previousStock = meal?.stock ?? null;
    }
    setError("");
    setBusy(true);
    try {
      const urls = [];
      for (const photo of photos) {
        const url = await upload(photo);
        urls.push(url);
        if (!photo.url) setPhotos(items => items.map(item => item === photo ? { ...item, url } : item));
      }
      if (!meal || JSON.stringify(urls) !== JSON.stringify(meal.photos ?? [meal.foodImage])) values.photos = urls;
      if (meal) await api.patch("/meals/" + meal._id, values);
      else await api.post("/meals", values);
      cache.invalidateQueries();
      await Swal.fire("Success", meal ? "Meal updated." : "Meal published.", "success");
      navigate("/dashboard/my-meals");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save the meal. Check the photos and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (dbUser?.status === "fraud") return <p role="alert">Your account cannot publish or edit meals.</p>;
  return (
    <div className="mx-auto max-w-4xl py-4 text-gray-950 dark:text-white">
      <h1 className="mb-6 text-3xl">{meal ? "Edit meal" : "Create a meal"}</h1>
      <form onSubmit={submit}>
        <fieldset disabled={busy} className="min-w-0 space-y-6 font-semibold">
          <section className={group}>
            <h2 className="text-xl sm:col-span-2">Dish details</h2>
            <label>Dish name<input className={field} name="foodName" required maxLength={200} defaultValue={meal?.foodName} /></label>
            <label>Category<select required className={field + " capitalize"} name="category" defaultValue={meal?.category || ""}>
              <option value="">Choose a category</option>
              {categories.map(name => <option key={name} value={name}>{name}</option>)}
            </select></label>
            <label>Cuisine<input className={field} name="cuisine" maxLength={100} defaultValue={meal?.cuisine} placeholder="e.g. Bangladeshi" /></label>
            <label>Portion size<input required className={field} name="portion" defaultValue={meal?.portion} placeholder="e.g. 2 servings" /></label>
            <label className="sm:col-span-2">Description<textarea required className={field} rows={3} name="description" maxLength={5000} defaultValue={meal?.description} /></label>
            <label className="sm:col-span-2">Ingredients, separated by commas<textarea required className={field} name="ingredients" defaultValue={Array.isArray(meal?.ingredients) ? meal.ingredients.join(", ") : meal?.ingredients || ""} /></label>
          </section>
          <section className={group}>
            <h2 className="text-xl sm:col-span-2">Dietary information</h2>
            <fieldset className="min-w-0 sm:col-span-2">
              <legend>Dietary preferences</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {options.map(name => <label key={name} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-gray-300 px-3 text-sm has-checked:border-orange-600 dark:border-gray-600">
                  <input className="size-5 accent-orange-700" type="checkbox" name="diet" value={name} defaultChecked={meal?.dietaryPreferences?.includes(name)} />{name}
                </label>)}
              </div>
            </fieldset>
            <label className="sm:col-span-2">Allergens, separated by commas
              <input className={field} name="allergens" placeholder="e.g. Milk, soy, peanuts" defaultValue={Array.isArray(meal?.allergens) ? meal.allergens.join(", ") : meal?.allergens || ""} />
              <span className="mt-2 block text-sm font-normal">List known allergens. A blank field displays as information unavailable.</span>
            </label>
          </section>
          <section className={group}>
            <h2 className="text-xl sm:col-span-2">Pricing and availability</h2>
            <label>List price ($)<input className={field} type="number" min="0.50" max="99999" step="0.01" required value={price} onChange={e => setPrice(e.target.value)} /></label>
            <label>Discount (%)<input className={field} type="number" min="0" max="99" required value={discount} onChange={e => setDiscount(e.target.value)} /></label>
            <p className="rounded-xl bg-orange-50 p-4 text-orange-950 sm:col-span-2" aria-live="polite">Price per unit {price && cents >= 50 ? "$" + (cents / 100).toFixed(2) : "must be at least $0.50"}</p>
            <label className="sm:col-span-2">Delivery areas
              <input name="deliveryZones" className={field} defaultValue={meal?.deliveryZones?.join(", ") || ""}
                placeholder="e.g. Dhanmondi, Gulshan, Banani"/>
              <span className="mt-2 block text-sm font-normal">Separate area names with commas. Leave blank for unrestricted delivery. The same delivery fee applies to each area.</span>
            </label>
            <label>Delivery fee per order ($)<input className={field} required name="deliveryFee" type="number" min="0" max="9999" step="0.01" defaultValue={meal?.deliveryFee ?? 0} /></label>
            <label>Delivery time<input className={field} required name="estimatedDeliveryTime" placeholder="e.g. 25 mins" defaultValue={meal?.estimatedDeliveryTime} /></label>
            <label className="sm:col-span-2">Stock remaining<input className={field} type="number" name="stock" min="0" max="1000000" placeholder="Unlimited" defaultValue={meal?.stock ?? ""} />
              <span className="mt-2 block text-sm font-normal">Leave blank for unlimited orders. Enter 0 to mark the dish sold out.</span>
            </label>
          </section>
          <section className={group}>
            <h2 className="text-xl sm:col-span-2">Meal photos ({photos.length}/6)</h2>
            <div className="sm:col-span-2">
              <label>Add photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addPhotos} className={field + " file:mr-3 file:font-bold"} /></label>
              <p className="mt-2 text-sm font-normal">JPEG, PNG or WebP, up to 5 MB each. The first photo appears on menu cards.</p>
            </div>
            {photos.map((photo, i) => <div key={photo.preview} className="min-w-0">
              <img className="aspect-[4/3] w-full rounded-2xl object-cover" src={photo.preview} alt={"Meal preview " + (i + 1)} />
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                {i === 0 ? <span>Cover</span> : <button type="button" className="min-h-11 underline" onClick={() => setPhotos([photo, ...photos.filter(item => item !== photo)])}>Make cover</button>}
                <button type="button" className="min-h-11 text-red-700 dark:text-red-300" aria-label={"Remove photo " + (i + 1)} onClick={() => removePhoto(photo)}>Remove</button>
              </div>
            </div>)}
            {error && <p role="alert" className="text-red-700 dark:text-red-300 sm:col-span-2">{error}</p>}
            <button className="rounded-xl bg-orange-700 px-5 py-4 text-white hover:bg-orange-800 disabled:opacity-60 sm:col-span-2">
              {busy ? "Saving..." : meal ? "Save changes" : "Publish meal"}
            </button>
          </section>
        </fieldset>
      </form>
    </div>
  );
}
