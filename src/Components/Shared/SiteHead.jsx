import { useEffect, useRef } from "react";
import { useLocation } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { metadata } from "../../seo";

export default function SiteHead() {
  const { pathname } = useLocation();
  const path = pathname.replace(/\/$/, "") || "/";
  const [, area, id] = path.split("/");
  const previous = useRef(path);
  const { data, error } = useQuery({
    queryKey: id && area === "meal" ? ["dish",id] : id && area === "chefs" ? ["storefronts",id] : ["static-head"],
    enabled: false, gcTime: 0,
  });
  useEffect(() => {
    const meta = metadata(path, data);
    if (previous.current !== path) document.getElementById("main-content")?.focus({ preventScroll: true });
    previous.current = path;
    if (meta.index) document.title = meta.title;
    const tags = [];
    function tag(name, attrs) {
      const el = document.createElement(name);
      for (const [key,value] of Object.entries(attrs)) el.setAttribute(key, value);
      document.head.appendChild(el);
      tags.push(el);
    }
    if (meta.index && !error) {
      tag("link", { rel: "canonical", href: meta.url });
      tag("meta", { name: "description", content: meta.description });
      for (const key of ["title","description","image","url"]) tag("meta", { property: "og:" + key, content: meta[key] });
    } else tag("meta", { name: "robots", content: "noindex" });
    return () => tags.forEach(el => el.remove());
  }, [path, data, error]);
  return null;
}
