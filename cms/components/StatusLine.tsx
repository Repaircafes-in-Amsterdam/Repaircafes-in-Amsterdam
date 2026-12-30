"use client";

import {
  Button,
  ConfirmationModal,
  toast,
  useConfig,
  useDocumentInfo,
  useForm,
  useFormFields,
  useLocale,
  useModal,
  useTranslation,
} from "@payloadcms/ui";

type Props = {
  /** Only for organisers, for others Payload knows it */
  isPublished?: boolean;
  isReadOnly?: boolean;
};

/**
 * Looks like Payload's own. But going back to the published version does that in all languages, see
 * cms/revertEndpoint.ts.
 */
export default function StatusLine({ isPublished, isReadOnly }: Props) {
  const { config } = useConfig();
  const {
    collectionSlug,
    hasPublishedDoc,
    id,
    incrementVersionCount,
    setUnpublishedVersionCount,
    unpublishedVersionCount,
  } = useDocumentInfo();
  const { reset } = useForm();
  const { code: locale } = useLocale();
  const { toggleModal } = useModal();
  const { i18n, t } = useTranslation();
  const savedStatus = useFormFields(([fields]) => fields._status?.value);

  const isOnWebsite = isPublished ?? hasPublishedDoc;
  const hasChanges = isReadOnly
    ? savedStatus === "draft"
    : unpublishedVersionCount > 0;
  const status = !isOnWebsite ? "draft" : hasChanges ? "changed" : "published";
  const modalSlug = `revert-to-published-${id}`;

  const revert = async () => {
    const url = `${config.serverURL}${config.routes.api}/${collectionSlug}/${id}`;
    const request = async (path: string, method: "GET" | "POST") => {
      const response = await fetch(url + path, {
        method,
        credentials: "include",
        headers: { "Accept-Language": i18n.language },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.errors?.[0]?.message);
      return result;
    };
    try {
      const { message } = await request("/revert-to-published", "POST");
      const query = `?depth=0&draft=true&fallback-locale=null&locale=${locale}`;
      await reset(await request(query, "GET"));
      incrementVersionCount();
      setUnpublishedVersionCount(0);
      toast.success(message);
    } catch (error) {
      toast.error(
        (error instanceof Error && error.message) ||
          t("error:revertingDocument"),
      );
    }
  };

  return (
    <div className="status">
      <div className="status__value-wrap">
        <span className="status__label">{t("version:status")}: </span>
        <span className="status__value">{t(`version:${status}`)}</span>
        {!isReadOnly && status === "changed" && (
          <>
            {" — "}
            <Button
              buttonStyle="none"
              className="status__action"
              id="action-revert-to-published"
              onClick={() => toggleModal(modalSlug)}
            >
              {t("version:revertToPublished")}
            </Button>
            <ConfirmationModal
              body={t("version:aboutToRevertToPublished")}
              confirmingLabel={t("version:reverting")}
              heading={t("version:confirmRevertToSaved")}
              modalSlug={modalSlug}
              onConfirm={revert}
            />
          </>
        )}
      </div>
    </div>
  );
}
