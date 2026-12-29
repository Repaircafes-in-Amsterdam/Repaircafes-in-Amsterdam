"use client";

import { Button, useForm, useFormFields } from "@payloadcms/ui";
import { useState } from "react";
import { applyFound, type Difference } from "../lookup/applyFound";
import type { FoundCafe } from "../lookup/repairCafeOrg";
import { useLookup } from "./useLookup";

const FIELDS = [
  "address",
  "postcode",
  "city",
  "district",
  "latitude",
  "longitude",
  "email",
  "website",
];

/** Fills in what repaircafe.org knows about this Repair Café. */
export default function OrgPageLookup() {
  const link = useFormFields(([fields]) => fields.orgPage?.value);
  const { getDataByPath } = useForm();
  const { status, lookup, fillIn, translate } =
    useLookup<FoundCafe>("lookup-org-page");
  const [filled, setFilled] = useState<string[]>([]);
  const [differences, setDifferences] = useState<Difference[]>([]);

  const LABELS: Record<string, string> = {
    address: translate("Adres", "Address"),
    postcode: translate("Postcode", "Postcode"),
    city: translate("Plaats", "City"),
    district: translate("Stadsdeel", "District"),
    latitude: translate("Breedtegraad", "Latitude"),
    longitude: translate("Lengtegraad", "Longitude"),
    email: translate("Publiek e-mailadres", "Public email address"),
    website: "Website",
  };

  const search = async () => {
    setFilled([]);
    setDifferences([]);
    const found = await lookup({ link: String(link) });
    if (!found) return;
    const current = Object.fromEntries(
      FIELDS.map((name) => [name, getDataByPath(name)]),
    );
    const result = applyFound(current, found);
    fillIn(result.fill);
    setFilled(FIELDS.filter((name) => name in result.fill));
    setDifferences(result.differences);
  };

  return (
    <div className="field-type">
      <Button
        buttonStyle="secondary"
        size="small"
        margin={false}
        disabled={!link || status === "loading"}
        onClick={search}
      >
        {translate(
          "Neem gegevens over van repaircafe.org",
          "Fill in from repaircafe.org",
        )}
      </Button>
      <div className="field-description" role="status">
        {status === "idle" &&
          translate(
            "Vult het publieke e-mailadres, de website en het adres (onder Locatie) in, als die nog leeg zijn.",
            "Fills in the public email address, website and address (under Location), if those are still empty.",
          )}
        {status === "loading" && translate("Ophalen…", "Loading…")}
        {status === "invalid" &&
          translate(
            "Vul een link in als https://www.repaircafe.org/cafe/repair-cafe-diemen",
            "Enter a link like https://www.repaircafe.org/cafe/repair-cafe-diemen",
          )}
        {status === "notFound" &&
          translate(
            "Deze pagina bestaat niet op repaircafe.org.",
            "This page doesn't exist on repaircafe.org.",
          )}
        {status === "failed" &&
          translate(
            "Ophalen lukt nu niet. Probeer het later nog eens of vul het zelf in.",
            "Loading doesn't work right now. Try again later or fill it in yourself.",
          )}
        {status === "done" &&
          (filled.length
            ? `${translate("Ingevuld, controleer of het klopt", "Filled in, check whether it's right")}: ${filled.map((name) => LABELS[name]).join(", ")}.`
            : translate("Niets ingevuld.", "Nothing filled in."))}
        {status === "done" &&
          differences.length > 0 &&
          ` ${translate("Op repaircafe.org staat iets anders:", "Repaircafe.org says something else:")}`}
      </div>
      {differences.map((difference) => (
        <div
          key={difference.field}
          style={{ display: "flex", gap: "1rem", alignItems: "baseline" }}
        >
          <span>
            {LABELS[difference.field]}
            {": "}
            {difference.text}
          </span>
          <Button
            buttonStyle="none"
            margin={false}
            aria-label={`${translate("Gebruik", "Use")} ${difference.text}`}
            onClick={() => {
              fillIn(difference.values);
              setDifferences((all) => all.filter((one) => one !== difference));
            }}
          >
            <u>{translate("Gebruik dit", "Use this")}</u>
          </Button>
        </div>
      ))}
    </div>
  );
}
