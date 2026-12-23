export function sharedZones(meals) {
  const lists = meals.map(meal => meal?.deliveryZones).filter(list => list?.length);
  if (!lists.length) return null;
  return lists[0].filter(name => lists.every(list => list.some(zone => zone.toLowerCase() === name.toLowerCase())));
}

export function readAddress(form) {
  return Object.fromEntries(["label", "address", "phone", "zone", "instructions"].map(key => [key, form.get(key)?.trim() || ""]));
}

export function readDelivery(form) {
  const { address, phone, zone, instructions } = readAddress(form);
  const when = form.get("scheduledFor");
  return { address, phone, zone, instructions, scheduledFor: when ? new Date(when).toISOString() : null };
}

export function localInput(date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
