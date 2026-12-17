import type { Controller } from "gpc-ui/generator/menu/model.ts";
import type { MenuFile } from "./menu-file.ts";

type ButtonNames = Exclude<Controller, "auto">;

export const readMenuController = (file: MenuFile): ButtonNames =>
  file["controller"] === "xbox" ? "xbox" : "playstation";
