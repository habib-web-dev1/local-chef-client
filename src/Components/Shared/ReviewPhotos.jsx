import { useState } from "react";

async function compress(file) {
  if (!["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 5242880)
    throw new Error("Choose JPEG, PNG or WebP files up to 5 MB each.");
  const photo = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    for (const size of [1280, 960, 640, 480]) {
      const scale = Math.min(1, size / Math.max(photo.width, photo.height));
      canvas.width = Math.max(1, Math.round(photo.width * scale));
      canvas.height = Math.max(1, Math.round(photo.height * scale));
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(photo,0,0,canvas.width,canvas.height);
      const url = canvas.toDataURL("image/jpeg",0.82);
      if (url.length < 533300) return url;
    }
    throw new Error("Choose a smaller photo.");
  } finally { photo.close(); }
}

export default function ReviewPhotos({ photos, setPhotos, busy, setBusy }) {
  const [error, setError] = useState("");
  async function add(event) {
    const files = Array.from(event.target.files);
    event.target.value = "";
    setError("");
    if (photos.length + files.length > 3) return setError("Choose up to three photos in total.");
    setBusy(true);
    try {
      const added = [];
      for (const file of files) added.push(await compress(file));
      setPhotos([...photos, ...added]);
    } catch (err) {
      setError(err instanceof DOMException ? "Unable to read that image." : err.message);
    } finally { setBusy(false); }
  }
  return <div className="min-w-0 space-y-2 text-sm">
    <label className="block font-semibold">Photos (optional)
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy || photos.length >= 3}
        className="mt-2 block w-full min-w-0 truncate file:mr-2 file:rounded-lg file:bg-orange-700 file:px-3 file:py-3 file:text-white" onChange={add}/>
    </label>
    <p>Up to 3 photos, 5 MB each</p>
    {busy && <p role="status">Preparing photos...</p>}
    {error && <p role="alert">{error}</p>}
    <div className="flex flex-wrap gap-3">{photos.map((url,i) =>
      <button key={i} type="button" disabled={busy} className="underline" onClick={() => setPhotos(photos.filter((_,j)=>j!==i))}>
        <img className="size-16 rounded-xl object-cover" src={url} alt={"Photo " + (i+1)}/>Remove
      </button>)}</div>
  </div>;
}
