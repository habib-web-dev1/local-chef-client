import { api } from "./useAxiosSecure";

export async function preparePhoto(file) {
  if (!file || !["image/jpeg","image/png","image/webp"].includes(file.type) || file.size > 5*1024*1024) {
    throw Error("Use a JPEG, PNG or WebP photo up to 5 MB.");
  }
  if (file.size < 512000) return file;
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/webp", 0.86));
  if (!blob || blob.size > 3*1024*1024) throw Error("Choose a smaller photo.");
  return blob;
}

export async function uploadPhoto(blob) {
  const { data } = await api.post("/uploads/photo", blob, {
    headers: { "Content-Type": blob.type }, timeout: 45000,
  });
  return data.url;
}
