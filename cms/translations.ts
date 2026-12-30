/**
 * Corrections of Payload's own Dutch translations: mistakes, texts that were left in English and words
 * that are confusing here. A test checks that Payload still uses them.
 */
export const dutchCorrections = {
  authentication: {
    loginWithAnotherUser:
      "Om in te loggen met een andere gebruiker, moet u eerst <0>uitloggen</0>.",
    loggedIn:
      "Om in te loggen met een andere gebruiker, moet u eerst <0>uitloggen</0>.",
    // Also for choosing a password for the first time, after an invitation
    passwordResetSuccessfully: "Wachtwoord ingesteld.",
    resetPassword: "Wachtwoord instellen",
    youAreReceivingResetPassword:
      "U ontvangt dit omdat u (of iemand anders) een nieuw wachtwoord voor uw account heeft aangevraagd. Klik op de volgende link, of plak deze in uw browser, om een nieuw wachtwoord in te stellen:",
  },
  error: {
    documentNotFound:
      "Het document met ID {{id}} kon niet worden gevonden. Misschien is het verwijderd, heeft het nooit bestaan of heeft u er geen toegang toe.",
  },
  fields: {
    // Was "Relatie Relatie"
    editRelationship: "Relatie bewerken",
    linkedTo: "Gekoppeld aan <0>{{label}}</0>",
    // A link in a text. These were about a "koppeling" and an "aangepaste tekst-URL".
    linkType: "Soort link",
    customURL: "Zelf invullen",
    internalLink: "Iets op onze website",
    chooseBetweenCustomTextOrDocument:
      "Een link naar iets op onze website volgt vanzelf de taal van de bezoeker, en een nieuwe slug.",
    enterURL: "Link",
  },
  general: {
    createNewLabel: "{{label}} toevoegen",
    creatingNewLabel: "{{label}} toevoegen",
    emailAddress: "E-mailadres",
    // Was "Voorbeeld", the same as the link that opens it in a new tab
    livePreview: "Livevoorbeeld",
    exitLivePreview: "Livevoorbeeld sluiten",
    // The values of a checkbox, in the filters
    false: "Nee",
    true: "Ja",
    item: "Item",
    items: "items",
    // Was "Taal", which could also be the language of the admin itself
    locale: "Taal van de teksten",
    // Was "Slot", the button of a slug next to "Ontgrendelen"
    lock: "Vergrendelen",
    moving: "Verplaatsen",
    // Was a whole instruction for the AI that translated it
    restoring: "Herstellen...",
  },
  operators: {
    isIn: "is een van",
    isLike: "lijkt op",
    isNotIn: "is geen van",
    isNotLike: "lijkt niet op",
  },
  version: {
    // Was in English
    aboutToUnpublishSelection:
      "U staat op het punt om de publicatie van alle {{label}} in de selectie ongedaan te maken. Weet u het zeker?",
    aboutToUnpublishIn:
      "U staat op het punt om de publicatie van dit document in {{locale}} ongedaan te maken. Weet u het zeker?",
    publishing: "Publiceren...",
    // Was "Voorbeeld", the same as the live preview next to the form
    preview: "Voorbeeld in nieuw tabblad",
    unpublishedSuccessfully: "Publicatie succesvol ongedaan gemaakt.",
    unpublishIn: "Publicatie in {{locale}} ongedaan maken",
  },
};

/** The same for English. */
export const englishCorrections = {
  authentication: {
    passwordResetSuccessfully: "Password set.",
    resetPassword: "Set password",
  },
};
