export const site = "https://local-chef-client.vercel.app";
export const pages = {
  "/": ["Home-cooked meals from local chefs", "Find fresh, home-cooked dishes for breakfast, lunch or dinner. Explore real menus, customer reviews and local chef profiles."],
  "/meals": ["Explore meals", "Search by dish, chef or ingredient. Compare meal prices, preparation times, delivery fees and customer ratings."],
  "/chefs": ["Local chefs", "Meet home cooks, browse their kitchens and read customer reviews before ordering."],
  "/about": ["About us", "Discover how LocalChef Bazaar connects home cooks and their communities."],
  "/contact": ["Contact us", "Ask the LocalChef team about orders, accounts or joining as a chef."],
  "/help": ["Help center", "Get help with deliveries, payments, reviews, refunds and your LocalChef account."],
  "/privacy": ["Privacy policy", "Learn how LocalChef handles account, order and browsing data."],
  "/terms": ["Terms of service", "Read the terms for using LocalChef Bazaar as a customer or chef."],
};

export function metadata(path, record) {
  const meal = /^\/meal\/[a-f0-9]{24}$/.test(path);
  const chef = /^\/chefs\/[a-f0-9]{24}$/.test(path);
  const [title, summary] = Object.hasOwn(pages,path) ? pages[path] :
    meal ? [record?.foodName || "Meal details", record?.description || "See ingredients, prices and ratings for this local meal."] :
    chef ? [record?.displayName || "Chef profile", record?.bio || "Explore this kitchen’s menu and customer reviews."] :
    ["LocalChef Bazaar", "Manage your LocalChef account."];
  const image = meal ? record?.foodImage : chef ? record?.photoURL : null;
  return {
    title: title === "LocalChef Bazaar" ? title : title + " | LocalChef Bazaar",
    description: String(summary).replace(/\s+/g, " ").slice(0,170),
    image: typeof image === "string" && /^https:\/\//.test(image) ? image : site + "/icon-512.png",
    url: site + path, index: Object.hasOwn(pages,path) || meal || chef,
  };
}
