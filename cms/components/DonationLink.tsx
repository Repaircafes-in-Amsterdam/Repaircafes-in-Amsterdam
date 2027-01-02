"use client";

import {
  Button,
  FieldLabel,
  TextInput,
  toast,
  useAuth,
  useConfig,
  useDocumentInfo,
  useTranslation,
} from "@payloadcms/ui";
import { Copy, Download } from "lucide-react";
import {
  type ChangeEvent,
  type KeyboardEvent,
  useEffect,
  useState,
} from "react";
import { isManager } from "../access";
import { getDonationUrl } from "../donationLink";
import type { Cafe, Donation, User } from "../payload-types";
import { formatLink } from "../utils/formatInput";

const PATH = "donation-payment-link";

type Code = { url: string; svg: string; png: string };

async function load<Result>(url: string, signal: AbortSignal): Promise<Result> {
  const response = await fetch(url, { credentials: "include", signal });
  if (!response.ok) throw new Error(`Status ${response.status}`);
  return response.json();
}

/** Only loaded for who can see a code. */
async function createCode(url: string): Promise<Code> {
  const { toDataURL, toString } = await import("qrcode");
  const [svg, png] = await Promise.all([
    toString(url, { type: "svg" }),
    // Large enough to print
    toDataURL(url, { width: 1200 }),
  ]);
  return { url, svg: `data:image/svg+xml,${encodeURIComponent(svg)}`, png };
}

/**
 * The payment link of a Repair Café, with the permanent donation URL and QR code that go there. It's saved
 * apart from the rest of the form, since it doesn't wait for approval every time. See
 * cms/collections/Donations.ts.
 */
export default function DonationLink() {
  const { config } = useConfig();
  const { i18n } = useTranslation();
  const { user } = useAuth<User>();
  const { id, savedDocumentData } = useDocumentInfo();
  const [donation, setDonation] = useState<Donation>();
  const [link, setLink] = useState("");
  // Null when it isn't on the website, undefined while loading
  const [slug, setSlug] = useState<string | null>();
  const [code, setCode] = useState<Code>();
  const [status, setStatus] = useState<"loading" | "failed" | "ready">(
    "loading",
  );
  const [error, setError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);
  // Changes when the Repair Café is saved or published
  const updatedAt = savedDocumentData?.updatedAt;
  const { admin, api } = config.routes;
  const { serverURL } = config;

  const translate = (nl: string, en: string) =>
    i18n.language === "nl" ? nl : en;

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    const query = new URLSearchParams({
      depth: "0",
      "where[cafe][equals]": String(id),
    });
    load<{ docs: Donation[] }>(
      `${serverURL}${api}/donations?${query}`,
      controller.signal,
    )
      .then(({ docs }) => {
        setDonation(docs[0]);
        setLink(docs[0]?.link ?? "");
        setStatus("ready");
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus("failed");
      });
    return () => controller.abort();
  }, [api, id, serverURL]);

  // Separately, so publishing doesn't replace a payment link that isn't saved yet
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    const query = new URLSearchParams({
      depth: "0",
      // Not the slug of the form: a new one in a draft doesn't work yet
      draft: "false",
      "select[slug]": "true",
      "select[_status]": "true",
    });
    load<Pick<Cafe, "slug" | "_status">>(
      `${serverURL}${api}/cafes/${id}?${query}`,
      controller.signal,
    )
      .then(({ _status, slug }) =>
        setSlug(_status === "published" ? slug : null),
      )
      .catch(() => {
        if (!controller.signal.aborted) setStatus("failed");
      });
    return () => controller.abort();
  }, [api, id, serverURL, updatedAt]);

  const url = slug && getDonationUrl(slug);
  const isActive = !!donation?.approved && !!donation.link;
  const canSave = !isSaving && link.trim() !== (donation?.link ?? "");

  useEffect(() => {
    if (!url || !isActive) return;
    let isCurrent = true;
    createCode(url)
      .then((created) => {
        if (isCurrent) setCode(created);
      })
      .catch(() => {
        if (isCurrent) setStatus("failed");
      });
    return () => {
      isCurrent = false;
    };
  }, [isActive, url]);

  const save = async () => {
    if (!canSave) return;
    setIsSaving(true);
    setError(undefined);
    const failed = translate(
      "Opslaan is niet gelukt. Probeer het later nog eens.",
      "Saving didn't work. Try again later.",
    );
    try {
      const response = await fetch(
        `${serverURL}${api}/donations${donation ? `/${donation.id}` : ""}?depth=0`,
        {
          method: donation ? "PATCH" : "POST",
          credentials: "include",
          headers: {
            "Accept-Language": i18n.language,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            link: formatLink(link),
            ...(!donation && {
              cafe: Number(id),
              // They don't have to approve their own
              ...(isManager(user) && { approved: true }),
            }),
          }),
        },
      );
      const result: {
        doc?: Donation;
        errors?: {
          message?: string;
          data?: { errors?: { message?: string }[] };
        }[];
      } = await response.json();
      if (!response.ok || !result.doc) {
        const [first] = result.errors ?? [];
        setError(first?.data?.errors?.[0]?.message ?? failed);
        return;
      }
      setDonation(result.doc);
      // Unless they already typed something else
      const saved = result.doc.link ?? "";
      setLink((current) => (current === link ? saved : current));
      toast.success(translate("Betaallink opgeslagen", "Payment link saved"));
    } catch {
      setError(failed);
    } finally {
      setIsSaving(false);
    }
  };

  const copyUrl = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(
        translate("Donatielink gekopieerd", "Donation link copied"),
      );
    } catch {
      toast.error(
        translate(
          "Kopiëren is niet gelukt. Selecteer de link en kopieer die zelf.",
          "Copying didn't work. Select the link and copy it yourself.",
        ),
      );
    }
  };

  if (!id)
    return (
      <p>
        {translate(
          "Sla het Repair Café eerst op, daarna kun je hier een betaallink toevoegen.",
          "Save the Repair Café first, after that you can add a payment link here.",
        )}
      </p>
    );
  if (status === "loading")
    return <p role="status">{translate("Laden…", "Loading…")}</p>;
  if (status === "failed")
    return (
      <p role="alert" className="donation-link__error">
        {translate(
          "Laden lukt nu niet. Probeer het later nog eens.",
          "Loading doesn't work right now. Try again later.",
        )}
      </p>
    );

  const approval = isActive
    ? { tone: "ok", label: translate("Goedgekeurd", "Approved") }
    : donation?.link
      ? {
          tone: "info",
          label: translate("Wacht op goedkeuring", "Waiting for approval"),
        }
      : donation?.approved
        ? { label: translate("Donaties staan uit", "Donations are off") }
        : undefined;
  const explanation = isActive
    ? translate(
        "Wijzigingen werken meteen. De andere organisatoren en de communitymanagers krijgen er een e-mail over.",
        "Changes work immediately. The other organisers and the community managers get an email about them.",
      )
    : donation?.link
      ? translate(
          "Een communitymanager controleert de betaallink. Daarna staat hier de QR-code.",
          "A community manager checks the payment link. After that the QR code is here.",
        )
      : donation?.approved
        ? translate(
            "De donatielink en de QR-code werken nu niet. Vul een betaallink in om weer donaties te ontvangen.",
            "The donation link and the QR code don't work now. Enter a payment link to receive donations again.",
          )
        : !isManager(user) &&
          translate(
            "Een communitymanager keurt de eerste betaallink goed. Latere wijzigingen werken meteen.",
            "A community manager approves the first payment link. Later changes work immediately.",
          );

  return (
    <section className="donation-link">
      <p className="field-description">
        {translate(
          "Ontvang donaties met een vaste link en QR-code. Je print de QR-code één keer. Verandert je betaallink, bijvoorbeeld van Tikkie? Dan pas je alleen die hier aan.",
          "Receive donations with a permanent link and QR code. You print the QR code once. Does your payment link change, like a new Tikkie? Then you only have to update it here.",
        )}
      </p>
      <TextInput
        path={PATH}
        Label={
          <div className="donation-link__label">
            <FieldLabel
              label={translate("Betaallink", "Payment link")}
              path={PATH}
            />
            <span role="status">
              {approval && (
                <span className="status-pill" data-tone={approval.tone}>
                  {approval.label}
                </span>
              )}
            </span>
          </div>
        }
        placeholder="https://tikkie.me/pay/voorbeeld"
        value={link}
        Description={
          <div className="field-description">
            {explanation && <>{explanation} </>}
            {donation?.link
              ? translate(
                  "Maak leeg om geen donaties meer te ontvangen.",
                  "Clear it to stop receiving donations.",
                )
              : !donation?.approved &&
                translate(
                  "Laat leeg om geen donaties te ontvangen.",
                  "Leave empty to not receive donations.",
                )}
          </div>
        }
        onChange={(event: ChangeEvent<HTMLInputElement>) =>
          setLink(event.target.value)
        }
        onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
          if (event.key !== "Enter") return;
          // Not the form of the Repair Café around it
          event.preventDefault();
          save();
        }}
      />
      {error && (
        <p role="alert" className="donation-link__error">
          {error}
        </p>
      )}
      <Button margin={false} size="medium" disabled={!canSave} onClick={save}>
        {translate("Betaallink opslaan", "Save payment link")}
      </Button>
      {donation?.link && !donation.approved && isManager(user) && (
        <a href={`${serverURL}${admin}/collections/donations/${donation.id}`}>
          {translate("Controleren en goedkeuren", "Check and approve")}
        </a>
      )}
      {isActive && slug === null && (
        <p>
          {translate(
            "De QR-code staat hier zodra het Repair Café op de website staat.",
            "The QR code is here once the Repair Café is on the website.",
          )}
        </p>
      )}
      {isActive && url && (
        <>
          {/* Looks like the labels of the fields */}
          <h3 className="array-field__title">
            <span className="field-label">
              {translate(
                "Vaste donatielink en QR-code",
                "Permanent donation link and QR code",
              )}
            </span>
          </h3>
          <div className="donation-link__copy">
            <a
              className="donation-link__url"
              href={url}
              target="_blank"
              rel="noreferrer"
            >
              {url.replace("https://", "")}
            </a>
            <Button
              buttonStyle="secondary"
              icon={<Copy aria-hidden />}
              iconPosition="left"
              margin={false}
              size="medium"
              onClick={copyUrl}
            >
              {translate("Kopieer link", "Copy link")}
            </Button>
          </div>
          {code?.url === url && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser */}
              <img
                className="donation-link__code"
                src={code.svg}
                alt={translate(`QR-code van ${url}`, `QR code of ${url}`)}
              />
              <div className="donation-link__downloads">
                {(["svg", "png"] as const).map((type) => (
                  <a
                    key={type}
                    className="btn btn--icon btn--icon-style-without-border btn--icon-position-left btn--style-secondary btn--size-medium btn--withoutPopup"
                    href={code[type]}
                    download={`qr-${slug}.${type}`}
                  >
                    {/* Like the buttons of Payload, that can't download */}
                    <span className="btn__content">
                      <span className="btn__label">
                        {`Download ${type.toUpperCase()}`}
                      </span>
                      <span className="btn__icon">
                        <Download aria-hidden />
                      </span>
                    </span>
                  </a>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
