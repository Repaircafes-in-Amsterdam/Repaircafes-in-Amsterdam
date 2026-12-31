"use client";

import { useConfig, useDocumentInfo } from "@payloadcms/ui";
import type { ClientField } from "payload";

type EditedDocument = {
  fields: ClientField[];
  /** Where to get and save it. For a new one that's where to add it. */
  apiUrl: string;
  saveMethod: "PATCH" | "POST";
  /** Whether it still has to be saved for the first time, so it has no page of its own yet. */
  isNew: boolean;
};

/** What the form is for: something in a collection, or a global like the menu. There's only one of those. */
export function useEditedDocument(): EditedDocument {
  const { config, getEntityConfig } = useConfig();
  const { collectionSlug, globalSlug, id } = useDocumentInfo();
  const api = `${config.serverURL}${config.routes.api}`;

  if (globalSlug)
    return {
      fields: getEntityConfig({ globalSlug })?.fields ?? [],
      apiUrl: `${api}/globals/${globalSlug}`,
      saveMethod: "POST",
      isNew: false,
    };
  return {
    fields: collectionSlug
      ? (getEntityConfig({ collectionSlug })?.fields ?? [])
      : [],
    apiUrl: `${api}/${collectionSlug}${id ? `/${id}` : ""}`,
    saveMethod: id ? "PATCH" : "POST",
    isNew: !id,
  };
}
