// The pages as they were before they moved to the CMS. Imported with `npm run import-pages`, and shown when
// there's no database. Changing a page on the website is done in the CMS, not here.
import type { TextBlock } from "../payload-types";
import {
  bold,
  cafeCount,
  heading,
  italic,
  lineBreak,
  link,
  linkTo,
  list,
  paragraph,
  richText,
} from "./richText";

type Text = { nl: string; en: string };
type RichText = { nl: TextBlock["text"]; en: TextBlock["text"] };

type LocalizedBlock =
  | { blockType: "text"; text: RichText }
  | { blockType: "video"; link: Text; title: Text }
  | { blockType: "faq"; items: { question: Text; answer: RichText }[] }
  | { blockType: "contact"; heading: Text; email: string };

type PageContents = {
  slug: string;
  title: Text;
  description: Text;
  /** @param getPageId Finds another page by its slug, for links. That one has to come first in the list. */
  getContent: (getPageId: (slug: string) => number) => LocalizedBlock[];
};

export const pageContents: PageContents[] = [
  {
    slug: "join-as-boardmember",
    title: {
      nl: "Help Repair Cafés in Amsterdam verder groeien!",
      en: "Help Repair Cafés in Amsterdam to grow further!",
    },
    description: {
      nl: "We zoeken een voorzitter, penningmeester en secretaris voor een nieuwe overkoepelende stichting voor Repair Cafés in Amsterdam",
      en: "We are looking for a chair, treasurer and secretary for a new umbrella foundation for Repair Cafés in Amsterdam",
    },
    getContent: () => [
      {
        blockType: "text",
        text: {
          nl: richText(
            paragraph(
              "In Amsterdam zijn inmiddels circa 40 Repair Cafés actief. Een prachtig netwerk van vrijwilligers die zich inzetten voor repareren, hergebruik en een duurzamere stad.",
            ),
            paragraph(
              "Om dit netwerk te ondersteunen en verder te versterken, willen we een overkoepelende stichting oprichten.",
            ),
            paragraph(
              "Daarvoor zoeken we betrokken mensen die willen helpen bouwen aan de toekomst van Repair Cafés in Amsterdam.",
            ),
            paragraph(
              "Kan jij mensen verbinden, heb je financieel inzicht of ben je goed in organiseren? Dan kun je een waardevolle bijdrage leveren. Je hoeft geen reparateur te zijn of al als vrijwilliger bij een Repair Café betrokken te zijn.",
            ),
            paragraph(
              "We willen een klein, praktisch en slagvaardig bestuur vormen dat het netwerk ondersteunt, verbindt en vertegenwoordigt. Met een overzichtelijke tijdsinvestering en veel ruimte voor eigen initiatief.",
            ),
            heading("Wie zoeken we?"),
            list(
              [
                bold("Voorzitter:"),
                " iemand met bestuurlijke ervaring die mensen samenbrengt, contacten legt en onderhoudt en affiniteit heeft met duurzaamheid en maatschappelijke initiatieven.",
              ],
              [
                bold("Penningmeester:"),
                " iemand met financieel inzicht, liefst ervaring met stichtingen, subsidies of fondsen.",
              ],
              [
                bold("Secretaris:"),
                " iemand die structuur aanbrengt, afspraken bewaakt en plezier heeft in organiseren.",
              ],
            ),
            heading("Tijdsinvestering 2027"),
            list(
              ["4 bestuursvergaderingen per jaar."],
              ["Een jaarlijkse netwerkbijeenkomst."],
              ["Gemiddeld 2-3 uur per maand."],
            ),
            heading("Wat valt buiten je rol"),
            list(
              ["Je draagt geen dagelijkse operationele verantwoordelijkheid."],
              ["Je hoeft niet zelf Repair Café-bijeenkomsten te organiseren."],
            ),
            paragraph(
              italic("Iets voor jou?"),
              lineBreak,
              "Neem contact op via ",
              link(
                "info@repaircafe.amsterdam",
                "mailto:info@repaircafe.amsterdam",
              ),
            ),
          ),
          en: richText(
            paragraph(
              "There are now around 40 Repair Cafés active in Amsterdam. A wonderful network of volunteers dedicated to repairing, reusing and creating a more sustainable city.",
            ),
            paragraph(
              "To support and further strengthen this network, we want to set up an umbrella foundation.",
            ),
            paragraph(
              "To this end, we are looking for committed people who want to help build the future of Repair Cafés in Amsterdam.",
            ),
            paragraph(
              "Are you good at bringing people together, do you have a head for finance, or are you a good organizer? If so, you can make a valuable contribution. You don't need to be a repairer or already involved as a volunteer at a Repair Café.",
            ),
            paragraph(
              "We want to form a small, practical and effective board that supports, connects and represents the network. The role involves a manageable time commitment and plenty of scope for taking the initiative.",
            ),
            heading("Who are we looking for?"),
            list(
              [
                bold("Chair:"),
                " someone with board experience who brings people together, establishes and maintains contacts, and has an affinity for sustainability and social initiatives.",
              ],
              [
                bold("Treasurer:"),
                " someone with financial acumen, preferably with experience of charities, grants or funds.",
              ],
              [
                bold("Secretary:"),
                " someone who brings structure, follows up on agreements and enjoys organizing.",
              ],
            ),
            heading("Time commitment for 2027"),
            list(
              ["4 board meetings per year."],
              ["One annual networking event."],
              ["An average of 2-3 hours per month."],
            ),
            heading("What is not part of your role"),
            list(
              [
                "You will not have any day-to-day operational responsibilities.",
              ],
              [
                "You will not be required to organize Repair Café events yourself.",
              ],
            ),
            paragraph(
              italic("Is this something for you?"),
              lineBreak,
              "Please get in touch via ",
              link(
                "info@repaircafe.amsterdam",
                "mailto:info@repaircafe.amsterdam",
              ),
            ),
          ),
        },
      },
    ],
  },
  {
    slug: "about",
    title: { nl: "Over ons", en: "About us" },
    description: {
      nl: "Over Repair Cafés in Amsterdam",
      en: "About Repair Cafés in Amsterdam",
    },
    getContent: (getPageId) => [
      {
        blockType: "text",
        text: {
          nl: richText(
            paragraph(
              "Deze agenda is een initiatief van vrijwilligers bij Repair Cafés in Amsterdam.",
              lineBreak,
              "Het doel is alle ",
              cafeCount,
              " Repair Cafés in Amsterdam toegankelijker te maken door ze makkelijker vindbaar te maken met hun openingstijden.",
            ),
            paragraph(
              "Wil je een Repair Café toevoegen of is er informatie incorrect of onvolledig, dan stellen we een e-mail zeer op prijs. Toevoegen het liefst via ",
              link("deze vragenlijst", "https://forms.gle/AQJHMQ7xQsFJ77b47"),
              ".",
            ),
            paragraph(
              "We zijn op zoek naar bestuursleden voor een nieuwe overkoepelende stichting voor Repair Cafés in Amsterdam, ",
              linkTo(
                "zie word bestuurslid",
                "pages",
                getPageId("join-as-boardmember"),
              ),
              ".",
            ),
            paragraph(
              "De website is open source, ",
              link(
                "zie de bron code op Github",
                "https://github.com/Repaircafes-in-Amsterdam/Repaircafes-in-Amsterdam",
              ),
              ".",
            ),
            paragraph(
              "De informatie op deze website is Amsterdam specifiek, voor meer informatie over Repair Cafés in het algemeen zie ",
              link("repaircafe.org", "https://repaircafe.org"),
              ".",
            ),
          ),
          en: richText(
            paragraph(
              "This agenda is an initiative of volunteers at Repair Cafés in Amsterdam.",
              lineBreak,
              "The goal is to make all ",
              cafeCount,
              " Repair Cafés in Amsterdam more accessible by making them easier to find with their opening hours.",
            ),
            paragraph(
              "If you would like to add a Repair Café or if any information is incorrect or incomplete, we would greatly appreciate an email. For adding, we prefer to use ",
              link("this questionnaire", "https://forms.gle/AQJHMQ7xQsFJ77b47"),
              " (currently in Dutch).",
            ),
            paragraph(
              "We are looking for board members for a new umbrella foundation for Repair Cafés in Amsterdam, ",
              linkTo(
                "see join as board member",
                "pages",
                getPageId("join-as-boardmember"),
              ),
              ".",
            ),
            paragraph(
              "The website is open source, ",
              link(
                "see the source code on Github",
                "https://github.com/Repaircafes-in-Amsterdam/Repaircafes-in-Amsterdam",
              ),
              ".",
            ),
            paragraph(
              "All information on this website is Amsterdam specific, for more information on Repair Cafés in general see ",
              link("repaircafe.org", "https://repaircafe.org"),
              ".",
            ),
          ),
        },
      },
      {
        blockType: "contact",
        heading: { nl: "Contact", en: "Contact" },
        email: "info@repaircafe.amsterdam",
      },
    ],
  },
  {
    slug: "repaircafes",
    title: { nl: "Over Repair Cafés", en: "About Repair Cafés" },
    description: {
      nl: "Over Repair Cafés in het algemeen en vaak voorkomende vragen (FAQ)",
      en: "About Repair Cafés in general and frequently asked questions (FAQ)",
    },
    getContent: () => [
      {
        blockType: "text",
        text: {
          nl: richText(
            heading("Wat is een Repair Café?"),
            paragraph(
              "Repair Cafés zijn gratis toegankelijke bijeenkomsten die draaien om (samen) repareren. Op de locatie waar het Repair Café wordt gehouden, is gereedschap en materiaal aanwezig om alle mogelijke reparaties uit te voeren. Op kleding, meubels, elektrische apparaten, fietsen, speelgoed etc. Ook zijn deskundige vrijwilligers aanwezig, met reparatie-kennis en – vaardigheden op allerlei terreinen.",
            ),
            paragraph(
              "Bezoekers nemen van thuis kapotte spullen mee. In het Repair Café gaan ze samen met de deskundigen aan de slag. Zo valt er altijd wel wat te leren. Wie niets heeft om te repareren, neemt een kop koffie of thee. Of gaat helpen bij een reparatie van iemand anders.",
            ),
          ),
          en: richText(
            heading("What is a Repair Café?"),
            paragraph(
              "Repair Cafés are free gatherings that revolve around repairing (together). At the location where the Repair Café is held, tools and materials are available to carry out all kinds of repairs. On clothing, furniture, electrical appliances, bicycles, toys, etc. Expert volunteers are also present, with repair knowledge and skills in a variety of areas.",
            ),
            paragraph(
              "Visitors bring broken items from home. At the Repair Café, they get to work with the experts. In this way, there is always something to learn. Those who have nothing to repair, take a cup of coffee or tea. Or will help with someone else's repair.",
            ),
          ),
        },
      },
      {
        blockType: "video",
        link: {
          nl: "https://www.youtube.com/watch?v=xPXX7aFAVdY",
          en: "https://www.youtube.com/watch?v=gVjU1ydAUlQ",
        },
        title: {
          nl: "Video Repair Café in de praktijk",
          en: "Video Repair Café in practice",
        },
      },
      {
        blockType: "text",
        text: {
          nl: richText(
            paragraph(
              "Wereldwijd zijn er meer dan 3500 Repair Cafés. Het eerste Repair Café organiseerde Martine Postma op 18 oktober 2009 in Amsterdam-West. Op de ",
              link(
                "internationale Repair Café-website",
                "https://www.repaircafe.org/",
              ),
              " lees je meer over de achtergrond en vind je alle Repair Cafés.",
            ),
          ),
          en: richText(
            paragraph(
              "Worldwide, there are more than 3500 Repair Cafés. The first Repair Café was organized by Martine Postma on October 18, 2009 in Amsterdam-West. On the ",
              link(
                "international Repair Café website",
                "https://www.repaircafe.org/",
              ),
              " you can read more about the background and find all Repair Cafés.",
            ),
          ),
        },
      },
      {
        blockType: "faq",
        items: [
          {
            question: { nl: "Moet ik mij aanmelden?", en: "Should I sign up?" },
            answer: {
              nl: richText(
                paragraph(
                  "Je kunt gedurende de openingstijd van een Repair Café gewoon binnenlopen met je kapotte spullen, zonder afspraak. Sommige Repair Cafés werken met inschrijfformulieren. Als dat het geval is, zal de gastvrouw of -heer je die aanreiken en uitleg geven.",
                ),
                paragraph(
                  "Soms is het flink druk. Ze proberen de wachttijd aanvaardbaar te houden. Daarom kun je vaak maar één ding tegelijk laten repareren. Daarna kun je weer achteraan sluiten voor een eventueel volgend item.",
                ),
              ),
              en: richText(
                paragraph(
                  "You can simply walk in during the opening hours of a Repair Café with your broken things, without an appointment. Some Repair Cafés work with registration forms. If so, the hostess or host will hand them to you and explain them to you.",
                ),
                paragraph(
                  "Sometimes it is quite busy. They will try to keep the waiting time acceptable. That's why you can often only have one thing repaired at a time. Then you can rejoin the back of the line for the next item.",
                ),
              ),
            },
          },
          {
            question: { nl: "Kosten?", en: "What are the costs?" },
            answer: {
              nl: richText(
                paragraph(
                  "De toegang tot de Repair Cafés (inclusief de hulp bij reparaties) is gratis, maar een vrijwillige bijdrage wordt zeer op prijs gesteld. Kosten maak je dus alleen voor vervangende onderdelen (als die nodig zijn). Het kan zijn dat een Repair Café wat vraagt voor een kopje koffie of glaasje fris.",
                ),
              ),
              en: richText(
                paragraph(
                  "Admission to the Repair Cafés, including help with repairs, is free. But a voluntary contribution is greatly appreciated. Costs are incurred only for replacement parts (if needed). A Repair Café may charge something for a cup of coffee or glass of soda.",
                ),
              ),
            },
          },
          {
            question: {
              nl: "Reparatie achterlaten?",
              en: "Leaving my repair behind?",
            },
            answer: {
              nl: richText(
                paragraph(
                  "Je kan je reparatie niet achterlaten, het idee is om samen met een vrijwilliger aan de slag te gaan. Schroom niet zelf de handen uit de mouwen te steken. Schroeven losdraaien of een zoom tornen bijvoorbeeld, kan vrijwel iedereen. Veel mensen kunnen online wat onderzoek doen. Als je wilt kun je ook de reparatie zelf uitvoeren, onder begeleiding van de reparateur.",
                ),
              ),
              en: richText(
                paragraph(
                  "You cannot leave your repair behind, the idea is to work together with a volunteer. Do not hesitate to roll up your sleeves yourself. Loosening screws or undoing a seam, for example, is something almost anyone can do. Many people can do some research online. If you want, you can also carry out the repair yourself, with guidance from the repair person.",
                ),
              ),
            },
          },
          {
            question: {
              nl: "Komen jullie aan huis?",
              en: "Do you make home visits?",
            },
            answer: {
              nl: richText(
                paragraph(
                  "In principe niet. Het Repair Café is geen klussendienst, maar een ontmoetingsplaats waar mensen gezamenlijk hun spullen kunnen repareren. Wel kun je, tijdens een bezoek aan een Repair Café in jouw buurt, contact leggen met een van de aanwezige reparateurs en je vraag stellen. Wie weet vindt iemand het leuk om je te helpen.",
                ),
              ),
              en: richText(
                paragraph(
                  "In principle, no. The Repair Café is not a handyman service, but a meeting place where people can repair their things together. However, when visiting a Repair Café in your neighborhood, you can contact one of the repairers present and ask your question. Who knows someone might like to help you.",
                ),
              ),
            },
          },
          {
            question: { nl: "Garantie?", en: "Warranty?" },
            answer: {
              nl: richText(
                paragraph(
                  "Repair Cafés geven geen garantie. Veel reparaties lukken. Maar helaas komt het ook wel voor dat een poging mislukt. Of een reparatie lijkt aanvankelijk geslaagd, maar het betreffende voorwerp blijkt na thuiskomst toch niet in orde te zijn.",
                ),
              ),
              en: richText(
                paragraph(
                  "Repair Cafés do not give a warranty . Many repairs succeed. But unfortunately it also happens that an attempt fails. Or a repair seems successful at first, but the item turns out to be defective after returning home.",
                ),
              ),
            },
          },
          {
            question: { nl: "Aansprakelijkheid?", en: "Liability?" },
            answer: {
              nl: richText(
                paragraph(
                  "Noch de organisatoren, noch de vrijwilligers van een Repair Café zijn aansprakelijk voor schade als gevolg van verstrekte reparatie adviezen of -instructies, voor schade aan de ter reparatie aangeboden voorwerpen, voor gevolgschade of voor andere schade die het gevolg is van activiteiten in het Repair Café. Je biedt je spullen dus op eigen risico ter reparatie aan.",
                ),
              ),
              en: richText(
                paragraph(
                  "Neither the organizers nor the volunteers of a Repair Café are liable for damage resulting from repair advice or instructions given, for damage to the items offered for repair, for consequential damage or for other damage resulting from activities at the Repair Café. You therefore offer your items for repair at your own risk.",
                ),
              ),
            },
          },
          {
            question: {
              nl: "Word ik altijd geholpen?",
              en: "Will I always be helped?",
            },
            answer: {
              nl: richText(
                paragraph(
                  "Bijna altijd, maar soms kan het erg druk zijn bij een Repair Café en kan het gebeuren dat je niet aan de beurt komt. Reparateurs hebben ook het recht reparatie van bepaalde spullen te weigeren, bijvoorbeeld omdat ze inschatten dat de reparatie te ingewikkeld gaat worden.",
                ),
              ),
              en: richText(
                paragraph(
                  "Almost always, but sometimes it can be very busy at a Repair Café and it can happen that you don't get your turn. Repairers also have the right to refuse repair of certain items, for example because they estimate that the repair is going to be too complicated.",
                ),
              ),
            },
          },
          {
            question: {
              nl: "Wat laten mensen repareren?",
              en: "What kinds of things do people get repaired?",
            },
            answer: {
              nl: richText(
                paragraph(
                  "Heel veel verschillende dingen, maar het meeste komen koffieapparaten en stofzuigers langs. Voor meer statistieken zie de ",
                  link(
                    "Repair Monitor",
                    "https://dashboard.repairmonitor.org/?language=nl",
                  ),
                  " en de ",
                  link("Open Repair Alliance", "https://openrepair.org/"),
                  ".",
                ),
              ),
              en: richText(
                paragraph(
                  "All sorts of things, but coffee makers and vacuum cleaners are the most common. For more statistics, see the ",
                  link(
                    "Repair Monitor",
                    "https://dashboard.repairmonitor.org/?language=en",
                  ),
                  " and the ",
                  link("Open Repair Alliance", "https://openrepair.org/"),
                  ".",
                ),
              ),
            },
          },
          {
            question: {
              nl: "Kan ik mijn apparaat doneren?",
              en: "Can I donate my appliance?",
            },
            answer: {
              nl: richText(
                paragraph(
                  "Repair Cafés kunnen helpen bij de reparatie, maar je zult het apparaat daarna zelf naar iets als een kringloopwinkel moeten brengen.",
                ),
              ),
              en: richText(
                paragraph(
                  "Repair Cafés can help with repairs, but you'll have to take the appliance to a place like a thrift store yourself afterward.",
                ),
              ),
            },
          },
          {
            question: {
              nl: "Vrijwilliger worden?",
              en: "Can I become a volunteer?",
            },
            answer: {
              nl: richText(
                paragraph(
                  "Kun je iets heel goed en wil je dit graag aan een ander leren? Denk aan de reparatie van lampen, het fiksen van een gat in een spijkerbroek of ben je expert op het gebied van een specifiek apparaat? Misschien wil je zelf leren repareren onder begeleiding van een ervaren reparateur? Of misschien wil je helpen met mensen verwelkomen met koffie, thee en lekkers en helpen als gastvrouw/heer?",
                ),
                paragraph(
                  "Neem in dat geval contact op met een specifiek Repair Cafe.",
                ),
              ),
              en: richText(
                paragraph(
                  "Can you do something really well and would like to teach it to someone else? For example repairing lamps, fixing holes in a pair of jeans or are you an expert on a specific appliance? Perhaps you would like to learn how to repair yourself under the guidance of an experienced repairer? Or maybe you want to help welcome people with coffee, tea and treats and help as a hostess/host?",
                ),
                paragraph("In that case, contact a specific Repair Cafe."),
              ),
            },
          },
          {
            question: {
              nl: "Zelf een Repair Café starten?",
              en: "Want to start your own Repair Café?",
            },
            answer: {
              nl: richText(
                paragraph(
                  "Heb je een leuke plek gevonden voor een Repair Café en wil je er zelf één starten? Het belangrijkste is een goede kar trekker. Niet per se iemand die repareert, maar iemand die de plek, de mensen en beetje promotie organiseert. Stuur ons een E-mail, we kunnen je mogelijk op weg helpen met wat advies en wat reparateurs die de eerste paar keer mee doen. We raden ook aan het ",
                  link(
                    "Repair Café startpakket",
                    "https://www.repaircafe.org/meedoen/starten/",
                  ),
                  " te bestellen.",
                ),
              ),
              en: richText(
                paragraph(
                  "Have you found a nice location for a Repair Café and want to start one yourself? The most important thing is to have a good leader. Not necessarily someone who can repair things, but someone who can organize the location, the people, and a bit of promotion. Send us an email, and we may be able to help you get started with some advice and a few repairers to help out the first few times. We also recommend ordering the ",
                  link(
                    "Repair Café starter kit",
                    "https://www.repaircafe.org/meedoen/starten/",
                  ),
                  ".",
                ),
              ),
            },
          },
          {
            question: {
              nl: "Repair Café bij jou evenement?",
              en: "Repair Café at your event?",
            },
            answer: {
              nl: richText(
                paragraph(
                  "Organiseer je een evenement waar een pop-up Repair Café een toevoeging aan zou zijn? Stuur ons en lokale Repair Cafés een E-mail, mogelijk kunnen we reparateurs vinden. Zo staan we ook regelmatig op het Ruilfestival en het Sprouts filmfestival.",
                ),
              ),
              en: richText(
                paragraph(
                  "Are you organizing an event where a pop-up Repair Café would be a great addition? Send us and local Repair Cafés an email, and we may be able to find repairers. We are also regular participants at the Ruilfestival and the Sprouts film festival.",
                ),
              ),
            },
          },
        ],
      },
    ],
  },
];

/** Only one language of something that has texts in both, like Payload does. */
export function pickLocale(value: unknown, locale: "nl" | "en"): unknown {
  if (Array.isArray(value))
    return value.map((item) => pickLocale(item, locale));
  if (!value || typeof value !== "object") return value;
  if ("nl" in value && "en" in value) return value[locale];
  return Object.fromEntries(
    Object.entries(value).map(([name, item]) => [
      name,
      pickLocale(item, locale),
    ]),
  );
}
