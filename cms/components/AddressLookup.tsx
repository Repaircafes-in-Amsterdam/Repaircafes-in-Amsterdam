"use client";

import { Button, useForm, useFormFields } from "@payloadcms/ui";
import { useState } from "react";
import type { AddressResult, FoundAddress } from "../lookup/address";
import { formatAddress, withoutEmpty } from "../lookup/applyFound";
import { useLookup } from "./useLookup";

/** Fills in the postcode and district that belong to the address, and the coordinates if the form has those. */
export default function AddressLookup() {
  const address = useFormFields(([fields]) => fields.address?.value);
  // Festivals don't have coordinates
  const hasCoordinates = useFormFields(([fields]) => "latitude" in fields);
  const { getDataByPath } = useForm();
  const { status, lookup, fillIn, translate } =
    useLookup<AddressResult>("lookup-address");
  const [found, setFound] = useState<FoundAddress>();
  const [suggestions, setSuggestions] = useState<FoundAddress[]>([]);

  const pick = (
    result: FoundAddress,
    { latitude, longitude, ...values }: Partial<FoundAddress>,
  ) => {
    fillIn(
      withoutEmpty(
        hasCoordinates ? { ...values, latitude, longitude } : values,
      ),
    );
    setFound(result);
    setSuggestions([]);
  };

  const search = async () => {
    setFound(undefined);
    setSuggestions([]);
    const result = await lookup({
      address: String(address),
      postcode: getDataByPath<string>("postcode") ?? "",
      city: getDataByPath<string>("city") ?? "",
    });
    if (!result) return;
    const [first] = result.addresses;
    if (result.isExact) {
      // Keep the address as it was written, maybe that's on purpose
      const { address: _address, city: _city, ...rest } = first;
      pick(first, rest);
    } else setSuggestions(result.addresses);
  };

  return (
    <div className="field-type">
      <Button
        buttonStyle="secondary"
        size="small"
        margin={false}
        disabled={!address || status === "loading"}
        onClick={search}
      >
        {hasCoordinates
          ? translate(
              "Zoek postcode, stadsdeel en coördinaten op",
              "Look up postcode, district and coordinates",
            )
          : translate(
              "Zoek postcode en stadsdeel op",
              "Look up postcode and district",
            )}
      </Button>
      <div className="field-description" role="status">
        {status === "idle" &&
          translate(
            "Op basis van het adres en de plaats. Vult de velden hieronder in.",
            "Based on the address and city. Fills in the fields below.",
          )}
        {status === "loading" && translate("Zoeken…", "Searching…")}
        {status === "failed" &&
          translate(
            "Opzoeken lukt nu niet. Probeer het later nog eens of vul het zelf in.",
            "Looking it up doesn't work right now. Try again later or fill it in yourself.",
          )}
        {status === "done" && found && (
          <span>
            {translate("Ingevuld voor", "Filled in for")} {formatAddress(found)}
            {". "}
            <a
              href={`https://www.openstreetmap.org/?mlat=${found.latitude}&mlon=${found.longitude}#map=19/${found.latitude}/${found.longitude}`}
              target="_blank"
              rel="noreferrer"
            >
              {translate("Bekijk op de kaart", "Show on the map")}
            </a>
          </span>
        )}
        {status === "done" &&
          !found &&
          (suggestions.length
            ? translate(
                "Dit adres is niet gevonden. Bedoel je een van deze?",
                "This address wasn't found. Do you mean one of these?",
              )
            : translate(
                "Dit adres is niet gevonden.",
                "This address wasn't found.",
              ))}
      </div>
      {suggestions.map((suggestion) => {
        const text = formatAddress(suggestion);
        return (
          <div key={text}>
            <Button
              buttonStyle="none"
              margin={false}
              onClick={() => pick(suggestion, suggestion)}
            >
              <u>{text}</u>
            </Button>
          </div>
        );
      })}
    </div>
  );
}
