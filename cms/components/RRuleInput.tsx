"use client";

import {
  CheckboxInput,
  FieldLabel,
  TextInput,
  useAuth,
  useField,
  useTranslation,
} from "@payloadcms/ui";
import type { TextFieldClientProps } from "payload";
import { type FocusEvent, useId, useState } from "react";
import { getWeekdayName } from "@/app/utils/describeRRules";
import upperFirst from "@/app/utils/upperFirst";
import { isAdmin } from "../access";
import { getInputId } from "../utils/localizedFields";
import { getOpeningDaysTranslator } from "../utils/rowLabels";
import {
  formatSimpleRule,
  parseSimpleRule,
  POSITIONS,
  type SimpleRule,
  WEEKDAYS,
} from "../utils/simpleRule";
import RRuleError from "./RRuleError";

/**
 * On which days it's open, without having to know about RRules. Those are what's stored, and can still be
 * filled in by admins with "Anders" for what isn't possible here.
 */
export default function RRuleInput({
  field,
  path: pathFromProps,
  readOnly,
}: TextFieldClientProps) {
  const { disabled, path, setValue, value } = useField<string>({
    potentiallyStalePath: pathFromProps,
  });
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const canUseCustom = isAdmin(user);
  const id = useId();
  const rule = parseSimpleRule(value);
  const [prefersCustom, setPrefersCustom] = useState(!rule);
  // Something that's half filled in is only wrong after leaving it
  const [hasLeft, setHasLeft] = useState(!!value);

  const isCustom = prefersCustom || !rule;
  const isReadOnly = readOnly || disabled;
  const language = i18n.language === "nl" ? "nl" : "en";
  const translate = (nl: string, en: string) => (language === "nl" ? nl : en);
  const t = getOpeningDaysTranslator(language);

  const update = (changes: Partial<SimpleRule>) =>
    setValue(
      formatSimpleRule({
        // A custom rule can't be converted, so that starts empty
        ...(rule ?? { frequency: "weekly", positions: [] }),
        ...changes,
      }),
    );

  const frequencies = [
    { value: "weekly", label: translate("Elke week", "Every week") },
    { value: "monthly", label: translate("Elke maand", "Every month") },
    ...(canUseCustom
      ? [{ value: "custom", label: translate("Anders", "Other") } as const]
      : []),
  ] as const;
  const selected = isCustom ? "custom" : rule.frequency;

  const selectFrequency = (
    frequency: (typeof frequencies)[number]["value"],
  ) => {
    setPrefersCustom(frequency === "custom");
    if (frequency !== "custom") update({ frequency });
  };

  const onBlur = ({ currentTarget, relatedTarget }: FocusEvent) => {
    if (value && !currentTarget.contains(relatedTarget)) setHasLeft(true);
  };

  return (
    <div className="field-type rrule-input" onBlur={onBlur}>
      <fieldset>
        <legend className="field-label">
          {translate("Herhaling", "Repeats")}
          {field.required && <span className="required">*</span>}
        </legend>
        <div className="rrule-input__frequencies">
          {frequencies.map((frequency) => (
            <label key={frequency.value}>
              <input
                type="radio"
                name={`${id}-frequency`}
                value={frequency.value}
                checked={frequency.value === selected}
                disabled={isReadOnly}
                onChange={() => selectFrequency(frequency.value)}
              />
              {/* Keeps room for the bold text, so nothing moves when selecting another one */}
              <span data-label={frequency.label}>{frequency.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {isCustom && !canUseCustom && (
        <p className="field-description">
          {translate(
            "Deze openingstijd herhaalt op een manier die alleen een beheerder kan aanpassen. Kies je hierboven iets, dan vervangt dat de huidige dagen.",
            "This opening time repeats in a way only an admin can change. Choosing something above replaces the current days.",
          )}
        </p>
      )}
      {isCustom && canUseCustom && (
        <TextInput
          description={field.admin?.description}
          Error={null}
          label={translate("Regel (RRule)", "Rule (RRule)")}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
            // Stay here when what's typed becomes a rule that's possible without this
            setPrefersCustom(true);
            setValue(event.target.value);
          }}
          path={path}
          placeholder={field.admin?.placeholder}
          readOnly={isReadOnly}
          required={field.required}
          value={value ?? ""}
        />
      )}
      {!isCustom && (
        <>
          {rule.frequency === "monthly" && (
            <fieldset>
              <legend className="field-label">
                {translate("Op de", "On the")}
              </legend>
              <div className="rrule-input__positions">
                {POSITIONS.map((position) => (
                  <CheckboxInput
                    key={position}
                    id={`${id}-position-${position}`}
                    label={
                      position === -1
                        ? upperFirst(t("last"))
                        : t("ordinal", { position })
                    }
                    checked={rule.positions.includes(position)}
                    readOnly={isReadOnly}
                    onToggle={({ target }) =>
                      update({
                        positions: target.checked
                          ? [...rule.positions, position]
                          : rule.positions.filter(
                              (other) => other !== position,
                            ),
                      })
                    }
                  />
                ))}
              </div>
            </fieldset>
          )}
          <div className="rrule-input__day">
            <FieldLabel
              htmlFor={getInputId(path)}
              label={translate("Dag", "Day")}
            />
            <select
              id={getInputId(path)}
              value={rule.weekday ?? ""}
              disabled={isReadOnly}
              onChange={({ target }) => update({ weekday: target.value })}
            >
              <option value="" disabled>
                {translate("Kies een dag", "Choose a day")}
              </option>
              {WEEKDAYS.map((weekday, index) => (
                <option key={weekday} value={weekday}>
                  {upperFirst(getWeekdayName(index + 1, language))}
                </option>
              ))}
            </select>
          </div>
        </>
      )}
      <div role="status">
        <RRuleError path={path} showProblem={isCustom || hasLeft} />
      </div>
    </div>
  );
}
