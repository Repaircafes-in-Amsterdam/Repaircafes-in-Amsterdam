"use client";

import { useConfig, useDocumentInfo, useForm, useLocale } from "@payloadcms/ui";
import type { ApprovalAction } from "../fields/approval";

type Options = {
  approval?: ApprovalAction;
  /** Other values than what's in the form */
  overrides?: Record<string, unknown>;
  /** For another message than Payload's own */
  isSilent?: boolean;
};

/** Saves a draft like Payload's own button. Payload shows it when that's refused, and then this is false. */
export function useSaveDraft() {
  const { config } = useConfig();
  const { collectionSlug, id } = useDocumentInfo();
  const { submit } = useForm();
  const { code: locale } = useLocale();

  return async ({
    approval,
    overrides,
    isSilent = false,
  }: Options = {}): Promise<boolean> => {
    const params = new URLSearchParams({
      locale,
      depth: "0",
      "fallback-locale": "null",
      draft: "true",
      ...(approval && { approval }),
    });
    const result = await submit({
      action: `${config.serverURL}${config.routes.api}/${collectionSlug}${id ? `/${id}` : ""}?${params}`,
      method: id ? "PATCH" : "POST",
      overrides: { ...overrides, _status: "draft" },
      skipValidation: true,
      ...(isSilent && { disableSuccessStatus: true }),
    });
    // There's no result when it's refused, but there is one for an unexpected answer, like of a proxy
    return !!result?.res.ok;
  };
}
