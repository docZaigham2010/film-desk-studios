'use strict';
/* ============ Festival data shared by the app (js/festivals.js) and the public calendar (festivals.html).
   Pure data and date maths: no app state here. ============ */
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
Dances With Films|Los Angeles|US|4|F S|W|06-19|10-01|12-15|02-15|03-15|35-55|55-80|danceswithfilms.com|
Jaipur International Film Festival|Jaipur|IN|4|F S D A|N|01-10|||||?|?|~|IN
Delhi International Film Festival|New Delhi|IN|4|F S D|N|12-10|||||?|?|~|IN
Kashmir World Film Festival|Srinagar|IN|4|F S D|N|10-15|||||?|?|~|IN
NFDC Film Bazaar (Work-in-Progress Lab)|Goa|IN|2|F|N|11-20|05-01||07-31||-|0|filmbazaarindia.com|IN
Kolkata Shorts International Film Festival|Kolkata|IN|4|S A D|N|07-15|||||?|-|~|IN
Signs Film Festival|Kerala|IN|4|S D X|N|09-15|||||?|-|~|IN
Bangalore Queer Film Festival|Bengaluru|IN|4|F S D|N|02-20|||||0|0|~|IN LGBT
Guwahati Asian Film Festival|Guwahati|IN|4|F S D|N|11-25|||||?|?|~|IN
International Film Festival of Thrissur|Thrissur|IN|4|F D|N|03-01|||||?|?|~|IN
Shimla International Film Festival|Shimla|IN|4|F S D|N|10-01|||||?|?|~|IN
Karachi International Film Festival|Karachi|PK|4|F S D|N|12-10|||||?|?|~|SA
Lahore Short Film Festival|Lahore|PK|4|S D A|N|03-15|||||?|-|~|SA
Dhaka International Film Festival|Dhaka|BD|3|F S D|N|01-12|||||?|?|~|SA
Jaffna International Cinema Festival|Jaffna|LK|4|F S D|N|10-01|||||?|?|~|SA
Colombo International Film Festival|Colombo|LK|4|F S|N|11-15|||||?|?|~|SA
Kathmandu International Mountain Film Festival|Kathmandu|NP|4|F S D|N|12-08|||||?|?|kimff.org|SA
Nepal Africa Film Festival|Kathmandu|NP|4|F S D|N|07-10|||||?|?|~|SA
Fajr International Film Festival|Tehran|IR|2|F S D A|I|04-25|||||?|?|~|
Tehran International Short Film Festival|Tehran|IR|3|S A D|N|10-15|||||0|-|~|
Jerusalem Film Festival|Jerusalem|IL|2|F S D|C|07-17|||||?|?|jff.org.il|
Haifa International Film Festival|Haifa|IL|3|F S|C|10-01|||||?|?|~|
Docaviv|Tel Aviv|IL|3|D|C|05-20|||||?|?|~|
Amman International Film Festival|Amman|JO|3|F S D|C|08-20|||||0|0|~|FIRST
Beirut International Film Festival|Beirut|LB|4|F S D|N|10-05|||||?|?|~|
Istanbul Film Festival|Istanbul|TR|2|F S D|C|04-10|||||0|0|film.iksv.org|
Antalya Golden Orange Film Festival|Antalya|TR|2|F S D|C|10-05|||||0|0|~|
Sharjah International Film Festival for Children and Youth|Sharjah|AE|3|F S A K|N|10-10|||||0|0|~|KIDS
Malmö Arab Film Festival|Malmö|SE|3|F S D|N|10-01|||||?|?|~|
Africa International Film Festival (AFRIFF)|Lagos|NG|3|F S D A|N|11-05|||||?|?|afriff.com|
Kalasha International Film and TV Festival|Nairobi|KE|4|F S D A|N|11-20|||||?|?|~|
Black Star International Film Festival|Accra|GH|4|F S D|N|08-01|||||?|?|~|
Joburg Film Festival|Johannesburg|ZA|3|F S D|N|11-01|||||?|?|~|
Cape Town International Animation Festival|Cape Town|ZA|3|A S F|N|09-01|||||?|?|~|
Luxor African Film Festival|Luxor|EG|3|F S D|N|03-01|||||0|0|~|
Ismailia International Film Festival|Ismailia|EG|3|D S A|N|04-20|||||0|-|~|
FIDADOC Agadir|Agadir|MA|4|D|N|06-01|||||0|0|~|
Zimbabwe International Film Festival|Harare|ZW|4|F S D|N|10-01|||||?|?|~|
Uganda Film Festival|Kampala|UG|4|F S D|N|08-25|||||?|?|~|
Mashariki African Film Festival|Kigali|RW|4|F S D|N|03-25|||||?|?|~|
Festival International du Film de Ouagadougou Shorts (FESPACO)|Ouagadougou|BF|3|S|N|02-22|||||0|-|fespaco.bf|BI
FICValdivia|Valdivia|CL|3|F S D|C|10-10|||||0|0|ficv.cl|
SANFIC Santiago|Santiago|CL|3|F S D|C|08-20|||||0|0|sanfic.com|
FIDOCS Santiago|Santiago|CL|4|D|N|06-15|||||0|0|~|
Lima Film Festival|Lima|PE|3|F D|C|08-08|||||0|0|~|
Gramado Film Festival|Gramado|BR|3|F S|C|08-15|||||0|0|~|
It's All True Documentary Festival|São Paulo|BR|2|D S|C|04-03|||||0|0|~|
São Paulo International Short Film Festival (Kinoforum)|São Paulo|BR|2|S A D X|C|08-20|||||0|-|kinoforum.org.br|
Anima Mundi|Rio de Janeiro|BR|3|A S F|N|07-20|||||0|0|~|
Guanajuato GIFF|Guanajuato|MX|3|F S D|N|07-20|||||?|?|giff.mx|
FICUNAM|Mexico City|MX|3|F D X|C|03-05|||||0|0|ficunam.unam.mx|
Ambulante|Mexico City|MX|3|D|N|05-01|||||0|0|ambulante.org|
Bogoshorts|Bogotá|CO|3|S A D X|N|12-05|||||0|-|bogoshorts.com|
Montevideo International Film Festival|Montevideo|UY|3|F S D|C|04-10|||||0|0|~|
Costa Rica International Film Festival|San José|CR|4|F S D|N|11-01|||||?|?|~|
Panama International Film Festival|Panama City|PA|4|F D|N|04-05|||||?|?|~|
Thai Short Film and Video Festival|Bangkok|TH|4|S X D A|N|08-25|||||0|-|~|
Hanoi International Film Festival|Hanoi|VN|4|F S D|N|11-06|||||?|?|~|BI
Cambodia International Film Festival|Phnom Penh|KH|4|F S D|N|03-01|||||?|?|~|
Tbilisi International Film Festival|Tbilisi|GE|3|F S D|C|12-01|||||0|0|~|
Golden Apricot Yerevan|Yerevan|AM|3|F S D|C|07-10|||||0|0|~|
Pingyao International Film Festival|Pingyao|CN|2|F|I|10-10|||||-|0|~|FIRST
FIRST International Film Festival Xining|Xining|CN|3|F S|C|07-25|||||0|0|~|FIRST
Beijing International Film Festival|Beijing|CN|2|F|I|04-18|||||-|0|~|
Taipei Film Festival|Taipei|TW|3|F S D A|C|06-25|||||0|0|~|
Kaohsiung Film Festival|Kaohsiung|TW|3|S A V|N|10-18|||||0|-|~|
Taiwan International Documentary Festival|Taipei|TW|3|D|N|05-05|||||0|0|~|BI
Seoul International Women's Film Festival|Seoul|KR|3|F S D|N|08-30|||||0|0|~|WMN
Busan International Short Film Festival|Busan|KR|3|S A|N|04-25|||||0|-|~|
DMZ International Documentary Film Festival|Goyang|KR|3|D|N|09-15|||||0|0|~|
Tokyo Filmex|Tokyo|JP|3|F|C|11-20|||||-|0|filmex.jp|FIRST
Osaka Asian Film Festival|Osaka|JP|3|F S|C|03-05|||||0|0|oaff.jp|
SKIP City International D-Cinema Festival|Kawaguchi|JP|3|F S A|N|07-15|||||0|0|~|FIRST
Cinemalaya Independent Film Festival|Manila|PH|3|F S|W|08-02|||||0|0|~|
Minikino Film Week|Bali|ID|4|S|N|09-10|||||0|-|minikino.org|
Jakarta Film Week|Jakarta|ID|4|F S D A|N|10-25|||||?|?|~|
Kuala Lumpur Film Festival|Kuala Lumpur|MY|4|F S|N|11-01|||||?|?|~|
Adelaide Film Festival|Adelaide|AU|3|F S D|C|10-20|||||?|?|~|
Revelation Perth International Film Festival|Perth|AU|4|F S D X|N|07-05|||||?|?|~|
Melbourne International Animation Festival|Melbourne|AU|3|A S|N|06-15|||||?|-|miaf.net|
Byron Bay Film Festival|Byron Bay|AU|4|F S D|N|10-15|||||?|?|~|
Doc Edge Festival|Auckland|NZ|3|D|N|06-15|||||?|?|~|
Rome Film Fest|Rome|IT|2|F D|C|10-16|||||-|0|~|
Torino Film Festival|Turin|IT|2|F S D|C|11-22|||||0|0|torinofilmfest.org|FIRST
Giffoni Film Festival|Giffoni Valle Piana|IT|2|F S A K|N|07-20|||||0|0|giffonifilmfestival.it|KIDS
Trieste Film Festival|Trieste|IT|3|F S D|C|01-17|||||0|0|triestefilmfestival.it|
Pesaro Film Festival|Pesaro|IT|3|F S X|C|06-15|||||0|0|~|
Cottbus Festival of East European Cinema|Cottbus|DE|3|F S|C|11-04|||||0|0|~|
Filmfest München|Munich|DE|2|F|C|06-27|||||-|0|filmfest-muenchen.de|
Hof International Film Festival|Hof|DE|3|F S D|C|10-21|||||0|0|~|
Filmfest Dresden|Dresden|DE|3|S A|C|04-15|||||0|-|filmfest-dresden.de|
Stuttgart International Festival of Animated Film (ITFS)|Stuttgart|DE|2|A S F|N|05-05|||||?|?|itfs.de|
Nordic Film Days Lübeck|Lübeck|DE|3|F S D|N|11-05|||||0|0|~|
Filmfest Hamburg|Hamburg|DE|3|F|C|09-25|||||-|0|filmfesthamburg.de|
Schlingel International Film Festival|Chemnitz|DE|3|F S K|N|10-01|||||0|0|~|KIDS
Crossing Europe|Linz|AT|3|F S D|C|04-30|||||0|0|crossingeurope.at|
Ljubljana International Film Festival (LIFFe)|Ljubljana|SI|3|F|C|11-10|||||-|0|liffe.si|
Animafest Zagreb|Zagreb|HR|2|A S F|N|06-05|||||0|0|animafest.hr|OQA
FEST Belgrade|Belgrade|RS|3|F|C|02-25|||||-|0|~|
Sofia International Film Festival|Sofia|BG|3|F S D|C|03-10|||||0|0|~|
Vilnius Kino Pavasaris|Vilnius|LT|3|F|C|03-20|||||-|0|~|
Riga International Film Festival|Riga|LV|4|F S|C|10-15|||||0|0|~|
Reykjavík International Film Festival (RIFF)|Reykjavík|IS|3|F S D|C|09-25|||||?|?|riff.is|FIRST
Bergen International Film Festival|Bergen|NO|3|F D|C|09-24|||||?|?|~|
Tromsø International Film Festival|Tromsø|NO|3|F|C|01-14|||||-|0|~|
Norwegian Short Film Festival|Grimstad|NO|3|S|C|06-10|||||0|-|~|
Odense International Film Festival|Odense|DK|3|S A D|N|08-25|||||0|-|~|
Stockholm International Film Festival|Stockholm|SE|2|F S D|C|11-06|||||?|?|stockholmfilmfestival.se|FIRST
BUFF Malmö|Malmö|SE|3|F S K|N|03-15|||||0|0|~|KIDS
Helsinki International Film Festival (Love & Anarchy)|Helsinki|FI|3|F S|C|09-18|||||0|0|~|
Luxembourg City Film Festival|Luxembourg|LU|3|F D|C|03-05|||||-|0|~|
Film Fest Gent|Ghent|BE|2|F S|C|10-08|||||0|0|~|
Anima Brussels|Brussels|BE|3|A S F|N|03-01|||||0|0|~|
Brussels Short Film Festival|Brussels|BE|3|S A|N|04-25|||||0|-|~|
Leiden International Film Festival|Leiden|NL|4|F|N|10-30|||||?|?|~|
Dublin International Film Festival|Dublin|IE|3|F S D|C|02-20|||||?|?|~|
Belfast Film Festival|Belfast|GB|3|F S D|N|04-03|||||?|?|~|
Glasgow Short Film Festival|Glasgow|GB|3|S X|N|03-20|||||?|-|glasgowshort.org|BAFTA
Iris Prize|Cardiff|GB|3|S|N|10-08|||||0|-|irisprize.org|LGBT
Open City Documentary Festival|London|GB|3|D|N|09-05|||||?|?|~|
UK Asian Film Festival|London|GB|4|F S D|N|05-10|||||?|?|~|SA
Manchester Film Festival|Manchester|GB|4|F S|N|03-10|||||?|?|~|
Cambridge Film Festival|Cambridge|GB|4|F S|N|10-20|||||?|?|~|
Lift-Off Global Network|Online and UK|GB|4|F S D A|N||||||?|?|~|
IndieLisboa|Lisbon|PT|2|F S D A|C|05-01|||||0|0|indielisboa.com|
Doclisboa|Lisbon|PT|2|D|C|10-16|||||0|0|doclisboa.org|
Seville European Film Festival|Seville|ES|3|F|C|11-07|||||-|0|~|
Gijón International Film Festival|Gijón|ES|3|F S D|C|11-15|||||0|0|~|
Málaga Film Festival|Málaga|ES|3|F S D|C|03-13|||||0|0|~|
DocsBarcelona|Barcelona|ES|3|D|N|05-15|||||?|?|~|
Odesa International Film Festival|Odesa|UA|3|F S|C|07-15|||||0|0|~|
New Horizons Wrocław|Wrocław|PL|2|F S X|C|07-20|||||0|0|~|
Camerimage (cinematography)|Toruń|PL|2|F S D M St|N|11-15|||||?|?|camerimage.pl|
Etiuda&Anima|Kraków|PL|3|S A St|N|11-20|||||0|-|~|STU
DokuFest Prizren|Prizren|XK|3|D S|N|08-01|||||0|0|dokufest.com|
Festival des 3 Continents|Nantes|FR|3|F D|C|11-20|||||0|0|3continents.com|
Gérardmer Fantastic Film Festival|Gérardmer|FR|3|F S|C|01-28|||||0|0|~|GENRE
Fribourg International Film Festival|Fribourg|CH|3|F S D|C|03-20|||||0|0|fiff.ch|
Zurich Film Festival|Zurich|CH|2|F D|C|09-25|||||?|?|zff.com|FIRST
Fantoche|Baden|CH|3|A S F|N|09-05|||||0|0|fantoche.ch|
Whistler Film Festival|Whistler|CA|3|F S D|C|12-04|||||?|?|~|
FIN Atlantic International Film Festival|Halifax|CA|3|F S D|C|09-15|||||?|?|~|
Toronto Reel Asian International Film Festival|Toronto|CA|3|F S D|N|11-10|||||?|?|~|
DOXA Documentary Film Festival|Vancouver|CA|3|D|C|05-05|||||?|?|~|
Edmonton International Film Festival|Edmonton|CA|4|F S|N|09-25|||||?|?|~|
Banff Mountain Film Festival|Banff|CA|2|F S D|N|10-30|||||?|?|~|
Denver Film Festival|Denver|US|3|F S D|N|11-01|||||?|?|~|
St. Louis International Film Festival|St. Louis|US|3|F S D|N|11-07|||||?|?|~|
Mill Valley Film Festival|Mill Valley|US|2|F S D|N|10-02|||||?|?|mvff.com|
Sarasota Film Festival|Sarasota|US|3|F S D|N|04-01|||||?|?|~|
Minneapolis St. Paul International Film Festival|Minneapolis|US|3|F S D|N|04-10|||||?|?|~|
Provincetown International Film Festival|Provincetown|US|3|F S D|N|06-15|||||?|?|~|LGBT
Newport Beach Film Festival|Newport Beach|US|3|F S D|N|10-15|||||?|?|~|
Santa Barbara International Film Festival|Santa Barbara|US|2|F S D|N|02-05|||||?|?|sbiff.org|
Sedona International Film Festival|Sedona|US|4|F S D|N|02-22|||||?|?|~|
New Orleans Film Festival|New Orleans|US|2|F S D A|N|10-15|||||?|?|~|OQS OQA OQD
Urbanworld Film Festival|New York|US|3|F S D|N|09-20|||||?|?|~|
Brooklyn Film Festival|New York|US|4|F S D A X|N|06-05|||||?|?|~|
NewFest|New York|US|3|F S D|N|10-15|||||?|?|~|LGBT
Montclair Film Festival|Montclair|US|3|F S D|N|10-20|||||?|?|~|
Indie Memphis Film Festival|Memphis|US|3|F S D|N|10-20|||||?|?|~|
Oxford Film Festival|Oxford, Mississippi|US|4|F S D A|N|03-25|||||?|?|~|
Dallas International Film Festival|Dallas|US|3|F S D|N|04-25|||||?|?|~|
WorldFest Houston|Houston|US|4|F S D A|N|04-15|||||?|?|~|
Cucalorus Festival|Wilmington|US|4|F S D X|N|11-12|||||?|?|~|
Independent Film Festival Boston|Boston|US|3|F S D|N|04-25|||||?|?|~|
Ashland Independent Film Festival|Ashland|US|4|F S D|N|04-10|||||?|?|~|
Milwaukee Film Festival|Milwaukee|US|3|F S D|N|04-20|||||?|?|~|
Bentonville Film Festival|Bentonville|US|3|F S D|N|06-10|||||?|?|~|WMN
Nantucket Film Festival|Nantucket|US|3|F S D|N|06-20|||||?|?|~|
American Black Film Festival|Miami|US|3|F S D|N|06-12|||||?|?|~|
Miami Film Festival|Miami|US|3|F S D|N|04-04|||||?|?|~|
Los Angeles Latino International Film Festival|Los Angeles|US|3|F S D|N|10-01|||||?|?|~|
DC Shorts|Washington|US|4|S|N|09-12|||||?|-|~|
BendFilm Festival|Bend|US|4|F S D|N|10-10|||||?|?|~|
Mountainfilm|Telluride|US|3|F S D|N|05-22|||||?|?|~|
Chicago International Children's Film Festival|Chicago|US|3|F S A K|N|11-01|||||?|?|~|KIDS`;

const COUNTRY = { PK: 'Pakistan', BD: 'Bangladesh', LK: 'Sri Lanka', NP: 'Nepal', IR: 'Iran', IL: 'Israel', JO: 'Jordan', LB: 'Lebanon', TR: 'Türkiye', AE: 'UAE', NG: 'Nigeria', KE: 'Kenya', GH: 'Ghana', ZW: 'Zimbabwe', UG: 'Uganda', RW: 'Rwanda', CL: 'Chile', PE: 'Peru', UY: 'Uruguay', CR: 'Costa Rica', PA: 'Panama', TH: 'Thailand', VN: 'Vietnam', KH: 'Cambodia', MY: 'Malaysia', GE: 'Georgia', AM: 'Armenia', SI: 'Slovenia', RS: 'Serbia', BG: 'Bulgaria', LT: 'Lithuania', LV: 'Latvia', IS: 'Iceland', NO: 'Norway', LU: 'Luxembourg', XK: 'Kosovo', FR: 'France', DE: 'Germany', IT: 'Italy', CH: 'Switzerland', CZ: 'Czechia', ES: 'Spain', NL: 'Netherlands', US: 'USA', CA: 'Canada', GB: 'UK', KR: 'South Korea', JP: 'Japan', CN: 'China', SA: 'Saudi Arabia', DK: 'Denmark', BA: 'Bosnia', EE: 'Estonia', GR: 'Greece', SE: 'Sweden', FI: 'Finland', PL: 'Poland', AT: 'Austria', EG: 'Egypt', MA: 'Morocco', MX: 'Mexico', AR: 'Argentina', BR: 'Brazil', HK: 'Hong Kong', TW: 'Taiwan', SG: 'Singapore', IN: 'India', AU: 'Australia', ZA: 'South Africa', BF: 'Burkina Faso', TN: 'Tunisia', IE: 'Ireland', UA: 'Ukraine', HR: 'Croatia', RO: 'Romania', PT: 'Portugal', BE: 'Belgium', CU: 'Cuba', CO: 'Colombia', ID: 'Indonesia', PH: 'Philippines', QA: 'Qatar', NZ: 'New Zealand', TZ: 'Tanzania' };
const REGION = { Europe: 'FR DE IT CH CZ ES NL GB DK BA EE GR SE FI PL AT IE UA HR RO PT BE SI RS BG LT LV IS NO LU XK GE AM TR', 'North America': 'US CA MX CU', 'Latin America': 'MX AR BR CU CO CL PE UY CR PA', Asia: 'KR JP CN HK TW SG IN ID PH TH VN KH MY PK BD LK NP', 'India & South Asia': 'IN PK BD LK NP', 'Middle East & Africa': 'SA EG MA ZA BF TN QA TZ IR IL JO LB AE TR NG KE GH ZW UG RW', Oceania: 'AU NZ' };
const regionOf = cc => Object.keys(REGION).filter(r => REGION[r].split(' ').includes(cc));
const CATS = [['F', 'Feature'], ['S', 'Short'], ['D', 'Documentary'], ['A', 'Animation'], ['St', 'Student'], ['G', 'Genre'], ['X', 'Experimental'], ['M', 'Music video'], ['V', 'Immersive'], ['K', 'Kids']];
const TIERS = { 1: 'Top tier', 2: 'Major', 3: 'Strong', 4: 'Emerging' };
const PREM = { W: 'World premiere', I: 'International premiere', C: 'Premiere in the country', N: 'No premiere rule' };
const FLAGS = { A: 'FIAPF competitive', OQS: 'Oscar qualifying: live action short', OQA: 'Oscar qualifying: animated short', OQD: 'Oscar qualifying: documentary short', BAFTA: 'BAFTA qualifying short', STU: 'Students only', FIRST: 'First or second features', IN: 'India focus', SA: 'South Asian films', LGBT: 'LGBTQ+', WMN: 'Women filmmakers', GENRE: 'Genre / fantastic', KIDS: 'Children and youth', BI: 'Every two years' };
const FLAG_SHORT = { A: 'FIAPF', OQS: 'Oscar', OQA: 'Oscar', OQD: 'Oscar', BAFTA: 'BAFTA', STU: 'Students', FIRST: 'First films', IN: 'India', SA: 'South Asia', LGBT: 'LGBTQ+', WMN: 'Women', GENRE: 'Genre', KIDS: 'Kids' };
const slugF = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const FESTS = FEST_RAW.split('\n').map(l => { const [name, city, cc, tier, cats, prem, fest, open, early, reg, late, feeS, feeF, url, flags] = l.split('|'); return { id: slugF(name), name, city, cc, tier: +tier, cats: cats.split(' '), prem, fest, open, early, reg, late, feeS, feeF, url: url === '~' ? 'https://www.google.com/search?q=' + encodeURIComponent(name + ' film festival submissions') : 'https://' + url, search: url === '~', flags: (flags || '').split(' ').filter(Boolean) }; });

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

/* ---------- eligibility for a film: p = { type: S|F, runtime, country, screened[], student, first, completed, doc, anim } ---------- */
function eligibleFor(f, p) {
  const why = [], warn = [], cats = f.cats, kind = p.type === 'F' ? 'F' : 'S';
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
