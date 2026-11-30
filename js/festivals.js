'use strict';
/* ============ Festivals: a calendar of the festivals worth submitting to, eligibility for your film, deadlines, fees and a submission tracker ============ */
SEEDS.push(s => { s.subs = []; s.festEdits = {}; s.festCustom = []; s.festProfile = {}; });
PATCHES.push(s => { s.subs = s.subs || []; s.festEdits = s.festEdits || {}; s.festCustom = s.festCustom || []; s.festProfile = s.festProfile || {}; });
Object.assign(TYPE, { subs: 'Submission', festCustom: 'Festival' });

/* Name|City|Country|tier|categories|premiere|festival|opens|early|regular|late|short fee USD|feature fee USD|site|flags
   tier 1 top, 2 major, 3 strong, 4 emerging. Categories F feature S short D documentary A animation St student G genre X experimental M music video V immersive K kids.
   Premiere W world, I international, C country, N none asked. Dates MM-DD, the usual pattern of recent editions. Fees: lo-hi in USD, 0 free, ? not published, - not accepted.
   Flags: A FIAPF competitive, OQS/OQA/OQD Oscar qualifying short live action/animation/documentary, BAFTA, STU students only, FIRST first or second features, IN India focus, SA South Asia, LGBT, WMN women, GENRE, KIDS, BI biennial */
const FEST_RAW = `Cannes Film Festival|Cannes|FR|1|F S St|W|05-13|10-01||01-31|03-02|?|?|festival-cannes.com|A
Cannes Critics' Week|Cannes|FR|1|F S|W|05-14|11-01||01-20|02-27|?|?|semainedelacritique.com|FIRST
Directors' Fortnight|Cannes|FR|1|F S|W|05-14|11-01||01-31|02-28|?|?|quinzaine-cinema.org|
La Cinef (Cannes)|Cannes|FR|1|S St|W|05-13|10-01||02-20|03-01|0|-|festival-cannes.com|STU
Berlinale|Berlin|DE|1|F S D A K|W|02-12|07-01||09-30|11-01|?|?|berlinale.de|A OQS
Venice Film Festival|Venice|IT|1|F S V|W|08-27|02-01|04-15|05-15|06-05|?|?|labiennale.org/en/cinema|A OQS
Locarno Film Festival|Locarno|CH|1|F S|W|08-06|01-15|03-15|04-15|04-30|?|?|locarnofestival.ch|A OQS
Karlovy Vary|Karlovy Vary|CZ|1|F D|I|07-03|12-01||02-28|03-31|-|?|kviff.com|A
San Sebastián|San Sebastián|ES|1|F|I|09-18|02-01||05-31|06-30|-|?|sansebastianfestival.com|A
IFFR Rotterdam|Rotterdam|NL|1|F S X|I|01-29|06-01|08-15|09-15|10-01|?|?|iffr.com|
Sundance Film Festival|Park City (Boulder from 2027)|US|1|F S D A X V|W|01-22|07-15|08-04|08-25|09-15|50-95|85-130|sundance.org|OQS OQA OQD
Toronto TIFF|Toronto|CA|1|F S D|W|09-10|02-15|04-15|05-15|06-01|50-75|95-150|tiff.net|OQS
Telluride Film Festival|Telluride|US|1|F S D|W|08-29|02-01|04-01|05-01|06-01|55-80|80-130|telluridefilmfestival.org|
SXSW Film & TV|Austin|US|1|F S D A M X V|W|03-12|07-15|08-15|09-15|10-15|45-80|65-110|sxsw.com/festivals/film|OQS OQA
Tribeca Festival|New York|US|1|F S D A V|W|06-04|08-01|09-15|10-15|11-15|40-90|65-130|tribecafilm.com|OQS OQA
New York Film Festival|New York|US|1|F S X|C|09-26|03-01||06-01|06-15|30|60|filmlinc.org/nyff|
BFI London Film Festival|London|GB|1|F S D A X|C|10-08|03-01|05-15|06-15|06-30|20-40|60-110|bfi.org.uk/london-film-festival|BAFTA
Busan BIFF|Busan|KR|1|F S D A|I|09-17|03-01||06-30|07-20|0|0|biff.kr|
Tokyo IFF|Tokyo|JP|1|F|I|10-27|03-01||06-30|07-15|-|0|tiff-jp.net|A
Shanghai IFF|Shanghai|CN|1|F A D S|I|06-12|11-01||02-15|03-01|0|0|siff.com|A
Red Sea IFF|Jeddah|SA|1|F S D|C|12-04|05-01||08-15|09-01|0|0|redseafilmfest.com|
Clermont-Ferrand Short Film|Clermont-Ferrand|FR|1|S A X St|N|01-30|05-01||07-31|09-15|0|-|clermont-filmfest.org|OQS OQA
Annecy Animation|Annecy|FR|1|F S A St M|I|06-08|09-15||12-15|01-15|0|0|annecyfestival.com|OQA
IDFA|Amsterdam|NL|1|D V S|I|11-13|04-01|05-31|06-30|08-01|30-50|80-150|idfa.nl|OQD
Visions du Réel|Nyon|CH|1|D S|I|04-10|08-01|09-30|10-31|11-15|20-40|40-90|visionsdureel.ch|OQD
CPH:DOX|Copenhagen|DK|1|D V|I|03-18|07-01|09-01|10-15|11-01|30|60-80|cphdox.dk|
Hot Docs|Toronto|CA|1|D|C|04-23|08-01|09-15|10-31|11-30|40-60|60-100|hotdocs.ca|OQD
Sarajevo Film Festival|Sarajevo|BA|2|F S D|C|08-15|12-01||03-31|05-01|0|0|sff.ba|
Tallinn Black Nights|Tallinn|EE|2|F S A|I|11-13|04-01|07-01|08-15|09-01|?|?|poff.ee|A
Thessaloniki IFF|Thessaloniki|GR|2|F|I|11-01|04-01||07-15|08-01|-|0|filmfestival.gr|
Thessaloniki Documentary|Thessaloniki|GR|2|D|C|03-05|09-01||11-15|12-01|0|0|filmfestival.gr|
Edinburgh IFF|Edinburgh|GB|2|F S D A|C|08-14|01-15||03-31|04-30|20-30|40-60|edfilmfest.org|BAFTA
Sheffield DocFest|Sheffield|GB|2|D V|C|06-10|10-01|11-30|01-15|01-31|20-40|50-90|sheffdocfest.com|BAFTA OQD
Encounters Bristol|Bristol|GB|2|S A|C|09-23|01-15|03-15|04-15|05-01|10-25|-|encounters.film|BAFTA OQS OQA
Cinéma du Réel|Paris|FR|2|D|I|03-20|08-01||10-31|11-15|0|0|cinemadureel.org|
FID Marseille|Marseille|FR|2|F D X S|I|07-07|11-15||02-15|03-01|?|?|fidmarseille.org|
Göteborg Film Festival|Gothenburg|SE|2|F S D|C|01-23|06-01||09-15|10-01|0|0|goteborgfilmfestival.se|
Oberhausen Short Film Festival|Oberhausen|DE|2|S X M|C|04-30|08-01||11-30|12-15|0|-|kurzfilmtage.de|OQS
DOK Leipzig|Leipzig|DE|2|D A|C|10-27|02-01|05-15|06-15|07-01|20-30|30-60|dok-leipzig.de|OQD OQA
Tampere Film Festival|Tampere|FI|2|S A D X|N|03-04|07-01||10-31|11-15|10-20|-|tamperefilmfestival.fi|OQS OQA
Krakow Film Festival|Kraków|PL|2|S D A M|C|05-31|11-01||01-31|02-15|20-30|30-50|krakowfilmfestival.pl|OQS OQD OQA
Viennale|Vienna|AT|2|F D S|C|10-16|04-01||07-01|07-15|0|0|viennale.at|
Sitges Fantastic|Sitges|ES|2|F S G A|C|10-09|02-01|04-15|05-31|06-15|20-30|40-60|sitgesfilmfestival.com|GENRE
Valladolid Seminci|Valladolid|ES|2|F S D|C|10-24|03-01||06-30|07-15|0|0|seminci.es|
Warsaw Film Festival|Warsaw|PL|2|F S D|I|10-10|03-01||06-15|07-01|0|0|wff.pl|A
Cairo IFF|Cairo|EG|2|F S|I|11-13|04-01||08-15|09-01|0|0|ciff.org.eg|A
Marrakech IFF|Marrakech|MA|2|F|I|11-28|05-01||08-15|09-01|-|0|marrakech-festival.com|FIRST
New Directors/New Films|New York|US|2|F S|C|04-01|08-15||11-01|11-15|25|50|filmlinc.org|FIRST
Slamdance|Los Angeles|US|2|F S D A X|W|02-15|05-01|07-15|09-01|10-01|30-70|60-100|slamdance.com|OQS OQA FIRST
AFI Fest|Los Angeles|US|2|F S|C|10-22|03-15|04-30|06-01|07-01|30-55|65-90|fest.afi.com|OQS OQA
Palm Springs ShortFest|Palm Springs|US|2|S A D|C|06-17|10-15|12-15|02-15|03-15|40-70|-|psfilmfest.org|OQS OQA OQD
Full Frame Documentary|Durham|US|2|D|C|04-02|07-01|08-15|09-15|10-15|25-45|50-75|fullframefest.org|OQD
True/False|Columbia|US|2|D|N|03-05|07-01|08-15|09-15|10-01|25-40|40-60|truefalse.org|
DOC NYC|New York|US|2|D|C|11-12|03-01|05-15|06-15|07-15|35-60|50-90|docnyc.net|OQD
Ann Arbor Film Festival|Ann Arbor|US|2|S X A D|N|03-24|07-01|08-31|10-31|11-15|30-50|50-70|aafilmfest.org|OQS OQA
San Francisco IFF|San Francisco|US|2|F S D A|C|04-23|07-15|09-01|10-15|11-15|35-55|55-85|sffilm.org|OQS OQA OQD
Chicago IFF|Chicago|US|2|F S D A|C|10-15|03-01|04-30|06-01|07-01|35-55|55-80|chicagofilmfestival.com|OQS OQA
Outfest Los Angeles|Los Angeles|US|2|F S D|C|07-10|12-01|01-31|03-01|03-31|30-50|50-75|outfest.org|LGBT OQS
Frameline|San Francisco|US|2|F S D|C|06-12|10-01|12-01|01-15|02-01|25-45|40-65|frameline.org|LGBT
Fantastic Fest|Austin|US|2|F S G|C|09-18|02-01|04-15|05-31|06-30|30-50|50-75|fantasticfest.com|GENRE
Fantasia|Montréal|CA|2|F S G A|C|07-16|01-15|03-15|04-15|05-15|25-40|40-65|fantasiafestival.com|GENRE
Vancouver IFF|Vancouver|CA|2|F S D|C|10-01|03-01|05-01|06-01|06-30|30-45|50-70|viff.org|
Ottawa International Animation|Ottawa|CA|2|F S A St|C|09-24|02-01||05-01|05-31|0-30|30-60|animationfestival.ca|OQA
Morelia IFF|Morelia|MX|2|F S D|C|10-17|03-01||06-15|07-01|0|0|moreliafilmfest.com|
Guadalajara FICG|Guadalajara|MX|2|F S D A|C|06-06|10-01||01-15|02-01|0|0|ficg.mx|OQS
BAFICI|Buenos Aires|AR|2|F S D|C|04-16|09-01||12-01|12-15|0|0|festivales.buenosaires.gob.ar|
Mar del Plata IFF|Mar del Plata|AR|2|F S|C|11-06|04-01||07-15|08-01|0|0|mardelplatafilmfest.com|A
São Paulo Mostra|São Paulo|BR|2|F D|C|10-16|04-01||07-15|08-01|-|0|mostra.org|
Hong Kong IFF|Hong Kong|HK|2|F S D|C|03-27|08-01||10-31|11-15|0|0|hkiff.org.hk|
Jeonju IFF|Jeonju|KR|2|F S D|C|04-29|10-01||01-15|01-31|0|0|jeonjufest.kr|
Yamagata Documentary|Yamagata|JP|2|D|C|10-05|11-01||03-15|04-01|-|0|yidff.jp|BI
Golden Horse|Taipei|TW|2|F S D A|C|11-06|04-01||06-30|07-15|0|0|goldenhorse.org.tw|
Singapore IFF|Singapore|SG|2|F S|C|11-27|04-01||07-31|08-15|0|0|sgiff.com|
Bucheon BIFAN|Bucheon|KR|2|F S G|C|07-03|01-15||03-31|04-15|0|0|bifan.kr|GENRE
Short Shorts Film Festival & Asia|Tokyo|JP|2|S A|C|06-01|10-01||12-31|01-31|0|-|shortshorts.org|OQS
IFFI Goa|Goa|IN|2|F|I|11-20|05-01||08-31|09-15|-|0|iffigoa.org|A IN
MAMI Mumbai Film Festival|Mumbai|IN|2|F S D|C|10-24|04-01|06-15|07-31|08-15|0-20|0-40|mumbaifilmfestival.com|IN SA
IFFK Kerala|Thiruvananthapuram|IN|2|F|C|12-12|07-01||08-31|09-15|-|25-60|iffk.in|IN
Sydney Film Festival|Sydney|AU|2|F S D A|C|06-04|10-15|12-15|02-15|03-01|30-45|50-75|sff.org.au|OQS OQA
Melbourne IFF|Melbourne|AU|2|F S D A|C|08-06|11-15|01-31|03-01|03-15|30-45|50-75|miff.com.au|OQS OQA
Flickerfest|Sydney|AU|2|S A D|C|01-16|07-01|08-31|09-30|10-15|25-40|-|flickerfest.com.au|OQS OQA BAFTA
Durban IFF|Durban|ZA|2|F S D A|C|07-17|01-15||03-31|04-15|0|0|durbanfilmfest.co.za|OQS
FESPACO|Ouagadougou|BF|2|F S D A|C|02-22|05-01||10-31|11-15|0|0|fespaco.bf|BI
Carthage JCC|Tunis|TN|2|F S D|C|12-13|05-01||08-15|09-01|0|0|jcctunisie.org|
Student Academy Awards|Los Angeles|US|2|S A D St|N|10-15|01-15||03-01|04-01|0|-|oscars.org/saa|STU
Aesthetica Short Film Festival|York|GB|3|S A D X M|N|11-04|01-15|03-01|05-01|05-31|15-30|-|asff.co.uk|BAFTA
London Short Film Festival|London|GB|3|S A X|C|01-23|06-01|07-15|08-31|09-15|10-20|-|shortfilms.org.uk|BAFTA
Glasgow Film Festival|Glasgow|GB|3|F|C|02-26|08-01||10-31|11-15|-|30|glasgowfilm.org|
Raindance|London|GB|3|F S D M V|C|10-22|01-15|03-31|05-31|06-30|30-60|60-100|raindance.org|BAFTA
Cork International|Cork|IE|3|F S D A|C|11-06|02-01|04-15|06-01|06-30|15-25|30-45|corkfilmfest.org|OQS
Galway Film Fleadh|Galway|IE|3|F S D A|C|07-07|12-01||03-01|03-31|15-25|30|galwayfilmfleadh.com|OQS
Leeds IFF|Leeds|GB|3|F S A|C|11-05|02-01|04-30|06-30|07-31|10-20|30-50|leedsfilm.com|BAFTA OQS
BFI Flare|London|GB|3|F S D|C|03-18|08-01||10-31|11-15|10-20|30-50|bfi.org.uk/flare|LGBT BAFTA
Hamburg International Short|Hamburg|DE|3|S X A|C|06-03|10-01||12-15|01-07|0|-|shortfilm.com|
Interfilm Berlin|Berlin|DE|3|S A|N|11-17|01-15||05-15|06-01|0-10|-|interfilm.de|
Max Ophüls Preis|Saarbrücken|DE|3|F S D|C|01-19|06-01||10-01|10-15|0|0|ffmop.de|FIRST
Mannheim-Heidelberg IFF|Mannheim|DE|3|F|C|11-13|04-01||08-15|09-01|-|0|iffmh.de|FIRST
Vienna Shorts|Vienna|AT|3|S A M X|N|05-27|10-01||01-31|02-15|10-20|-|viennashorts.com|OQS
NIFFF Neuchâtel|Neuchâtel|CH|3|F S G|C|07-03|01-15||03-31|04-15|0-15|20|nifff.ch|GENRE
Molodist Kyiv|Kyiv|UA|3|F S St A|C|10-25|04-01||07-15|08-01|0|0|molodist.com|FIRST
Zagreb Film Festival|Zagreb|HR|3|F S D|C|11-10|04-01||07-15|08-15|0|0|zff.hr|FIRST
Motovun Film Festival|Motovun|HR|3|F|C|07-28|01-01||04-01|04-30|-|0|motovunfilmfestival.com|
Transilvania IFF|Cluj-Napoca|RO|3|F S|C|06-12|11-01||02-15|03-01|0|0|tiff.ro|FIRST
Cinekid|Amsterdam|NL|3|F S K A V|C|10-11|03-01||05-31|06-15|0|0|cinekid.nl|KIDS
Zlín Film Festival|Zlín|CZ|3|F S K A|C|05-29|10-01||01-31|02-15|0|0|zlinfest.cz|KIDS
Ji.hlava Documentary|Jihlava|CZ|3|D X|C|10-24|03-01||06-15|07-01|0|0|ji-hlava.com|
Les Arcs Film Festival|Bourg-Saint-Maurice|FR|3|F|C|12-13|05-01||08-31|09-15|-|0|lesarcs-filmfest.com|
Premiers Plans Angers|Angers|FR|3|F S St|C|01-16|07-01||09-30|10-15|0|0|premiersplans.org|FIRST
Créteil Films de Femmes|Créteil|FR|3|F S D|C|03-28|09-01||11-30|12-15|0|0|filmsdefemmes.com|WMN
Brest European Short|Brest|FR|3|S|C|11-11|03-01||06-15|06-30|0|-|filmcourt.fr|OQS
Vila do Conde Curtas|Vila do Conde|PT|3|S A X M|C|07-12|11-01||02-15|03-01|0|-|curtas.pt|OQS
Uppsala Short Film Festival|Uppsala|SE|3|S A X|C|10-20|02-01||05-15|05-31|0-10|-|shortfilmfestival.com|OQS
Leuven Short Film Festival|Leuven|BE|3|S A|C|12-01|04-01||07-15|08-15|0-10|-|kortfilmfestival.be|OQS
Drama Short Film Festival|Drama|GR|3|S A D|C|09-15|02-01||05-15|05-31|0-10|-|dramafilmfestival.gr|OQS
ZINEBI Bilbao|Bilbao|ES|3|S D A|C|11-14|04-01||07-15|07-31|0|-|zinebi.eus|OQS
Huesca Film Festival|Huesca|ES|3|S|C|06-12|11-01||02-28|03-15|0|-|huesca-filmfestival.com|OQS
Go Short Nijmegen|Nijmegen|NL|3|S A X|C|04-02|09-01||11-15|12-01|0-15|-|goshort.nl|OQS
Winterthur Kurzfilmtage|Winterthur|CH|3|S A X|C|11-04|03-01||06-15|06-30|0-10|-|kurzfilmtage.ch|OQS
Sehsüchte Student Festival|Potsdam|DE|3|S F St|N|04-23|10-01||12-15|01-15|0|0|sehsuechte.de|STU
FEST Espinho|Espinho|PT|3|S F St|N|06-22|11-01|01-31|03-31|04-30|10-20|20-30|fest.pt|
Fantasporto|Porto|PT|3|F S G|C|02-27|07-01||10-31|11-30|0-20|20-40|fantasporto.com|GENRE
BIFFF Brussels|Brussels|BE|3|F S G|C|04-08|10-01||12-31|01-15|0-15|15-30|bifff.net|GENRE
Palm Springs IFF|Palm Springs|US|3|F D|C|01-02|05-01||08-15|09-15|-|65-90|psfilmfest.org|
Big Sky Documentary|Missoula|US|3|D|N|02-20|05-01|07-15|09-01|10-01|25-40|40-60|bigskyfilmfest.org|OQD
Hot Springs Documentary|Hot Springs|US|3|D|N|10-11|01-01|03-01|05-01|06-01|25-40|40-60|hsdfi.org|OQD
Camden IFF|Camden|US|3|D|N|09-18|01-15|04-01|05-15|06-15|30-45|45-65|camdenfilmfest.org|
Austin Film Festival|Austin|US|3|F S A D|N|10-23|02-01|04-15|05-15|06-15|40-60|55-75|austinfilmfestival.com|OQS OQA
Heartland International|Indianapolis|US|3|F S D A|C|10-09|01-15|03-15|05-01|06-01|35-55|55-80|heartlandfilm.org|OQS OQA OQD
Florida Film Festival|Orlando|US|3|F S D A|C|04-10|08-01|09-15|11-01|12-01|35-55|50-75|floridafilmfestival.com|OQS OQA
Cleveland IFF|Cleveland|US|3|F S D|C|03-25|07-01|08-15|10-01|11-01|35-55|55-80|clevelandfilm.org|OQS
Atlanta Film Festival|Atlanta|US|3|F S D A M|N|04-24|07-01|09-15|11-15|12-15|35-55|55-80|atlantafilmfestival.com|OQS OQA
Nashville Film Festival|Nashville|US|3|F S D A M|N|09-25|01-01|03-15|05-15|06-15|35-55|55-75|nashvillefilmfestival.org|OQS OQA
Seattle IFF|Seattle|US|3|F S D A|C|05-08|09-01|10-31|12-15|01-15|30-55|55-80|siff.net|OQS OQA
Philadelphia Film Festival|Philadelphia|US|3|F S D|N|10-16|03-01|05-15|06-30|07-31|30-50|50-70|filmadelphia.org|
Woodstock Film Festival|Woodstock|US|3|F S D A|N|10-15|02-01|04-15|06-01|07-01|35-50|55-70|woodstockfilmfestival.org|OQS OQA
Hamptons IFF|East Hampton|US|3|F S D|C|10-09|03-01|05-01|06-15|07-15|35-50|50-70|hamptonsfilmfest.org|OQS
Savannah Film Festival|Savannah|US|3|F S St|N|10-25|03-01|05-15|07-01|08-01|30-45|45-65|filmfest.scad.edu|
Screamfest|Los Angeles|US|3|F S G|N|10-09|01-15|03-31|06-15|07-31|30-50|45-70|screamfestla.com|GENRE
Indy Shorts|Indianapolis|US|3|S A D|N|07-22|11-15|01-15|03-15|04-15|30-45|-|indyshorts.org|OQS OQA OQD
HollyShorts|Los Angeles|US|3|S A|N|08-07|10-01|01-15|04-01|05-15|35-60|-|hollyshorts.com|OQS OQA
LA Shorts International|Los Angeles|US|3|S A D|N|07-23|10-01|01-15|03-15|04-30|35-55|-|lashortsfest.com|OQS OQA
Rhode Island IFF|Providence|US|3|F S D A|N|08-05|01-01|03-01|05-01|05-31|30-50|45-65|film-festival.org|OQS OQA BAFTA
Cinequest|San Jose|US|3|F S D A|N|03-03|06-01|08-31|10-15|11-15|30-50|45-70|cinequest.org|OQS
Sidewalk Film Festival|Birmingham|US|3|F S D A M|N|09-22|01-15|03-15|05-15|06-15|25-40|40-55|sidewalkfest.com|OQS
BlackStar Film Festival|Philadelphia|US|3|F S D|N|08-06|01-15|03-01|04-15|05-15|20-35|30-50|blackstarfest.org|OQS
Pan African Film Festival|Los Angeles|US|3|F S D|C|02-07|07-01|08-31|10-15|11-15|30-45|45-60|paff.org|
CAAMFest|San Francisco|US|3|F S D|C|05-08|09-01||11-15|12-15|20-30|30-45|caamedia.org|
Hawaii IFF|Honolulu|US|3|F S D|C|10-16|03-01|05-01|06-15|07-15|30-45|45-65|hiff.org|
Indian Film Festival of Los Angeles|Los Angeles|US|3|F S D|C|05-01|10-01|11-15|01-15|02-01|25-35|35-55|indianfilmfestival.org|IN SA
New York Indian Film Festival|New York|US|3|F S D|C|05-08|10-01|12-01|01-31|02-15|25-35|35-50|iaac.us|IN SA
London Indian Film Festival|London|GB|3|F S D|C|06-19|12-01|02-01|03-15|03-31|15-25|25-40|londonindianfilmfestival.co.uk|SA
Indian Film Festival of Melbourne|Melbourne|AU|3|F S D|C|08-14|02-01||04-30|05-15|0-20|20-30|iffm.com.au|IN
Montréal RIDM|Montréal|CA|3|D|C|11-13|04-01||06-15|07-01|20-30|35-50|ridm.ca|
Calgary IFF|Calgary|CA|3|F S D A|C|09-18|02-01|04-01|05-15|06-15|30-45|45-65|calgaryfilm.com|OQS
Festival du nouveau cinéma|Montréal|CA|3|F S X|C|10-08|03-01||06-15|07-01|20-30|35-50|nouveaucinema.ca|
Regard Saguenay|Saguenay|CA|3|S A|C|03-18|07-01||10-15|11-01|10-20|-|festivalregard.com|OQS
imagineNATIVE|Toronto|CA|3|F S D|C|10-21|02-01||05-15|06-01|0|0|imaginenative.org|
Inside Out Toronto|Toronto|CA|3|F S D|C|05-28|10-01||01-15|01-31|0-25|25-40|insideout.ca|LGBT
Havana Film Festival|Havana|CU|3|F S D A|C|12-05|04-01||07-31|08-15|0|0|habanafilmfestival.com|
Cartagena FICCI|Cartagena|CO|3|F S D|C|03-25|08-01||11-15|12-01|0|0|ficcifestival.com|
Rio de Janeiro IFF|Rio de Janeiro|BR|3|F D|C|10-02|04-01||07-01|07-15|-|0|festivaldorio.com.br|
Jogja-NETPAC Asian Film Festival|Yogyakarta|ID|3|F S|C|12-01|06-01||09-01|09-15|0|0|jaff-filmfest.org|
QCinema|Manila|PH|3|F S|C|11-07|04-01||07-15|08-01|0|0|qcinema.ph|
El Gouna Film Festival|El Gouna|EG|3|F S D|C|10-16|04-01||07-15|08-01|0|0|elgounafilmfestival.com|
Ajyal Film Festival|Doha|QA|3|F S K|C|11-18|05-01||08-15|09-01|0|0|dohafilminstitute.com|KIDS
Kolkata IFF|Kolkata|IN|3|F S D|C|12-05|07-01||09-15|09-30|0|0|kiff.in|IN
Dharamshala IFF|Dharamshala|IN|3|F S D|N|11-06|04-01||07-31|08-31|0-15|15-30|diff.co.in|IN
Bengaluru IFF|Bengaluru|IN|3|F|C|03-01|09-01||11-30|12-15|-|0|biffes.org|IN
Chennai IFF|Chennai|IN|3|F|C|12-12|08-01||10-31|11-15|-|0|chennaifilmfest.com|IN
Mumbai International Film Festival (MIFF)|Mumbai|IN|3|D S A|C|06-15|11-01||03-15|03-31|0|0|miff.in|IN
Pune IFF|Pune|IN|3|F|C|01-15|09-01||10-31|11-15|-|0|piffindia.com|IN
Kashish Mumbai Queer|Mumbai|IN|3|F S D|N|05-21|11-01|01-01|02-15|03-01|0-10|10-20|mumbaiqueerfest.com|LGBT IN
IDSFFK Kerala|Thiruvananthapuram|IN|3|D S|C|07-26|04-01||05-31|06-15|0-15|15|idsffk.in|IN
St Kilda Film Festival|Melbourne|AU|3|S|C|06-12|11-01||02-28|03-15|20-35|-|stkildafilmfestival.com.au|OQS
Show Me Shorts|Auckland|NZ|3|S A|C|10-01|02-01|04-15|05-15|05-31|20-30|-|showmeshorts.co.nz|OQS
NZIFF|Auckland|NZ|3|F D|C|07-24|01-15||03-31|04-15|30|50|nziff.co.nz|
Encounters South African Doc|Cape Town|ZA|3|D|C|06-12|11-01||02-28|03-15|0|0|encounters.co.za|
UK Music Video Awards|London|GB|3|M|N|10-30|05-01||07-31|08-15|60-120|-|ukmva.com|
Underwire|London|GB|4|S|N|11-20|02-01||06-30|07-31|10-15|-|underwirefestival.com|WMN
Jagran Film Festival|Delhi|IN|4|F S D|N|09-15|03-01||07-15|07-31|0-20|20-40|jagranfilmfestival.com|IN
Zanzibar IFF|Zanzibar|TZ|4|F S D|N|06-26|10-01||02-28|03-31|0-15|15-30|ziff.or.tz|
Berlin Music Video Awards|Berlin|DE|4|M|N|05-28|09-01|12-01|02-15|03-15|20-40|-|berlinmva.com|
Dances With Films|Los Angeles|US|4|F S|W|06-19|10-01|12-15|02-15|03-15|35-55|55-80|danceswithfilms.com|`;

const COUNTRY = { FR: 'France', DE: 'Germany', IT: 'Italy', CH: 'Switzerland', CZ: 'Czechia', ES: 'Spain', NL: 'Netherlands', US: 'USA', CA: 'Canada', GB: 'UK', KR: 'South Korea', JP: 'Japan', CN: 'China', SA: 'Saudi Arabia', DK: 'Denmark', BA: 'Bosnia', EE: 'Estonia', GR: 'Greece', SE: 'Sweden', FI: 'Finland', PL: 'Poland', AT: 'Austria', EG: 'Egypt', MA: 'Morocco', MX: 'Mexico', AR: 'Argentina', BR: 'Brazil', HK: 'Hong Kong', TW: 'Taiwan', SG: 'Singapore', IN: 'India', AU: 'Australia', ZA: 'South Africa', BF: 'Burkina Faso', TN: 'Tunisia', IE: 'Ireland', UA: 'Ukraine', HR: 'Croatia', RO: 'Romania', PT: 'Portugal', BE: 'Belgium', CU: 'Cuba', CO: 'Colombia', ID: 'Indonesia', PH: 'Philippines', QA: 'Qatar', NZ: 'New Zealand', TZ: 'Tanzania' };
const REGION = { Europe: 'FR DE IT CH CZ ES NL GB DK BA EE GR SE FI PL AT IE UA HR RO PT BE', 'North America': 'US CA MX CU', 'Latin America': 'MX AR BR CU CO', Asia: 'KR JP CN HK TW SG IN ID PH', 'India & South Asia': 'IN', 'Middle East & Africa': 'SA EG MA ZA BF TN QA TZ', Oceania: 'AU NZ' };
const regionOf = cc => Object.keys(REGION).filter(r => REGION[r].split(' ').includes(cc));
const CATS = [['F', 'Feature'], ['S', 'Short'], ['D', 'Documentary'], ['A', 'Animation'], ['St', 'Student'], ['G', 'Genre'], ['X', 'Experimental'], ['M', 'Music video'], ['V', 'Immersive'], ['K', 'Kids']];
const TIERS = { 1: 'Top tier', 2: 'Major', 3: 'Strong', 4: 'Emerging' };
const PREM = { W: 'World premiere', I: 'International premiere', C: 'Premiere in the country', N: 'No premiere rule' };
const FLAGS = { A: 'FIAPF competitive', OQS: 'Oscar qualifying: live action short', OQA: 'Oscar qualifying: animated short', OQD: 'Oscar qualifying: documentary short', BAFTA: 'BAFTA qualifying short', STU: 'Students only', FIRST: 'First or second features', IN: 'India focus', SA: 'South Asian films', LGBT: 'LGBTQ+', WMN: 'Women filmmakers', GENRE: 'Genre / fantastic', KIDS: 'Children and youth', BI: 'Every two years' };
const FLAG_SHORT = { A: 'FIAPF', OQS: 'Oscar', OQA: 'Oscar', OQD: 'Oscar', BAFTA: 'BAFTA', STU: 'Students', FIRST: 'First films', IN: 'India', SA: 'South Asia', LGBT: 'LGBTQ+', WMN: 'Women', GENRE: 'Genre', KIDS: 'Kids' };
const slugF = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const FESTS = FEST_RAW.split('\n').map(l => { const [name, city, cc, tier, cats, prem, fest, open, early, reg, late, feeS, feeF, url, flags] = l.split('|'); return { id: slugF(name), name, city, cc, tier: +tier, cats: cats.split(' '), prem, fest, open, early, reg, late, feeS, feeF, url: 'https://' + url, flags: (flags || '').split(' ').filter(Boolean) }; });
function festAll() { return FESTS.map(f => S.festEdits[f.id] ? { ...f, ...S.festEdits[f.id], edited: true } : f).concat((S.festCustom || []).map(f => ({ tier: 4, cats: [], flags: [], prem: 'N', ...f, custom: true }))); }
const festById = id => festAll().find(f => f.id === id);

/* ---------- the date engine: works out the next cycle of each festival from its usual month and day ---------- */
const T0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const mdDate = (md, y) => { const [m, d] = md.split('-').map(Number); return new Date(y, m - 1, d); };
const dayDiff = (a, b) => Math.round((b - a) / 864e5);
function festCycle(f) {
  const t0 = T0(), last = f.late || f.reg || f.early; if (!last) return null;
  let L = mdDate(last, t0.getFullYear()); if (L < t0) L = mdDate(last, t0.getFullYear() + 1);
  const before = md => { if (!md) return null; let d = mdDate(md, L.getFullYear()); if (d > L) d = mdDate(md, L.getFullYear() - 1); return d; };
  const open = before(f.open), early = f.early && f.early !== last ? before(f.early) : null, reg = f.reg && f.reg !== last ? before(f.reg) : null;
  let fest = f.fest ? mdDate(f.fest, L.getFullYear()) : null; if (fest && fest < L) fest = mdDate(f.fest, L.getFullYear() + 1);
  const stages = [['Early', early], ['Regular', reg], [f.late ? 'Late' : 'Final', L]].filter(x => x[1]);
  const nx = stages.find(([, d]) => d >= t0);
  const notify = fest ? new Date(fest - 42 * 864e5) : null;
  return { open, early, reg, late: L, fest, notify, stages, next: nx ? { stage: nx[0], date: nx[1], days: dayDiff(t0, nx[1]) } : null, isOpen: !open || open <= t0 };
}
const fmtD = (d, y) => d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(y ? { year: 'numeric' } : {}) }) : '—';
const feeTxt = v => v == null || v === '' ? '—' : v === '?' ? 'See site' : v === '-' ? 'Not accepted' : v === '0' ? 'Free' : '$' + String(v).replace('-', '–$');
const feeFor = (f, type) => type === 'F' ? f.feeF : f.feeS;
const feeNum = v => v === '0' ? 0 : /^\d/.test(v || '') ? +String(v).split('-')[0] : null;

/* ---------- eligibility for your film ---------- */
const prof = () => Object.assign({ type: 'S', runtime: '', country: 'IN', screened: [], student: false, first: false, completed: '', doc: false, anim: false }, S.festProfile || {});
function eligible(f) {
  const p = prof(), why = [], warn = [], cats = f.cats, kind = p.type === 'F' ? 'F' : 'S';
  const catOk = cats.includes(kind) || (p.doc && cats.includes('D')) || (p.anim && cats.includes('A')) || (p.student && cats.includes('St'));
  if (!catOk) why.push(`Does not take ${kind === 'F' ? 'features' : 'shorts'}`);
  else if (feeFor(f, kind) === '-' && !(p.doc && cats.includes('D')) && !(p.anim && cats.includes('A'))) why.push(`No ${kind === 'F' ? 'feature' : 'short film'} section`);
  if (f.flags.includes('STU') && !p.student) why.push('Students only');
  if (f.flags.includes('FIRST') && kind === 'F' && !p.first) why.push('Features must be a first or second film');
  const scr = p.screened || [];
  if (f.prem === 'W' && scr.length) why.push('Needs a world premiere and your film has screened');
  if (f.prem === 'I' && scr.some(c => c !== p.country)) why.push('Needs an international premiere');
  if (f.prem === 'C' && scr.includes(f.cc)) warn.push(`Wants a premiere in ${COUNTRY[f.cc] || f.cc}`);
  if (p.runtime && kind === 'S' && +p.runtime > 40) warn.push('Most short sections stop at 40 minutes');
  const c = festCycle(f);
  if (p.completed && c && c.fest && dayDiff(new Date(p.completed), c.fest) > 550) warn.push('Film may be too old for this edition (usually 12 to 18 months)');
  if (f.prem === 'W' && !scr.length) warn.push('Hold back every public screening until they reply');
  return { ok: !why.length, why, warn };
}

/* ---------- page ---------- */
const SUB_ST = ['Shortlist', 'Preparing', 'Submitted', 'Accepted', 'Rejected', 'Withdrawn', 'Screened'];
const SUB_CLS = { Accepted: 'ok', Screened: 'ok', Rejected: 'none', Withdrawn: 'none', Submitted: 'acc' };
const fO = () => Object.assign({ tab: 'browse', q: '', cat: '', region: '', tier: '', prem: '', fee: '', when: '', flag: '', elig: true, sort: 'deadline', mine: false }, S.opts.fest || {});
const subOf = id => S.subs.find(s => s.festId === id);
function festList() {
  const o = fO(), q = o.q.trim().toLowerCase(), k = prof().type;
  const by = { deadline: (a, b) => (a.c && a.c.next ? a.c.next.date : 9e15) - (b.c && b.c.next ? b.c.next.date : 9e15), tier: (a, b) => a.f.tier - b.f.tier || by.deadline(a, b), fest: (a, b) => (a.c && a.c.fest || 9e15) - (b.c && b.c.fest || 9e15), name: (a, b) => a.f.name.localeCompare(b.f.name) };
  return festAll().map(f => ({ f, c: festCycle(f), e: eligible(f) })).filter(({ f, c, e }) => {
    if (q && !`${f.name} ${f.city} ${COUNTRY[f.cc] || ''}`.toLowerCase().includes(q)) return false;
    if (o.cat && !f.cats.includes(o.cat)) return false;
    if (o.region && !regionOf(f.cc).includes(o.region) && f.cc !== o.region) return false;
    if (o.tier && f.tier > +o.tier) return false;
    if (o.prem === 'open' && f.prem === 'W') return false;
    if (o.prem === 'none' && f.prem !== 'N') return false;
    const fee = feeNum(feeFor(f, k));
    if (o.fee === 'free' && fee !== 0) return false;
    if (o.fee === '30' && !(fee != null && fee <= 30)) return false;
    if (o.fee === '60' && !(fee != null && fee <= 60)) return false;
    if (o.when === 'open' && !(c && c.isOpen && c.next)) return false;
    if (o.when === '30' && !(c && c.next && c.next.days <= 30 && c.isOpen)) return false;
    if (o.when === '90' && !(c && c.next && c.next.days <= 90)) return false;
    if (o.flag === 'OQ' && !f.flags.some(x => /^OQ/.test(x))) return false;
    if (o.flag && o.flag !== 'OQ' && !f.flags.includes(o.flag)) return false;
    if (o.elig && !e.ok) return false;
    return true;
  }).sort(by[o.sort] || by.deadline);
}
V.festivals = {
  title: 'Festivals', icon: 'star',
  badge: () => S.subs.filter(s => ['Shortlist', 'Preparing'].includes(s.status)).map(s => festById(s.festId)).filter(f => { const c = f && festCycle(f); return c && c.next && c.isOpen && c.next.days <= 14; }).length || '',
  render() {
    const o = fO(), list = festList(), all = festAll();
    const tabs = [['browse', 'Find festivals'], ['cal', 'Calendar'], ['track', `My submissions${S.subs.length ? ' · ' + S.subs.length : ''}`], ['film', 'My film']];
    const spent = S.subs.filter(s => s.paid).reduce((a, s) => a + n(s.fee), 0), acc = S.subs.filter(s => ['Accepted', 'Screened'].includes(s.status)).length, dec = S.subs.filter(s => ['Accepted', 'Screened', 'Rejected'].includes(s.status)).length;
    const profSet = S.festProfile && S.festProfile.type;
    return `${hero('Festivals', `${all.length} festivals, ${list.length} ${o.elig ? 'open to your film' : 'shown'}.`, `Every deadline, fee and premiere rule in one place. ${S.subs.length ? `Tracking ${S.subs.length}: ${acc} accepted of ${dec} decided, $${spent} spent on fees.` : 'Tell it about your film, then shortlist and track.'}`, gbtn('Add a festival', 'fest-add', '', 'plus'))}
    <div class="seg-row">${segBar('fest-tab', o.tab, tabs)}</div>
    <p class="fe-note">${icon('clock')}<span>Dates and fees follow each festival's usual pattern and shift a little every year. Confirm on the official page before you pay, then correct the festival here so the whole team sees the real date.</span></p>
    ${!profSet && o.tab !== 'film' ? `<div class="next"><span class="nx-l"><span class="eyebrow"><i></i>Start here</span><b>Tell it about your film.</b><span class="mut">Short or feature, where it has screened, student or first film. Then every list shows only what you can enter.</span></span><button class="btn press" data-act="fest-tab" data-v="film">Set up my film <span class="dot">${icon('right')}</span></button></div>` : ''}
    ${o.tab === 'browse' ? festBrowse(list, o) : o.tab === 'cal' ? festCal(list, o) : o.tab === 'track' ? festTrack() : festFilm(prof())}`;
  },
  after() {
    const q = $('#feQ'); if (q) q.addEventListener('input', () => { const o = fO(); o.q = q.value; S.opts.fest = o; clearTimeout(q._t); q._t = setTimeout(() => { save(); const pos = q.selectionStart; render(); const q2 = $('#feQ'); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); } }, 250); });
    $$('[data-fe]').forEach(s => s.addEventListener('change', () => { const o = fO(); o[s.dataset.fe] = s.type === 'checkbox' ? s.checked : s.value; S.opts.fest = o; S.opts.festMore = 60; save(); render(); }));
    $$('[data-fp]').forEach(s => s.addEventListener('change', () => { const p = S.festProfile = S.festProfile || {}; p[s.dataset.fp] = s.type === 'checkbox' ? s.checked : s.value; if (!p.type) p.type = 'S'; save(true); render(); }));
    const add = $('#fpAdd'); if (add) add.addEventListener('change', () => { if (!add.value) return; const p = S.festProfile = S.festProfile || {}; p.screened = [...new Set([...(p.screened || []), add.value])]; if (!p.type) p.type = 'S'; save(true); render(); });
    if (S.opts.festOpen) { const id = S.opts.festOpen; S.opts.festOpen = ''; setTimeout(() => festDlg(id), 50); }
  },
};
A['fest-tab'] = b => { const o = fO(); o.tab = b.dataset.v; S.opts.fest = o; };
function festFilters(o) {
  const opt = (k, list, cur) => `<select class="sel" data-fe="${k}" data-ro="ok" aria-label="${k}">${list.map(([v, t]) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<div class="fe-filt" data-ro="ok"><div class="fe-search">${icon('search')}<input id="feQ" value="${esc(o.q)}" placeholder="Search festivals, cities, countries" autocomplete="off"></div>
    ${opt('cat', [['', 'Every category'], ...CATS], o.cat)}${opt('region', [['', 'Anywhere'], ...Object.keys(REGION).map(r => [r, r]), ...Object.entries(COUNTRY).sort((a, b) => a[1].localeCompare(b[1]))], o.region)}
    ${opt('tier', [['', 'Any level'], ['1', 'Top tier only'], ['2', 'Major and up'], ['3', 'Strong and up']], o.tier)}${opt('when', [['', 'Any deadline'], ['open', 'Open now'], ['30', 'Closing in 30 days'], ['90', 'Due in 90 days']], o.when)}
    ${opt('fee', [['', 'Any fee'], ['free', 'Free to enter'], ['30', 'Up to $30'], ['60', 'Up to $60']], o.fee)}${opt('prem', [['', 'Any premiere rule'], ['open', 'No world premiere needed'], ['none', 'No premiere rule at all']], o.prem)}
    ${opt('flag', [['', 'Any focus'], ['OQ', 'Oscar qualifying'], ['BAFTA', 'BAFTA qualifying'], ['A', 'FIAPF competitive'], ['IN', 'India focus'], ['SA', 'South Asian films'], ['FIRST', 'First features'], ['STU', 'Students'], ['LGBT', 'LGBTQ+'], ['WMN', 'Women filmmakers'], ['GENRE', 'Genre'], ['KIDS', 'Kids']], o.flag)}
    ${opt('sort', [['deadline', 'Next deadline first'], ['tier', 'Most prestigious first'], ['fest', 'Festival date'], ['name', 'A to Z']], o.sort)}
    <label class="fe-elig"><input type="checkbox" data-fe="elig" ${o.elig ? 'checked' : ''}><span>Only ones my film can enter</span></label></div>`;
}
function festCard({ f, c, e }) {
  const s = subOf(f.id), k = prof().type, nx = c && c.next, urgent = nx && c.isOpen && nx.days <= 14;
  const tags = [...new Set(f.flags.filter(x => FLAG_SHORT[x]).map(x => FLAG_SHORT[x]))];
  return `<div class="fe-card ${s ? 'tracked' : ''}" data-act="fest-open" data-id="${f.id}" role="button" tabindex="0">
    <div class="fe-top"><span class="fe-tier t${f.tier}">${TIERS[f.tier]}</span>${s ? `<span class="pill ${SUB_CLS[s.status] || 'acc'}">${s.status}</span>` : ''}</div>
    <b class="fe-name">${esc(f.name)}</b><span class="fe-where">${icon('pin')}${esc(f.city || '')}${f.cc ? ', ' + esc(COUNTRY[f.cc] || f.cc) : ''}${c && c.fest ? ` · ${fmtD(c.fest)}` : ''}</span>
    <div class="fe-dl ${urgent ? 'urgent' : ''}">${nx ? (c.isOpen ? `<span>${nx.stage} deadline</span><b>${fmtD(nx.date)}</b><i>${nx.days === 0 ? 'today' : plural(nx.days, 'day')}</i>` : `<span>Opens</span><b>${fmtD(c.open)}</b><i>in ${dayDiff(T0(), c.open)} days</i>`) : '<span>No dates yet</span>'}</div>
    <div class="fe-meta"><span>${feeTxt(feeFor(f, k))}</span><span>${PREM[f.prem]}</span></div>
    <div class="fe-tags">${f.cats.map(x => `<span>${(CATS.find(y => y[0] === x) || [, x])[1]}</span>`).join('')}${tags.map(t => `<span class="fl">${t}</span>`).join('')}</div>
    ${!e.ok ? `<div class="fe-no">${esc(e.why[0])}</div>` : ''}</div>`;
}
function festBrowse(list, o) {
  const more = S.opts.festMore || 60;
  return `${festFilters(o)}${list.length ? `<div class="fe-grid">${list.slice(0, more).map(festCard).join('')}</div>${list.length > more ? `<button class="add-block press" data-act="fest-more" data-ro="ok">Show ${Math.min(60, list.length - more)} more</button>` : ''}` : `<div class="card">${empty('No festival matches', 'Loosen a filter, or untick "Only ones my film can enter" to see why the others are closed to you.')}</div>`}`;
}
A['fest-more'] = () => { S.opts.festMore = (S.opts.festMore || 60) + 60; };
A['fest-open'] = b => { festDlg(b.dataset.id); return false; };

/* ---------- calendar: deadlines and festival dates month by month ---------- */
function festCal(list, o) {
  const t0 = T0(), m0 = new Date(t0.getFullYear(), t0.getMonth(), 1), months = [...Array(12)].map((_, i) => new Date(t0.getFullYear(), t0.getMonth() + i, 1)), ev = months.map(() => []);
  list.forEach(({ f, c }) => { if (!c) return; const add = (d, kind, lbl) => { if (!d || d < m0) return; const i = (d.getFullYear() - t0.getFullYear()) * 12 + d.getMonth() - t0.getMonth(); if (i >= 0 && i < 12) ev[i].push({ d, kind, lbl, f }); }; add(c.open, 'open', 'Opens'); add(c.early, 'early', 'Early'); add(c.reg, 'reg', 'Regular'); add(c.late, 'late', f.late ? 'Late' : 'Final'); add(c.fest, 'fest', 'Festival'); });
  return `${festFilters(o)}<div class="fe-legend"><span><i class="k-open"></i>Opens</span><span><i class="k-early"></i>Early deadline</span><span><i class="k-reg"></i>Regular</span><span><i class="k-late"></i>Last chance</span><span><i class="k-fest"></i>Festival</span><label class="fe-elig"><input type="checkbox" data-fe="mine" ${o.mine ? 'checked' : ''}><span>Only my shortlist</span></label></div>
    <div class="fe-cal">${months.map((m, i) => { const xs = ev[i].filter(x => !o.mine || subOf(x.f.id)).sort((a, b) => a.d - b.d); return `<div class="fe-mo ${i === 0 ? 'now' : ''}"><div class="fe-mh"><b>${m.toLocaleDateString('en-GB', { month: 'long' })}</b><span>${m.getFullYear()}</span><span class="hint">${xs.filter(x => !['fest', 'open'].includes(x.kind)).length} deadlines</span></div>
      ${xs.slice(0, 40).map(x => `<button class="fe-ev k-${x.kind} ${subOf(x.f.id) ? 'mine' : ''} ${x.d < t0 ? 'past' : ''}" data-act="fest-open" data-id="${x.f.id}"><b>${x.d.getDate()}</b><span>${esc(x.f.name)}</span><i>${x.lbl}</i></button>`).join('') || '<p class="hint">Nothing this month.</p>'}${xs.length > 40 ? `<p class="hint">and ${xs.length - 40} more</p>` : ''}</div>`; }).join('')}</div>`;
}

/* ---------- festival detail ---------- */
function festDlg(id) {
  const draw = () => {
    const f = festById(id); if (!f) return closeDlg();
    const c = festCycle(f), e = eligible(f), s = subOf(id), t0 = T0();
    const rows = c ? [['Submissions open', c.open], ['Early deadline', c.early], ['Regular deadline', c.reg], [f.late ? 'Late deadline' : 'Final deadline', c.late], ['Decisions (about)', c.notify], ['Festival starts', c.fest]].filter(r => r[1]) : [];
    const ffq = `https://filmfreeway.com/festivals?q=${encodeURIComponent(f.name.replace(/\(.*\)/, '').trim())}`;
    openDlg(`<h3>${esc(f.name)}</h3><div class="sub">${esc(f.city || '')}${f.cc ? ', ' + esc(COUNTRY[f.cc] || f.cc) : ''} · ${TIERS[f.tier]}${f.flags.includes('BI') ? ' · every two years' : ''}${f.edited ? ' · corrected by your team' : ''}${f.custom ? ' · added by your team' : ''}</div>
      <div class="fe-verdict ${e.ok ? 'ok' : 'no'}">${icon(e.ok ? 'check' : 'x')}<div><b>${e.ok ? 'Your film can enter' : 'Your film cannot enter'}</b>${[...e.why, ...e.warn].map(x => `<span>${esc(x)}</span>`).join('')}</div></div>
      <div class="fe-tl">${rows.map(([l, d]) => `<div class="${d < t0 ? 'past' : ''} ${c.next && +d === +c.next.date ? 'nx' : ''}"><i></i><span>${l}</span><b>${fmtD(d, true)}</b><em>${d < t0 ? 'passed' : dayDiff(t0, d) === 0 ? 'today' : plural(dayDiff(t0, d), 'day')}</em></div>`).join('')}</div>
      <div class="sv-kv" style="margin:12px 0">${[['Short fee', feeTxt(f.feeS)], ['Feature fee', feeTxt(f.feeF)], ['Premiere', PREM[f.prem] || ''], ['Takes', f.cats.map(x => (CATS.find(y => y[0] === x) || [, x])[1]).join(', ')], ...f.flags.map(x => ['Note', FLAGS[x] || x])].map(([a, b]) => `<span>${a}</span><b>${esc(b)}</b>`).join('')}</div>
      <div class="map-acts">${f.url && f.url !== 'https://' ? `<a class="btn ghost press" href="${esc(f.url)}" target="_blank" rel="noopener">${icon('open')}Official site</a>` : ''}<a class="btn ghost press" href="${ffq}" target="_blank" rel="noopener">${icon('search')}FilmFreeway</a><button class="btn ghost press" data-act="fest-edit" data-id="${id}">${icon('pen')}Correct the dates</button>
        ${s ? `<button class="btn ghost press" data-act="fest-tab-go" data-v="track">${icon('list')}In my submissions: ${s.status}</button>` : `<button class="btn press" data-act="fest-track" data-id="${id}">Add to my shortlist <span class="dot">${icon('plus')}</span></button>`}</div>`, { wide: true, rerender: draw });
  };
  draw();
}
A['fest-track'] = b => { const f = festById(b.dataset.id), c = festCycle(f), k = prof().type; if (!subOf(f.id)) S.subs.push({ id: uid(), festId: f.id, status: 'Shortlist', stage: c && c.next ? c.next.stage : '', fee: feeNum(feeFor(f, k)) || '', paid: false, submittedOn: '', notifyOn: c && c.notify ? isoLocal(c.notify) : '', notes: '' }); toast(`${f.name} is on your shortlist`); };
const isoLocal = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
A['fest-tab-go'] = b => { const o = fO(); o.tab = b.dataset.v; S.opts.fest = o; closeDlg(); return false; };
A['fest-edit'] = b => {
  const f = festById(b.dataset.id);
  const fld = (k, l, ph) => `<div class="mf"><label>${l}</label><input data-fx="${k}" value="${esc(k === 'url' ? (f.url || '').replace(/^https:\/\/$/, '') : f[k] || '')}" placeholder="${ph}"></div>`;
  openDlg(`<h3>${esc(f.name)}</h3><div class="sub">Type what the official page says this year. Dates as month-day like 08-25, fees in US dollars like 25 or 25-60.</div>
    <div class="grid2">${f.custom ? `${fld('name', 'Name', 'Festival name')}${fld('city', 'City', 'City')}${fld('cc', 'Country code', 'IN')}<div class="mf"><label>Takes</label><input data-fx="cats" value="${esc(f.cats.join(' '))}" placeholder="F S D A"></div>` : ''}${fld('open', 'Submissions open', '07-15')}${fld('early', 'Early deadline', '08-04')}${fld('reg', 'Regular deadline', '08-25')}${fld('late', 'Late deadline', '09-15')}${fld('fest', 'Festival starts', '01-22')}${fld('feeS', 'Short fee (USD)', '50-95')}${fld('feeF', 'Feature fee (USD)', '85-130')}${fld('url', 'Official page', 'https://')}</div>
    <div class="dlg-foot">${f.edited ? `<button class="link press" data-act="fest-reset" data-id="${f.id}">Go back to the usual dates</button>` : f.custom ? `<button class="link press danger" data-act="fest-rm" data-id="${f.id}">Delete this festival</button>` : '<span></span>'}<div style="display:flex;gap:8px"><button class="btn ghost press" data-act="fest-open-again" data-id="${f.id}">Cancel</button><button class="btn press" data-act="fest-save" data-id="${f.id}">Save</button></div></div>`);
  return false;
};
A['fest-save'] = b => {
  const id = b.dataset.id, vals = {}; let bad = '';
  $$('#dlgBody [data-fx]').forEach(i => { let v = i.value.trim(); const k = i.dataset.fx; if (/^(open|early|reg|late|fest)$/.test(k) && v) { const m = v.match(/^(\d{1,2})[-/.](\d{1,2})$/); if (!m) { bad = k; return; } v = `${pad(+m[1])}-${pad(+m[2])}`; } if (k === 'cats') v = v.split(/[\s,]+/).filter(Boolean); if (k === 'cc') v = v.toUpperCase(); vals[k] = v; });
  if (bad) { toast('Dates go as month-day, like 08-25'); return false; }
  if (vals.url && !/^https?:/.test(vals.url)) vals.url = 'https://' + vals.url;
  const cu = S.festCustom.find(x => x.id === id); if (cu) Object.assign(cu, vals); else S.festEdits[id] = { ...vals, checkedAt: Date.now() };
  save(true); toast('Saved for the whole team'); festDlg(id); return false;
};
A['fest-reset'] = b => { delete S.festEdits[b.dataset.id]; save(true); festDlg(b.dataset.id); return false; };
A['fest-rm'] = b => { S.festCustom = S.festCustom.filter(x => x.id !== b.dataset.id); S.subs = S.subs.filter(s => s.festId !== b.dataset.id); closeDlg(); };
A['fest-open-again'] = b => { festDlg(b.dataset.id); return false; };
A['fest-add'] = () => { const id = 'c-' + uid(); S.festCustom.push({ id, name: 'New festival', city: '', cc: '', tier: 4, cats: ['F', 'S'], prem: 'N', fest: '', open: '', early: '', reg: '', late: '', feeS: '', feeF: '', url: '', flags: [] }); save(true); A['fest-edit']({ dataset: { id } }); return false; };

/* ---------- my submissions ---------- */
function festTrack() {
  if (!S.subs.length) return `<div class="card">${empty('No festivals on your list yet', 'Open any festival and add it to your shortlist. Its deadlines show up here, on the calendar and in your reminders.', `<button class="btn press" data-act="fest-tab" data-v="browse">Find festivals <span class="dot">${icon('right')}</span></button>`)}</div>`;
  const rows = S.subs.map(s => ({ s, f: festById(s.festId) })).filter(x => x.f).map(x => ({ ...x, c: festCycle(x.f) })).sort((a, b) => (a.c && a.c.next ? a.c.next.date : 9e15) - (b.c && b.c.next ? b.c.next.date : 9e15));
  const sum = st => S.subs.filter(s => s.status === st).length, spent = S.subs.filter(s => s.paid).reduce((a, s) => a + n(s.fee), 0), planned = S.subs.filter(s => !s.paid && ['Shortlist', 'Preparing'].includes(s.status)).reduce((a, s) => a + n(s.fee), 0);
  const prem = premiereClash(rows);
  return `<div class="stats">${[['On the list', sum('Shortlist') + sum('Preparing')], ['Submitted', sum('Submitted')], ['Accepted', sum('Accepted') + sum('Screened')], ['Fees paid', '$' + spent], ['Fees to come', '$' + planned]].map(([l, v]) => `<div class="stat"><span class="sl">${l}</span><span class="sv">${v}</span></div>`).join('')}</div>
    ${prem.length ? `<div class="card fe-clash"><div class="card-head"><span class="ttl">Premiere order</span></div>${prem.map(x => `<p>${icon('x')}<span>${esc(x)}</span></p>`).join('')}</div>` : ''}
    <div class="card"><div class="card-head"><span class="ttl">Every submission</span><span class="hint">Sorted by the next deadline</span></div>
    ${rows.map(({ s, f, c }) => { const nx = c && c.next, todo = ['Shortlist', 'Preparing'].includes(s.status); return `<div class="fe-sub" data-c="subs" data-id="${s.id}"><button class="fe-sn press" data-act="fest-open" data-id="${f.id}"><b>${esc(f.name)}</b><span>${esc(f.city || '')} · festival ${c && c.fest ? fmtD(c.fest, true) : '—'}</span></button>
      <div class="fe-sd ${todo && nx && nx.days <= 7 ? 'urgent' : ''}">${todo && nx ? `<b>${fmtD(nx.date)}</b><span>${nx.stage}, ${plural(nx.days, "day")}</span>` : s.status === 'Submitted' && s.notifyOn ? `<b>${fmtD(new Date(s.notifyOn))}</b><span>decision expected</span>` : `<b>${esc(s.status)}</b><span></span>`}</div>
      ${sel('status', s.status, SUB_ST, SUB_CLS[s.status] === 'ok' ? 'ok-sel' : '', 'Status')}
      <div class="fe-sf"><span>$</span><input data-k="fee" value="${esc(s.fee)}" inputmode="decimal" aria-label="Fee"><label class="ck-l">${ck('paid', s.paid, 'Paid')}<span>Paid</span></label></div>
      <label class="fe-dt"><span>Sent</span><input type="date" data-k="submittedOn" value="${esc(s.submittedOn)}"></label><label class="fe-dt"><span>Reply by</span><input type="date" data-k="notifyOn" value="${esc(s.notifyOn)}"></label>
      ${inp('notes', s.notes, 'Category, tracking number, screener password')}
      <button class="ib sm danger press" data-act="del" title="Remove">${icon('x')}</button></div>`; }).join('')}</div>`;
}
function premiereClash(rows) {
  const out = [], shown = rows.filter(r => ['Accepted', 'Screened'].includes(r.s.status) && r.c && r.c.fest).sort((a, b) => a.c.fest - b.c.fest);
  rows.filter(r => ['Shortlist', 'Preparing', 'Submitted', 'Accepted'].includes(r.s.status) && r.c && r.c.fest).forEach(b => shown.forEach(a => { if (a === b || a.c.fest >= b.c.fest) return; if (b.f.prem === 'W') out.push(`${b.f.name} wants a world premiere, but ${a.f.name} shows the film first on ${fmtD(a.c.fest)}.`); else if (b.f.prem === 'I' && a.f.cc !== prof().country) out.push(`${b.f.name} wants an international premiere, but ${a.f.name} comes first.`); else if (b.f.prem === 'C' && a.f.cc === b.f.cc) out.push(`${b.f.name} wants a premiere in ${COUNTRY[b.f.cc]}, and ${a.f.name} shows it there first.`); }));
  const pend = rows.filter(r => r.s.status === 'Submitted' && r.f.prem === 'W');
  if (pend.length && shown.length) out.push(`Still waiting on ${pend.map(r => r.f.name).join(', ')}, which want a world premiere. Screening anywhere first can cost you those.`);
  return [...new Set(out)];
}

/* ---------- my film ---------- */
function festFilm(p) {
  const opts = (k, list) => `<select class="sel" data-fp="${k}" data-ro="ok">${list.map(([v, t]) => `<option value="${v}" ${String(p[k]) === String(v) ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const chk = (k, t) => `<label class="fe-elig"><input type="checkbox" data-fp="${k}" ${p[k] ? 'checked' : ''}><span>${t}</span></label>`;
  const scr = p.screened || [], countries = Object.entries(COUNTRY).sort((a, b) => a[1].localeCompare(b[1]));
  const best = festAll().map(f => ({ f, c: festCycle(f), e: eligible(f) })).filter(x => x.e.ok && x.c && x.c.next && x.c.isOpen).sort((a, b) => a.f.tier - b.f.tier || a.c.next.date - b.c.next.date).slice(0, 8);
  return `<div class="card" data-ro="ok"><div class="card-head"><span class="ttl">About your film</span><span class="hint">Used to check every festival's rules</span></div>
    <div class="grid2"><div class="mf"><label>Length</label>${opts('type', [['S', 'Short (40 minutes or less)'], ['F', 'Feature (over 40 minutes)']])}</div>
      <div class="mf"><label>Runtime in minutes</label><input data-fp="runtime" value="${esc(p.runtime)}" inputmode="numeric" placeholder="18"></div>
      <div class="mf"><label>Made in</label>${opts('country', countries)}</div>
      <div class="mf"><label>Finished on</label><input type="date" data-fp="completed" value="${esc(p.completed)}"></div></div>
    <div class="fe-checks">${chk('doc', 'It is a documentary')}${chk('anim', 'It is animated')}${chk('student', 'Made at a film school')}${chk('first', 'First or second feature')}</div>
    <div class="mf" style="margin-top:12px"><label>Where it has already screened in public</label><div class="tags">${scr.map(c => `<button class="tag on press" data-act="fp-scr" data-cc="${c}">${esc(COUNTRY[c] || c)} ${icon('x')}</button>`).join('') || '<span class="tag none">Nowhere yet, so every premiere is still open</span>'}
      <select class="sel" id="fpAdd" aria-label="Add a country"><option value="">Add a country…</option>${countries.filter(([c]) => !scr.includes(c)).map(([c, nm]) => `<option value="${c}">${nm}</option>`).join('')}</select></div></div></div>
    <div class="card"><div class="card-head"><span class="ttl">Best next moves</span><span class="hint">Open now, your film qualifies, most prestigious first</span></div>
    ${best.map(({ f, c }) => `<button class="lk-i press" data-act="fest-open" data-id="${f.id}">${icon('star')}<b>${esc(f.name)}</b><span>${TIERS[f.tier]} · ${c.next.stage} ${fmtD(c.next.date)} · ${feeTxt(feeFor(f, p.type))}</span>${icon('right')}</button>`).join('') || '<p class="hint">Nothing open right now. The calendar shows what opens next.</p>'}
    <p class="hint" style="margin-top:10px">Aim at the top tier while the world premiere is still yours. Once the film screens, the international and country premieres open the next ring of festivals.</p></div>`;
}
A['fp-scr'] = b => { const p = S.festProfile = S.festProfile || {}; p.screened = (p.screened || []).filter(c => c !== b.dataset.cc); };
['fest-open', 'fest-tab', 'fest-more', 'fest-tab-go', 'fest-open-again'].forEach(a => RO_OK.add(a));

/* ---------- reminders and search ---------- */
REMINDER_RULES.push(add => {
  const t0 = T0();
  S.subs.forEach(s => {
    const f = festById(s.festId); if (!f) return; const c = festCycle(f);
    if (['Shortlist', 'Preparing'].includes(s.status) && c && c.next && c.isOpen) {
      if (c.next.days <= 3) add('hi', `${f.name}: ${c.next.stage.toLowerCase()} deadline ${c.next.days ? 'in ' + plural(c.next.days, 'day') : 'today'}`, 'festivals', 'Festival coordinator');
      else if (c.next.days <= 14) add('mid', `${f.name}: ${c.next.stage.toLowerCase()} deadline on ${fmtD(c.next.date)}`, 'festivals', 'Festival coordinator');
    }
    if (s.status === 'Submitted' && s.notifyOn && new Date(s.notifyOn) < t0) add('lo', `${f.name} should have replied by now. Check email and the portal.`, 'festivals', 'Festival coordinator');
    if (s.status === 'Accepted' && !s.paid && n(s.fee)) add('lo', `${f.name}: fee still marked unpaid`, 'festivals', 'Producer');
  });
});
CMDK_SRC.push(items => festAll().forEach(f => items.push({ t: f.name, s: `Festival · ${f.city || ''}`, ic: 'star', to: 'festivals', fest: f.id })));
