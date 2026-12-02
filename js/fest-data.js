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
Chicago International Children's Film Festival|Chicago|US|3|F S A K|N|11-01|||||?|?|~|KIDS
Dharamshala International Film Festival Shorts Lab|Dharamshala|IN|4|S|N|11-01|||||?|-|~|IN
Mumbai Academy Moving Image Shorts (MAMI Dimensions)|Mumbai|IN|3|S|C|10-20|||||?|-|~|IN
Habitat Film Festival|New Delhi|IN|4|F S D|N|05-20|||||?|?|~|IN
International Documentary and Short Film Festival of Kerala|Thiruvananthapuram|IN|3|D S A|N|07-26|||||?|?|~|IN
Kolkata International Children's Film Festival|Kolkata|IN|4|F S K|N|11-14|||||?|?|~|IN KIDS
Chalachitram Short Film Festival|Kochi|IN|4|S|N|09-10|||||?|-|~|IN
Rajasthan International Film Festival|Jaipur|IN|4|F S D|N|03-25|||||?|?|~|IN
Ladakh International Film Festival|Leh|IN|4|F S D|N|09-20|||||?|?|~|IN
Pune Short Film Festival|Pune|IN|4|S|N|08-15|||||?|-|~|IN
Hyderabad Bengali Film Festival|Hyderabad|IN|4|F S|N|10-05|||||?|?|~|IN
Indian Film Festival of Melbourne Shorts|Melbourne|AU|3|S|N|08-15|||||?|-|~|IN SA
Toronto International South Asian Film Festival|Toronto|CA|4|F S D|N|11-20|||||?|?|~|SA
Indian Film Festival Stuttgart|Stuttgart|DE|3|F S D|C|07-17|||||?|?|~|IN
Indian Film Festival The Hague|The Hague|NL|4|F S D|N|03-20|||||?|?|~|IN
Bengaluru Short Film Festival|Bengaluru|IN|4|S|N|02-10|||||?|-|~|IN
North East India Film Festival|Shillong|IN|4|F S D|N|11-28|||||?|?|~|IN
Ahmedabad International Children's Film Festival|Ahmedabad|IN|4|S A K|N|10-10|||||?|-|~|IN KIDS
Smita Patil Documentary and Short Film Festival|Pune|IN|4|D S|N|12-10|||||?|?|~|IN
Nashik International Film Festival|Nashik|IN|4|F S|N|09-25|||||?|?|~|IN
Kerala International Short Film Festival|Thrissur|IN|4|S|N|02-15|||||?|-|~|IN
Pakistan International Film Festival|Karachi|PK|4|F S D|N|10-25|||||?|?|~|SA
Islamabad Film Festival|Islamabad|PK|4|F S D|N|11-10|||||?|?|~|SA
Chobi Mela Short Film Section|Dhaka|BD|4|S D|N|02-20|||||?|?|~|SA
Dhaka International Short and Independent Film Festival|Dhaka|BD|4|S X|N|08-10|||||?|-|~|SA
Kathmandu International Film Festival|Kathmandu|NP|4|F S D|N|04-10|||||?|?|~|SA
Bhutan International Film Festival|Thimphu|BT|4|F S D|N|10-15|||||?|?|~|SA
Maldives International Film Festival|Malé|MV|4|F S|N|11-01|||||?|?|~|SA
Galle Literary and Film Week|Galle|LK|4|F S D|N|01-20|||||?|?|~|SA
Shiraz International Short Film Festival|Shiraz|IR|4|S|N|09-15|||||?|-|~|
Cinéma Vérité Tehran Documentary Festival|Tehran|IR|3|D|N|12-10|||||?|?|~|
Isfahan International Festival of Films for Children|Isfahan|IR|4|F S A K|N|10-20|||||?|?|~|KIDS
Baghdad International Film Festival|Baghdad|IQ|4|F S D|N|12-12|||||?|?|~|
Erbil Film Festival|Erbil|IQ|4|F S D|N|11-05|||||?|?|~|
Duhok International Film Festival|Duhok|IQ|4|F S D|N|09-20|||||?|?|~|
Saudi Film Festival|Dhahran|SA|3|F S D|C|05-02|||||?|?|~|
Qumra (Doha Film Institute)|Doha|QA|3|F|N|03-08|||||?|?|~|FIRST
Kuwait Film Festival|Kuwait City|KW|4|F S D|N|11-20|||||?|?|~|
Oman Film Festival|Muscat|OM|4|F S D|N|03-15|||||?|?|~|
Bahrain Film Festival|Manama|BH|4|F S D|N|10-15|||||?|?|~|
Dubai International Film Festival Shorts|Dubai|AE|3|S|C|12-07|||||?|-|~|
Abu Dhabi Film Festival Shorts|Abu Dhabi|AE|4|S|N|10-25|||||?|-|~|
Palestine Cinema Days|Ramallah|PS|4|F S D|N|10-14|||||?|?|~|
Tripoli Film Festival|Tripoli|LB|4|F S D|N|04-20|||||?|?|~|
Ayam Beirut Al Cinemaiya|Beirut|LB|4|F D|N|03-15|||||?|?|~|
Adana Golden Boll Film Festival|Adana|TR|3|F S|C|09-25|||||?|?|~|
Ankara International Film Festival|Ankara|TR|4|F S D|C|03-15|||||?|?|~|
Bosphorus Film Festival|Istanbul|TR|4|F S|N|11-10|||||?|?|~|
Documentarist Istanbul|Istanbul|TR|4|D|N|06-01|||||?|?|~|
Cyprus International Film Festival|Nicosia|CY|4|F S D|N|10-10|||||?|?|~|
Cyprus Film Days|Limassol|CY|4|F|C|04-10|||||?|?|~|
Kinodiseea Bucharest|Bucharest|RO|4|F S A K|N|10-15|||||?|?|~|KIDS
Astra Film Festival|Sibiu|RO|3|D|N|10-15|||||?|?|~|
Anonimul International Film Festival|Danube Delta|RO|4|F S|N|08-10|||||?|?|~|
Les Films de Cannes à Bucarest|Bucharest|RO|4|F|N|10-20|||||?|?|~|
Bucharest International Experimental Film Festival|Bucharest|RO|4|X S|N|05-25|||||?|-|~|
Cinedays Skopje|Skopje|MK|4|F S|N|11-15|||||?|?|~|
Manaki Brothers Cinematography Festival|Bitola|MK|3|F D|N|09-25|||||?|?|~|
Pula Film Festival|Pula|HR|3|F S|C|07-15|||||?|?|~|
Liburnia Film Festival|Opatija|HR|4|D|N|08-25|||||?|?|~|
Split Film Festival|Split|HR|4|F S X|N|09-15|||||?|?|~|
Vukovar Film Festival|Vukovar|HR|4|F S|N|08-20|||||?|?|~|
Herceg Novi Film Festival|Herceg Novi|ME|4|F S|N|08-01|||||?|?|~|
Underhill Fest|Podgorica|ME|4|D|N|09-10|||||?|?|~|
Beldocs|Belgrade|RS|3|D|N|05-08|||||?|?|~|
Palić European Film Festival|Palić|RS|4|F|N|07-15|||||?|?|~|
Kustendorf International Film and Music Festival|Drvengrad|RS|4|S St|N|01-15|||||?|-|~|STU
Grossmann Fantastic Film Festival|Ljutomer|SI|4|F S|N|07-10|||||?|?|~|GENRE
Isola Cinema|Izola|SI|4|F S|N|06-05|||||?|?|~|
Festival of Slovenian Film|Portorož|SI|4|F S D|C|09-25|||||?|?|~|
Bratislava International Film Festival|Bratislava|SK|3|F|C|11-10|||||?|?|~|FIRST
Art Film Fest Košice|Košice|SK|3|F S D|N|06-15|||||?|?|~|
One World Human Rights Documentary Festival|Prague|CZ|3|D|N|03-20|||||?|?|~|
Febiofest Prague|Prague|CZ|3|F S|N|03-25|||||?|?|~|
Anifilm Liberec|Liberec|CZ|3|A S F|N|05-05|||||?|?|~|
Prague Short Film Festival|Prague|CZ|4|S|N|01-25|||||?|-|~|
Ostrava Kamera Oko|Ostrava|CZ|4|F|N|09-20|||||?|?|~|
Budapest International Documentary Festival|Budapest|HU|3|D|N|01-25|||||?|?|~|
Budapest Short Film Festival (BuSho)|Budapest|HU|4|S|N|09-05|||||?|-|~|
Verzió Human Rights Documentary Film Festival|Budapest|HU|4|D|N|11-10|||||?|?|~|
Friss Hús Budapest International Short Film Festival|Budapest|HU|4|S A|N|03-20|||||?|-|~|
Kecskemét Animation Film Festival|Kecskemét|HU|3|A S|N|06-15|||||?|-|~|
Gdynia Film Festival|Gdynia|PL|3|F S|C|09-20|||||?|?|~|
Off Camera Kraków|Kraków|PL|3|F|N|04-25|||||?|?|~|FIRST
Millennium Docs Against Gravity|Warsaw|PL|3|D|N|05-10|||||?|?|~|
Animator Poznań|Poznań|PL|3|A S|N|07-10|||||?|-|~|
Short Waves Festival|Poznań|PL|4|S X|N|03-20|||||?|-|~|
Polish Film Festival in America|Chicago|US|4|F S|N|11-05|||||?|?|~|
Minsk Listapad|Minsk|BY|4|F S|N|11-05|||||?|?|~|
Kyiv International Short Film Festival|Kyiv|UA|4|S|N|10-01|||||?|-|~|
Docudays UA|Kyiv|UA|3|D|N|03-25|||||?|?|~|
Pärnu Film Festival|Pärnu|EE|4|D|N|07-10|||||?|?|~|
PÖFF Shorts|Tallinn|EE|3|S A|N|11-15|||||?|-|~|
Riga International Short Film Festival 2ANNAS|Riga|LV|4|S|N|04-20|||||?|-|~|
Lielais Kristaps|Riga|LV|4|F S D|C|11-01|||||?|?|~|
Vilnius Short Film Festival|Vilnius|LT|4|S|N|01-15|||||?|-|~|
Vilnius Documentary Film Festival|Vilnius|LT|4|D|N|10-15|||||?|?|~|
Kaunas International Film Festival|Kaunas|LT|4|F|N|09-25|||||?|?|~|
Nordisk Panorama|Malmö|SE|3|D S|N|09-20|||||?|?|~|
Stockholm Short Film Festival|Stockholm|SE|4|S|N|06-10|||||?|-|~|
Gothenburg Short Film Festival|Gothenburg|SE|4|S|N|02-01|||||?|-|~|
Lund International Fantastic Film Festival|Lund|SE|4|F S|N|09-25|||||?|?|~|GENRE
Umeå International Film Festival|Umeå|SE|4|F S|N|09-20|||||?|?|~|
Copenhagen International Film Festival (CPH:PIX)|Copenhagen|DK|3|F|C|04-10|||||?|?|~|
Aarhus Film Festival|Aarhus|DK|3|S|N|06-01|||||?|-|~|
Buster Copenhagen International Film Festival for Children|Copenhagen|DK|4|F S K|N|09-10|||||?|?|~|KIDS
Oslo International Film Festival|Oslo|NO|4|F S|N|11-15|||||?|?|~|
Kosmorama Trondheim|Trondheim|NO|4|F S|N|03-10|||||?|?|~|
Oslo Pix|Oslo|NO|4|F|N|06-05|||||?|?|~|
Nordic Youth Film Festival Tromsø|Tromsø|NO|4|S St|N|06-10|||||?|-|~|STU
Midnight Sun Film Festival|Sodankylä|FI|3|F|N|06-12|||||?|?|~|
DocPoint Helsinki|Helsinki|FI|3|D|N|01-28|||||?|?|~|
Espoo Ciné|Espoo|FI|4|F|N|08-20|||||?|?|~|
Stockfish Film Festival|Reykjavík|IS|4|F S|N|04-05|||||?|?|~|
Skjaldborg Documentary Festival|Patreksfjörður|IS|4|D|N|06-01|||||?|?|~|
Northern Wave Film Festival|Rif|IS|4|S M|N|10-15|||||?|-|~|
Kerry Film Festival|Killarney|IE|4|F S|N|10-20|||||?|?|~|
Dublin Animation Film Festival|Dublin|IE|4|A S|N|11-20|||||?|-|~|
Clones Film Festival|Clones|IE|4|F S|N|10-15|||||?|?|~|
Fastnet Film Festival|Schull|IE|4|S|N|05-25|||||?|-|~|
Foyle Film Festival|Derry|GB|4|F S A|N|11-15|||||?|?|~|BAFTA
Cardiff International Film Festival|Cardiff|GB|4|F S D|N|10-01|||||?|?|~|
Edinburgh Short Film Festival|Edinburgh|GB|4|S|N|10-25|||||?|-|~|
Bath Film Festival|Bath|GB|4|F S|N|11-10|||||?|?|~|
Sundance Film Festival London|London|GB|3|F|N|06-05|||||?|?|~|
Bristol Radical Film Festival|Bristol|GB|4|F S D|N|10-20|||||?|?|~|
Birmingham Film Festival|Birmingham|GB|4|F S D|N|11-20|||||?|?|~|
Bolton Film Festival|Bolton|GB|4|S|N|09-25|||||?|-|~|BAFTA
Kinoteka Polish Film Festival|London|GB|4|F|N|03-15|||||?|?|~|
Manchester Animation Festival|Manchester|GB|3|A S F|N|11-15|||||?|?|~|BAFTA
London Independent Film Festival|London|GB|4|F S|N|04-15|||||?|?|~|
East End Film Festival|London|GB|4|F S D|N|06-25|||||?|?|~|
Grimmfest|Manchester|GB|4|F S|N|10-05|||||?|?|~|GENRE
FrightFest|London|GB|3|F S|N|08-25|||||?|?|~|GENRE
Hebden Bridge Film Festival|Hebden Bridge|GB|4|F S|N|03-10|||||?|?|~|
Norwich Film Festival|Norwich|GB|4|S|N|11-10|||||?|-|~|BAFTA
Liverpool Film Festival|Liverpool|GB|4|F S|N|10-10|||||?|?|~|
Deauville American Film Festival|Deauville|FR|2|F S|N|09-05|||||?|?|~|
Biarritz Latin American Film Festival|Biarritz|FR|3|F S D|N|09-25|||||?|?|~|
Arras Film Festival|Arras|FR|4|F|N|11-08|||||?|?|~|
Annonay Premiers Films|Annonay|FR|4|F|N|02-05|||||?|?|~|FIRST
Festival de Cinéma de Douarnenez|Douarnenez|FR|4|F S D|N|08-20|||||?|?|~|
Festival du Film Court en Plein Air de Grenoble|Grenoble|FR|4|S|N|07-01|||||?|-|~|
Côté Court Pantin|Pantin|FR|4|S X|N|06-15|||||?|-|~|
Lille International Short Film Festival|Lille|FR|4|S|N|05-10|||||?|-|~|
Festival International du Court Métrage de Lille|Lille|FR|4|S|N|10-10|||||?|-|~|
Festival Lumière Lyon|Lyon|FR|3|F|N|10-14|||||?|?|~|
Cinémed Montpellier|Montpellier|FR|3|F S D|N|10-20|||||?|?|~|
Festival des Films du Monde Montréal|Montréal|CA|4|F S|N|08-25|||||?|?|~|
Festival International du Film d'Amiens|Amiens|FR|4|F S|N|11-15|||||?|?|~|
Festival Premiers Plans Courts|Angers|FR|4|S St|N|01-20|||||?|-|~|STU
Etrange Festival|Paris|FR|4|F S|N|09-05|||||?|?|~|GENRE
Champs-Élysées Film Festival|Paris|FR|4|F S|N|06-15|||||?|?|~|
Festival du Film Francophone d'Angoulême|Angoulême|FR|3|F|N|08-25|||||?|?|~|
La Rochelle International Film Festival|La Rochelle|FR|3|F|N|07-01|||||?|?|~|
Festival des Arcs Shorts|Bourg-Saint-Maurice|FR|4|S|N|12-15|||||?|-|~|
Mecal Barcelona Short Film Festival|Barcelona|ES|3|S A|N|04-15|||||?|-|~|
L'Alternativa Barcelona|Barcelona|ES|4|F S X|N|11-15|||||?|?|~|
Alcine Alcalá de Henares|Alcalá de Henares|ES|3|S|N|11-08|||||?|-|~|
Medina del Campo Film Week|Medina del Campo|ES|4|S|N|03-10|||||?|-|~|
Festival de Cine de Madrid|Madrid|ES|4|F S|N|06-20|||||?|?|~|
Atlántida Film Fest|Palma|ES|4|F|N|07-25|||||?|?|~|
Animac Lleida|Lleida|ES|4|A S|N|02-25|||||?|-|~|
Las Palmas International Film Festival|Las Palmas|ES|4|F S|N|04-20|||||?|?|~|
Festival de Cine Europeo de Lanzarote|Lanzarote|ES|4|F S|N|05-15|||||?|?|~|
Curtas Vila do Conde Kino|Vila do Conde|PT|4|S|N|07-15|||||?|-|~|
Porto/Post/Doc|Porto|PT|3|D|N|11-25|||||?|?|~|
Caminhos do Cinema Português|Coimbra|PT|4|F S|C|11-20|||||?|?|~|
Monstra Lisbon Animated Film Festival|Lisbon|PT|3|A S F|N|03-15|||||?|?|~|
MOTELx Lisbon|Lisbon|PT|4|F S|N|09-10|||||?|?|~|GENRE
Corti a Ponte Short Film Festival|Ponte nelle Alpi|IT|4|S|N|09-15|||||?|-|~|
Bergamo Film Meeting|Bergamo|IT|4|F|N|03-10|||||?|?|~|
Bif&st Bari|Bari|IT|4|F|N|03-25|||||?|?|~|
Lucca Film Festival|Lucca|IT|4|F S|N|09-25|||||?|?|~|
Sardinia Film Festival|Sassari|IT|4|S|N|06-25|||||?|-|~|
Ischia Film Festival|Ischia|IT|4|F S D|N|06-28|||||?|?|~|
Taormina Film Festival|Taormina|IT|4|F|N|07-10|||||?|?|~|
Udine Far East Film Festival|Udine|IT|3|F|C|04-25|||||?|?|~|
Bolzano Film Festival|Bolzano|IT|4|F S D|N|04-10|||||?|?|~|
Milano Film Festival|Milan|IT|4|F S|N|10-05|||||?|?|~|
Visioni dal Mondo|Milan|IT|4|D|N|09-15|||||?|?|~|
Euganea Film Festival|Este|IT|4|S A|N|06-25|||||?|-|~|
Cortinametraggio|Cortina d'Ampezzo|IT|4|S|N|03-20|||||?|-|~|
Alice nella Città|Rome|IT|3|F S K|N|10-20|||||?|?|~|KIDS
Shorts International Film Festival Trieste|Trieste|IT|4|S|N|07-01|||||?|-|~|
Linz Crossing Europe Shorts|Linz|AT|4|S|N|04-30|||||?|-|~|
Diagonale Graz|Graz|AT|3|F S D|C|04-01|||||?|?|~|
Tricky Women|Vienna|AT|4|A S|N|03-10|||||?|-|~|WMN
Salzburg Dokumentarfilm Festival|Salzburg|AT|4|D|N|10-10|||||?|?|~|
Innsbruck International Film Festival|Innsbruck|AT|4|F S D|N|06-01|||||?|?|~|
Kurzfilm Festival Hamburg Mo&Friese|Hamburg|DE|4|S K|N|06-05|||||?|-|~|KIDS
Exground Filmfest|Wiesbaden|DE|4|F S|N|11-15|||||?|?|~|
Filmfestival Max Ophüls Shorts|Saarbrücken|DE|4|S|C|01-20|||||?|-|~|FIRST
Kassel Documentary Film and Video Festival|Kassel|DE|4|D X|N|11-15|||||?|?|~|
Duisburger Filmwoche|Duisburg|DE|4|D|C|11-05|||||?|?|~|
Biberacher Filmfestspiele|Biberach|DE|4|F S|N|11-01|||||?|?|~|
Braunschweig International Film Festival|Braunschweig|DE|4|F|N|11-05|||||?|?|~|
Achtung Berlin|Berlin|DE|4|F S D|C|04-20|||||?|?|~|
Unlimited Cologne European Short Film Festival|Cologne|DE|4|S|N|11-20|||||?|-|~|
Lichter Filmfest Frankfurt|Frankfurt|DE|4|F S|N|04-15|||||?|?|~|
DOK.fest München|Munich|DE|3|D|N|05-05|||||?|?|~|
Fünf Seen Filmfestival|Starnberg|DE|4|F|N|08-20|||||?|?|~|
Regensburg Short Film Week|Regensburg|DE|4|S|N|03-15|||||?|-|~|
Zürich Pink Apple|Zürich|CH|4|F S|N|04-30|||||?|?|~|LGBT
Solothurn Film Festival|Solothurn|CH|3|F S D|C|01-20|||||?|?|~|
Geneva International Film Festival|Geneva|CH|4|F V|N|11-05|||||?|?|~|
Black Movie Geneva|Geneva|CH|4|F|N|01-20|||||?|?|~|
Shnit Worldwide Shortfilmfestival|Bern|CH|4|S|N|10-05|||||?|-|~|
Bildrausch Basel|Basel|CH|4|F|N|06-15|||||?|?|~|
Kortfilmfestival Leuven Kids|Leuven|BE|4|S K|N|12-05|||||?|-|~|KIDS
Mons International Love Film Festival|Mons|BE|4|F|N|03-01|||||?|?|~|
Namur Francophone Film Festival|Namur|BE|3|F S|N|10-01|||||?|?|~|
Ostend Film Festival|Ostend|BE|4|F|N|09-10|||||?|?|~|
Netherlands Film Festival|Utrecht|NL|3|F S D|C|09-25|||||?|?|~|
Movies that Matter|The Hague|NL|4|F D|N|03-25|||||?|?|~|
Imagine Amsterdam Fantastic Film Festival|Amsterdam|NL|4|F S|N|04-15|||||?|?|~|GENRE
Shortcutz Amsterdam|Amsterdam|NL|4|S|N|01-15|||||?|-|~|
Kaboom Animation Festival|Amsterdam|NL|4|A S|N|03-20|||||?|-|~|
Luxembourg Discovery Zone|Luxembourg|LU|4|F|N|03-05|||||?|?|~|
Thessaloniki Short Film Festival (Psarou)|Thessaloniki|GR|4|S|N|06-15|||||?|-|~|
Athens International Film Festival|Athens|GR|3|F S|N|09-25|||||?|?|~|
Chania Film Festival|Chania|GR|4|F S|N|09-15|||||?|?|~|
Tirana International Film Festival|Tirana|AL|4|F S|N|11-20|||||?|?|~|
Prishtina International Film Festival|Pristina|XK|4|F S|N|09-20|||||?|?|~|
Mostar Film Festival|Mostar|BA|4|F S D|N|10-15|||||?|?|~|
Sofia Animation Film Festival (Golden Kuker)|Sofia|BG|4|A S|N|09-25|||||?|-|~|
In The Palace Short Film Festival|Balchik|BG|4|S|N|06-25|||||?|-|~|
Silver Lake International Film Festival|Bucharest|RO|4|S|N|09-15|||||?|-|~|
Kazan International Muslim Film Festival|Kazan|RU|4|F S D|N|09-05|||||?|?|~|
Almaty Film Festival|Almaty|KZ|4|F S|N|09-15|||||?|?|~|
Eurasia International Film Festival|Almaty|KZ|4|F|N|09-20|||||?|?|~|
Tashkent International Film Festival|Tashkent|UZ|4|F S|N|09-25|||||?|?|~|
Bishkek International Film Festival|Bishkek|KG|4|F S D|N|10-15|||||?|?|~|
Didor International Film Festival|Dushanbe|TJ|4|F S|N|10-20|||||?|?|~|
Baku International Short Film Festival|Baku|AZ|4|S|N|11-10|||||?|-|~|
Batumi International Art-House Film Festival|Batumi|GE|4|F S|N|09-20|||||?|?|~|
Ulaanbaatar International Film Festival|Ulaanbaatar|MN|4|F S|N|09-25|||||?|?|~|
Hainan Island International Film Festival|Sanya|CN|3|F|N|12-10|||||?|?|~|
Xi'an Silk Road International Film Festival|Xi'an|CN|4|F|N|09-20|||||?|?|~|
Changchun Film Festival|Changchun|CN|4|F|N|08-25|||||?|?|~|
Guangzhou International Documentary Film Festival|Guangzhou|CN|3|D|N|12-05|||||?|?|~|
Hong Kong Asian Film Festival|Hong Kong|HK|4|F|N|10-15|||||?|?|~|
Fresh Wave International Short Film Festival|Hong Kong|HK|4|S St|N|12-01|||||?|-|~|STU
Ifva Awards|Hong Kong|HK|4|S A X|N|03-25|||||?|-|~|
Macao International Film Festival|Macau|MO|4|F S|N|12-05|||||?|?|~|
Taipei Golden Horse Fantastic Film Festival|Taipei|TW|4|F|N|04-01|||||?|?|~|GENRE
Women Make Waves Taiwan|Taipei|TW|4|F S D|N|10-15|||||?|?|~|WMN
Seoul International Youth Film Festival|Seoul|KR|4|F S St K|N|08-20|||||?|?|~|KIDS
Indie Forum Seoul|Seoul|KR|4|F S|C|11-05|||||?|?|~|
Seoul Independent Film Festival|Seoul|KR|3|F S|C|11-30|||||?|?|~|
Seoul International Animation Festival (SICAF)|Seoul|KR|4|A S|N|05-25|||||?|-|~|
Ulju Mountain Film Festival|Ulsan|KR|4|F S D|N|09-25|||||?|?|~|
Jecheon International Music and Film Festival|Jecheon|KR|4|F M D|N|08-10|||||?|?|~|
Gangneung International Film Festival|Gangneung|KR|4|F S|N|10-25|||||?|?|~|
Pia Film Festival|Tokyo|JP|4|F S|C|09-10|||||?|?|~|FIRST
Tokyo International Short Film Festival|Tokyo|JP|4|S|N|06-10|||||?|-|~|
Hiroshima International Animation Festival|Hiroshima|JP|3|A S|N|08-20|||||?|-|~|BI
New Chitose Airport International Animation Festival|Sapporo|JP|4|A S|N|11-01|||||?|-|~|
Image Forum Festival|Tokyo|JP|4|X S|N|10-01|||||?|-|~|
Sapporo International Short Film Festival|Sapporo|JP|4|S|N|10-15|||||?|-|~|
Kyoto International Film and Art Festival|Kyoto|JP|4|F S|N|10-15|||||?|?|~|
Yubari International Fantastic Film Festival|Yubari|JP|4|F S|N|03-05|||||?|?|~|GENRE
Okinawa International Movie Festival|Naha|JP|4|F S|N|04-20|||||?|?|~|
World Film Carnival Singapore|Singapore|SG|4|F S|N|09-15|||||?|?|~|
Singapore Short Film Awards|Singapore|SG|4|S|C|10-05|||||?|-|~|
Asian Film Festival Barcelona|Barcelona|ES|4|F S|N|10-25|||||?|?|~|
Bangkok ASEAN Film Festival|Bangkok|TH|4|F S|N|09-10|||||?|?|~|
World Film Festival of Bangkok|Bangkok|TH|4|F|N|11-10|||||?|?|~|
Chiang Mai Documentary Arts Festival|Chiang Mai|TH|4|D|N|12-10|||||?|?|~|
Luang Prabang Film Festival|Luang Prabang|LA|4|F|N|12-05|||||?|?|~|
Yangon Film School Wathann Film Festival|Yangon|MM|4|S D|N|09-10|||||?|?|~|
Ho Chi Minh City International Film Festival|Ho Chi Minh City|VN|4|F S|N|04-10|||||?|?|~|
Balinale International Film Festival|Bali|ID|4|F S|N|06-05|||||?|?|~|
Festival Film Dokumenter Yogyakarta|Yogyakarta|ID|4|D|N|12-05|||||?|?|~|
Freedom Film Festival|Kuala Lumpur|MY|4|D S|N|10-01|||||?|?|~|
Malaysia Short Film Festival|Kuala Lumpur|MY|4|S|N|08-25|||||?|-|~|
Cinema One Originals|Manila|PH|4|F|C|11-10|||||?|?|~|
Pista ng Pelikulang Pilipino|Manila|PH|4|F|C|09-15|||||?|?|~|
Sydney Underground Film Festival|Sydney|AU|4|F S X|N|09-15|||||?|?|~|
Brisbane International Film Festival|Brisbane|AU|4|F S|N|10-05|||||?|?|~|
Melbourne Documentary Film Festival|Melbourne|AU|4|D|N|07-01|||||?|?|~|
Canberra Short Film Festival|Canberra|AU|4|S|N|09-20|||||?|-|~|
Tropfest|Sydney|AU|3|S|W|12-05|||||?|-|~|
Monster Fest|Melbourne|AU|4|F S|N|10-25|||||?|?|~|GENRE
Hobart Film Festival|Hobart|AU|4|F S|N|11-10|||||?|?|~|
CinefestOZ|Busselton|AU|4|F S|N|08-25|||||?|?|~|
Darwin International Film Festival|Darwin|AU|4|F S|N|09-15|||||?|?|~|
Show Me Shorts Kids|Auckland|NZ|4|S K|N|10-10|||||?|-|~|KIDS
Wellington Underground Film Festival|Wellington|NZ|4|S X|N|11-10|||||?|-|~|
Fiji Film Festival|Suva|FJ|4|F S|N|10-20|||||?|?|~|
Hawaii Shorts Festival|Honolulu|US|4|S|N|04-15|||||?|-|~|
Maoriland Film Festival|Ōtaki|NZ|4|F S D|N|03-20|||||?|?|~|
Lagos International Film Festival|Lagos|NG|4|F S|N|10-15|||||?|?|~|
Eko International Film Festival|Lagos|NG|4|F S D|N|11-01|||||?|?|~|
Abuja International Film Festival|Abuja|NG|4|F S|N|10-25|||||?|?|~|
Accra International Film Festival|Accra|GH|4|F S|N|09-25|||||?|?|~|
Nairobi Film Festival|Nairobi|KE|4|F S|N|03-20|||||?|?|~|
Lake International Pan African Film Festival|Kisumu|KE|4|F S D|N|11-01|||||?|?|~|
Amakula Kampala International Film Festival|Kampala|UG|4|F S D|N|10-20|||||?|?|~|
Ethiopia International Film Festival|Addis Ababa|ET|4|F S D|N|11-10|||||?|?|~|
Rwanda Film Festival|Kigali|RW|4|F S D|N|07-15|||||?|?|~|
Kenya International Film Festival|Nairobi|KE|4|F S D|N|10-15|||||?|?|~|
Lusaka International Film Festival|Lusaka|ZM|4|F S|N|09-20|||||?|?|~|
Silwerskerm Fees|Cape Town|ZA|4|F S|C|08-25|||||?|?|~|
Shnit Cape Town|Cape Town|ZA|4|S|N|10-05|||||?|-|~|
Out in Africa Film Festival|Johannesburg|ZA|4|F S|N|10-15|||||?|?|~|LGBT
Rapid Lion Film Festival|Johannesburg|ZA|4|F S|N|03-10|||||?|?|~|
Namibia Film Festival|Windhoek|NA|4|F S|N|11-10|||||?|?|~|
Botswana International Film Festival|Gaborone|BW|4|F S|N|08-20|||||?|?|~|
Mozambique Dockanema|Maputo|MZ|4|D|N|09-15|||||?|?|~|
Festival International du Film de Dakar|Dakar|SN|4|F S|N|11-20|||||?|?|~|
Festival Ecrans Noirs|Yaoundé|CM|4|F S D|N|07-10|||||?|?|~|
Clap Ivoire|Abidjan|CI|4|S|N|09-10|||||?|-|~|
Festival International du Film de Khouribga|Khouribga|MA|3|F|N|06-20|||||?|?|~|
Tangier Mediterranean Short Film Festival|Tangier|MA|4|S|N|10-01|||||?|-|~|
Tetouan Mediterranean Film Festival|Tetouan|MA|4|F S D|N|03-25|||||?|?|~|
Festival International du Film d'Animation de Meknès|Meknès|MA|4|A S|N|03-15|||||?|-|~|
Journées Cinématographiques de Béjaïa|Béjaïa|DZ|4|F S D|N|09-15|||||?|?|~|
Festival International du Film d'Oran|Oran|DZ|4|F S|N|07-25|||||?|?|~|
Alexandria Mediterranean Film Festival|Alexandria|EG|4|F S|N|10-05|||||?|?|~|
Aswan International Women Film Festival|Aswan|EG|4|F S D|N|02-25|||||?|?|~|WMN
Cairo International Film Festival for Children|Cairo|EG|4|F S A K|N|12-05|||||?|?|~|KIDS
Cairo Short Film Days|Cairo|EG|4|S|N|04-15|||||?|-|~|
Hammamet International Film Festival|Hammamet|TN|4|F S|N|07-20|||||?|?|~|
Festival International du Film Amateur de Kélibia|Kélibia|TN|4|S St|N|08-15|||||?|-|~|STU
Ventana Sur|Buenos Aires|AR|3|F|N|12-01|||||?|?|~|
Festival Internacional de Cine Independiente de Buenos Aires Shorts|Buenos Aires|AR|4|S|N|04-15|||||?|-|~|
Festival de Cine de Pinamar|Pinamar|AR|4|F|N|02-25|||||?|?|~|
Festival Internacional de Cine de Cosquín|Cosquín|AR|4|F S|N|09-25|||||?|?|~|
Festival Internacional de Cine de Montevideo Shorts|Montevideo|UY|4|S|N|04-10|||||?|-|~|
Festival de Brasília do Cinema Brasileiro|Brasília|BR|3|F S|C|09-20|||||?|?|~|
Mostra de Tiradentes|Tiradentes|BR|3|F S|C|01-25|||||?|?|~|
Festival do Rio Shorts|Rio de Janeiro|BR|4|S|N|10-10|||||?|-|~|
Curta Cinema Rio|Rio de Janeiro|BR|4|S|N|10-25|||||?|-|~|
Mix Brasil Festival|São Paulo|BR|4|F S|N|11-15|||||?|?|~|LGBT
Festival de Cinema de Vitória|Vitória|BR|4|F S|N|09-15|||||?|?|~|
Festival Internacional de Cine de Viña del Mar|Viña del Mar|CL|4|F S|N|10-25|||||?|?|~|
Festival de Cine de Lima Shorts|Lima|PE|4|S|N|08-08|||||?|-|~|
Festival Internacional de Cine de Bogotá|Bogotá|CO|4|F S|N|10-10|||||?|?|~|
Festival de Cine de Santa Fe de Antioquia|Santa Fe de Antioquia|CO|4|F S D|N|12-05|||||?|?|~|
Muestra Internacional Documental de Bogotá|Bogotá|CO|4|D|N|10-20|||||?|?|~|
Festival Internacional de Cine de Cali|Cali|CO|4|F S|N|11-05|||||?|?|~|
Ecuador EDOC|Quito|EC|4|D|N|05-15|||||?|?|~|
Festival de Cine de La Paz|La Paz|BO|4|F S|N|11-01|||||?|?|~|
Festival Internacional de Cine de Paraguay|Asunción|PY|4|F S|N|10-01|||||?|?|~|
Festival Internacional de Cine de Venezuela|Mérida|VE|4|F S|N|10-15|||||?|?|~|
Global Film Festival Santo Domingo|Santo Domingo|DO|4|F S|N|11-10|||||?|?|~|
Puerto Rico Queer Filmfest|San Juan|PR|4|F S|N|10-01|||||?|?|~|LGBT
Trinidad and Tobago Film Festival|Port of Spain|TT|4|F S D|N|09-20|||||?|?|~|
Jamaica Film Festival|Kingston|JM|4|F S|N|08-10|||||?|?|~|
Ícaro Festival Internacional de Cine en Centroamérica|Guatemala City|GT|4|F S D|N|11-01|||||?|?|~|
Festival Internacional de Cine de Morelia Shorts|Morelia|MX|4|S|C|10-25|||||?|-|~|
Shorts México|Mexico City|MX|4|S|N|10-05|||||?|-|~|
Festival Internacional de Cine de Los Cabos|Los Cabos|MX|4|F|N|11-10|||||?|?|~|
Festival Internacional de Cine de Monterrey|Monterrey|MX|4|F S|N|08-20|||||?|?|~|
DocsMX|Mexico City|MX|4|D|N|10-15|||||?|?|~|
Feratum Film Fest|Tlalpujahua|MX|4|F S|N|10-25|||||?|?|~|GENRE
Mórbido Fest|Mexico City|MX|4|F S|N|11-01|||||?|?|~|GENRE
Festival de Cine de Oaxaca|Oaxaca|MX|4|F S|N|10-15|||||?|?|~|
Toronto After Dark Film Festival|Toronto|CA|4|F S|N|10-15|||||?|?|~|GENRE
Atlantic Film Festival Shorts|Halifax|CA|4|S|N|09-15|||||?|-|~|
Ottawa International Film Festival|Ottawa|CA|4|F S|N|11-01|||||?|?|~|
Victoria Film Festival|Victoria|CA|4|F S D|N|02-05|||||?|?|~|
Saskatchewan Shorts|Regina|CA|4|S|N|05-10|||||?|-|~|
Winnipeg Real to Reel|Winnipeg|CA|4|F S K|N|03-01|||||?|?|~|KIDS
Vancouver Short Film Festival|Vancouver|CA|4|S|N|01-25|||||?|-|~|
Reel Asian Shorts|Toronto|CA|4|S|N|11-10|||||?|-|~|
Hot Docs Shorts|Toronto|CA|4|S D|C|04-25|||||?|?|~|
Fantasia Shorts|Montréal|CA|4|S|N|07-20|||||?|-|~|GENRE
Rendez-vous Québec Cinéma|Montréal|CA|4|F S|C|02-25|||||?|?|~|
Festival international du cinéma francophone en Acadie|Moncton|CA|4|F S|N|09-20|||||?|?|~|
Sudbury Cinéfest|Sudbury|CA|4|F S|N|09-15|||||?|?|~|
Yorkton Film Festival|Yorkton|CA|4|F S D|C|05-25|||||?|?|~|
Austin Film Festival Shorts|Austin|US|4|S|N|10-25|||||?|-|~|
Portland Film Festival|Portland|US|4|F S|N|10-10|||||?|?|~|
Port Townsend Film Festival|Port Townsend|US|4|F S|N|09-20|||||?|?|~|
Sidewalk Shorts|Birmingham|US|4|S|N|08-25|||||?|-|~|
Twin Cities Film Fest|Minneapolis|US|4|F S|N|10-20|||||?|?|~|
Kansas City FilmFest|Kansas City|US|4|F S|N|04-10|||||?|?|~|
Omaha Film Festival|Omaha|US|4|F S|N|03-05|||||?|?|~|
Boulder International Film Festival|Boulder|US|4|F S D|N|02-28|||||?|?|~|
Crested Butte Film Festival|Crested Butte|US|4|F S D|N|09-25|||||?|?|~|
Salt Lake City Film Festival|Salt Lake City|US|4|F S|N|08-15|||||?|?|~|
Phoenix Film Festival|Phoenix|US|4|F S|N|04-05|||||?|?|~|
Albuquerque Film and Music Experience|Albuquerque|US|4|F S M|N|06-01|||||?|?|~|
Santa Fe International Film Festival|Santa Fe|US|4|F S|N|10-15|||||?|?|~|
San Diego International Film Festival|San Diego|US|4|F S|N|10-15|||||?|?|~|
Sonoma International Film Festival|Sonoma|US|4|F S|N|03-25|||||?|?|~|
Napa Valley Film Festival|Napa|US|4|F S|N|11-10|||||?|?|~|
Mammoth Lakes Film Festival|Mammoth Lakes|US|4|F S|N|05-25|||||?|?|~|
Catalina Film Festival|Avalon|US|4|F S|N|09-25|||||?|?|~|
Burbank International Film Festival|Burbank|US|4|F S|N|09-10|||||?|?|~|
Hollywood Film Festival|Los Angeles|US|4|F S|N|10-10|||||?|?|~|
Los Angeles Asian Pacific Film Festival|Los Angeles|US|4|F S D|N|05-01|||||?|?|~|
Los Angeles Film Festival Shorts|Los Angeles|US|4|S|N|09-25|||||?|-|~|
Silicon Valley African Film Festival|San Jose|US|4|F S|N|10-05|||||?|?|~|
DisOrient Asian American Film Festival|Eugene|US|4|F S D|N|04-20|||||?|?|~|
Seattle Asian American Film Festival|Seattle|US|4|F S D|N|02-25|||||?|?|~|
Anchorage International Film Festival|Anchorage|US|4|F S D|N|12-05|||||?|?|~|
Big Muddy Film Festival|Carbondale|US|4|S X|N|02-25|||||?|-|~|
Chicago Underground Film Festival|Chicago|US|4|F S X|N|05-10|||||?|?|~|
Chicago Critics Film Festival|Chicago|US|4|F|N|05-15|||||?|?|~|
Detroit Shetown Film Festival|Detroit|US|4|F S|N|11-10|||||?|?|~|
Cleveland Shorts|Cleveland|US|4|S|N|04-01|||||?|-|~|
Pittsburgh Shorts|Pittsburgh|US|4|S|N|11-05|||||?|-|~|
Buffalo International Film Festival|Buffalo|US|4|F S|N|10-10|||||?|?|~|
Rochester International Film Festival|Rochester|US|4|S|N|05-01|||||?|-|~|
Woods Hole Film Festival|Woods Hole|US|4|F S|N|07-25|||||?|?|~|
Martha's Vineyard Film Festival|Martha's Vineyard|US|4|F S|N|03-15|||||?|?|~|
Maine International Film Festival|Waterville|US|4|F S|N|07-15|||||?|?|~|
Vermont International Film Festival|Burlington|US|4|F S D|N|10-20|||||?|?|~|
Boston Underground Film Festival|Boston|US|4|F S|N|03-25|||||?|?|~|GENRE
New Hampshire Film Festival|Portsmouth|US|4|F S D|N|10-15|||||?|?|~|
Hudson Valley Film Festival|Hudson Valley|US|4|F S|N|09-25|||||?|?|~|
Lower East Side Film Festival|New York|US|4|S|N|06-15|||||?|-|~|
Queens World Film Festival|New York|US|4|F S|N|03-15|||||?|?|~|
Harlem International Film Festival|New York|US|4|F S|N|05-10|||||?|?|~|
Bronx Independent Film Festival|New York|US|4|F S|N|10-10|||||?|?|~|
Big Apple Film Festival|New York|US|4|F S|N|11-05|||||?|?|~|
New York Shorts International Film Festival|New York|US|4|S|N|06-10|||||?|-|~|
Asian American International Film Festival|New York|US|4|F S|N|07-25|||||?|?|~|
Tribeca X|New York|US|4|S|N|06-10|||||?|-|~|
Garden State Film Festival|Asbury Park|US|4|F S|N|03-25|||||?|?|~|
Philadelphia Asian American Film Festival|Philadelphia|US|4|F S|N|11-10|||||?|?|~|
Baltimore International Black Film Festival|Baltimore|US|4|F S|N|09-25|||||?|?|~|
Maryland Film Festival|Baltimore|US|4|F S|N|05-01|||||?|?|~|
Virginia Film Festival|Charlottesville|US|4|F S D|N|10-25|||||?|?|~|
RiverRun International Film Festival|Winston-Salem|US|4|F S D|N|04-15|||||?|?|~|
Charlotte Film Festival|Charlotte|US|4|F S|N|09-25|||||?|?|~|
Charleston International Film Festival|Charleston|US|4|F S|N|04-25|||||?|?|~|
Tallahassee Film Festival|Tallahassee|US|4|F S|N|04-05|||||?|?|~|
Gasparilla International Film Festival|Tampa|US|4|F S|N|03-25|||||?|?|~|
Fort Lauderdale International Film Festival|Fort Lauderdale|US|4|F S|N|11-05|||||?|?|~|
Orlando Film Festival|Orlando|US|4|F S|N|10-20|||||?|?|~|
Macon Film Festival|Macon|US|4|F S|N|07-20|||||?|?|~|
Chattanooga Film Festival|Chattanooga|US|4|F S|N|06-20|||||?|?|~|GENRE
Knoxville Film Festival|Knoxville|US|4|F S|N|09-25|||||?|?|~|
Louisville's International Festival of Film|Louisville|US|4|F S|N|10-10|||||?|?|~|
Indianapolis Heartland Shorts|Indianapolis|US|4|S|N|10-10|||||?|-|~|
Columbus International Film and Video Festival|Columbus|US|4|F S D|N|11-10|||||?|?|~|
Cincinnati Film Festival|Cincinnati|US|4|F S|N|09-20|||||?|?|~|
Ozark Foothills FilmFest|Batesville|US|4|F S|N|04-01|||||?|?|~|
Hot Springs Short Film Day|Hot Springs|US|4|S D|N|10-15|||||?|?|~|
Little Rock Film Festival|Little Rock|US|4|F S|N|05-25|||||?|?|~|
New Orleans Shorts Fest|New Orleans|US|4|S|N|10-15|||||?|-|~|
Austin Asian American Film Festival|Austin|US|4|F S|N|11-10|||||?|?|~|
San Antonio Film Festival|San Antonio|US|4|F S|N|08-01|||||?|?|~|
Houston Asian Film Festival|Houston|US|4|F S|N|09-15|||||?|?|~|
Oklahoma deadCenter Film Festival|Oklahoma City|US|4|F S|N|06-10|||||?|?|~|
Tulsa American Film Festival|Tulsa|US|4|F S|N|10-25|||||?|?|~|
Denver Shorts|Denver|US|4|S|N|11-01|||||?|-|~|
Telluride MountainFilm Shorts|Telluride|US|4|S D|N|05-22|||||?|?|~|
Sun Valley Film Festival|Sun Valley|US|4|F S|N|03-28|||||?|?|~|
Missoula Big Sky Shorts|Missoula|US|4|S D|N|02-20|||||?|?|~|
Spokane International Film Festival|Spokane|US|4|F S|N|02-10|||||?|?|~|
Tacoma Film Festival|Tacoma|US|4|F S|N|10-05|||||?|?|~|
Eugene International Film Festival|Eugene|US|4|F S|N|10-15|||||?|?|~|
Women in Film Festival LA|Los Angeles|US|4|S|N|10-15|||||?|-|~|WMN
Athena Film Festival|New York|US|4|F S D|N|03-05|||||?|?|~|WMN
Seattle Queer Film Festival|Seattle|US|4|F S|N|10-15|||||?|?|~|LGBT
Reeling Chicago LGBTQ+ Film Festival|Chicago|US|4|F S|N|09-20|||||?|?|~|LGBT
Out on Film Atlanta|Atlanta|US|4|F S|N|09-25|||||?|?|~|LGBT
Image+Nation Montréal|Montréal|CA|4|F S|N|11-20|||||?|?|~|LGBT
Mardi Gras Film Festival|Sydney|AU|4|F S|N|02-20|||||?|?|~|LGBT
Queer Lisboa|Lisbon|PT|4|F S|N|09-20|||||?|?|~|LGBT
TLVFest|Tel Aviv|IL|4|F S|N|06-05|||||?|?|~|LGBT
Mix Copenhagen|Copenhagen|DK|4|F S|N|10-20|||||?|?|~|LGBT
Berlin Porn Film Festival Shorts|Berlin|DE|4|S X|N|10-25|||||?|-|~|LGBT
New York International Children's Film Festival|New York|US|3|F S A K|N|03-01|||||?|?|~|KIDS OQS OQA
TIFF Kids|Toronto|CA|4|F S K|N|04-10|||||?|?|~|KIDS
Zlín Junior Shorts|Zlín|CZ|4|S K|N|05-30|||||?|-|~|KIDS
Olympia International Film Festival for Children and Young People|Pyrgos|GR|4|F S K|N|12-05|||||?|?|~|KIDS
Lucas International Festival of Films for Children|Frankfurt|DE|4|F S K|N|09-25|||||?|?|~|KIDS
Kristiansand International Children's Film Festival|Kristiansand|NO|4|F S K|N|04-20|||||?|?|~|KIDS
Visions du Réel Shorts|Nyon|CH|4|S D|I|04-10|||||?|?|~|
Rhode Island Flickers Shorts|Providence|US|4|S|N|08-10|||||?|-|~|
Raw Science Film Festival|Los Angeles|US|4|F S D|N|11-20|||||?|?|~|
Wildscreen Festival|Bristol|GB|3|D S|N|10-15|||||?|?|~|
Jackson Wild|Jackson|US|3|D S|N|09-25|||||?|?|~|
International Wildlife Film Festival|Missoula|US|4|D S|N|04-15|||||?|?|~|
CMS Vatavaran Environment and Wildlife Film Festival|New Delhi|IN|4|D S|N|11-15|||||?|?|~|IN
Kendal Mountain Festival|Kendal|GB|4|D S|N|11-15|||||?|?|~|
Trento Film Festival|Trento|IT|4|D F S|N|04-28|||||?|?|~|
Ciclope Festival|Berlin|DE|4|S M|N|11-20|||||?|-|~|
Camden Shorts|Camden|US|4|S M|N|05-15|||||?|-|~|
Ciné-Musique Festival|Lausanne|CH|4|M S|N|09-15|||||?|-|~|
MVF International Music Video Festival|Rome|IT|4|M|N|11-25|||||?|-|~|
Bucharest Music Film Festival|Bucharest|RO|4|M D|N|06-15|||||?|?|~|
Dance on Camera Festival|New York|US|4|S X|N|02-10|||||?|-|~|
Cinedans Amsterdam|Amsterdam|NL|4|S X|N|12-05|||||?|-|~|
Venice Immersive|Venice|IT|2|V|W|08-27|||||?|-|~|
Tribeca Immersive|New York|US|3|V|W|06-04|||||?|-|~|
NewImages Festival|Paris|FR|4|V|N|06-15|||||?|-|~|
Kaohsiung VR Film Lab|Kaohsiung|TW|4|V|N|10-18|||||?|-|~|
Tampere Student Shorts|Tampere|FI|4|S St|N|03-05|||||?|-|~|STU
Fresh Film Fest Prague|Prague|CZ|4|S St|N|08-20|||||?|-|~|STU
International Student Film Festival Hollywood|Los Angeles|US|4|S St|N|11-05|||||?|-|~|STU
Busan Asian Short Film Festival Students|Busan|KR|4|S St|N|04-25|||||?|-|~|STU
Film Bazaar Co-Production Market|Goa|IN|3|F|N|11-20|||||?|?|~|IN`;

const COUNTRY = { BT: 'Bhutan', MV: 'Maldives', IQ: 'Iraq', KW: 'Kuwait', OM: 'Oman', BH: 'Bahrain', PS: 'Palestine', CY: 'Cyprus', MK: 'North Macedonia', ME: 'Montenegro', SK: 'Slovakia', HU: 'Hungary', BY: 'Belarus', AL: 'Albania', RU: 'Russia', KZ: 'Kazakhstan', UZ: 'Uzbekistan', KG: 'Kyrgyzstan', TJ: 'Tajikistan', AZ: 'Azerbaijan', MN: 'Mongolia', MO: 'Macau', LA: 'Laos', MM: 'Myanmar', FJ: 'Fiji', ET: 'Ethiopia', ZM: 'Zambia', NA: 'Namibia', BW: 'Botswana', MZ: 'Mozambique', SN: 'Senegal', CM: 'Cameroon', CI: "Côte d'Ivoire", DZ: 'Algeria', EC: 'Ecuador', BO: 'Bolivia', PY: 'Paraguay', VE: 'Venezuela', DO: 'Dominican Republic', PR: 'Puerto Rico', TT: 'Trinidad and Tobago', JM: 'Jamaica', GT: 'Guatemala', PK: 'Pakistan', BD: 'Bangladesh', LK: 'Sri Lanka', NP: 'Nepal', IR: 'Iran', IL: 'Israel', JO: 'Jordan', LB: 'Lebanon', TR: 'Türkiye', AE: 'UAE', NG: 'Nigeria', KE: 'Kenya', GH: 'Ghana', ZW: 'Zimbabwe', UG: 'Uganda', RW: 'Rwanda', CL: 'Chile', PE: 'Peru', UY: 'Uruguay', CR: 'Costa Rica', PA: 'Panama', TH: 'Thailand', VN: 'Vietnam', KH: 'Cambodia', MY: 'Malaysia', GE: 'Georgia', AM: 'Armenia', SI: 'Slovenia', RS: 'Serbia', BG: 'Bulgaria', LT: 'Lithuania', LV: 'Latvia', IS: 'Iceland', NO: 'Norway', LU: 'Luxembourg', XK: 'Kosovo', FR: 'France', DE: 'Germany', IT: 'Italy', CH: 'Switzerland', CZ: 'Czechia', ES: 'Spain', NL: 'Netherlands', US: 'USA', CA: 'Canada', GB: 'UK', KR: 'South Korea', JP: 'Japan', CN: 'China', SA: 'Saudi Arabia', DK: 'Denmark', BA: 'Bosnia', EE: 'Estonia', GR: 'Greece', SE: 'Sweden', FI: 'Finland', PL: 'Poland', AT: 'Austria', EG: 'Egypt', MA: 'Morocco', MX: 'Mexico', AR: 'Argentina', BR: 'Brazil', HK: 'Hong Kong', TW: 'Taiwan', SG: 'Singapore', IN: 'India', AU: 'Australia', ZA: 'South Africa', BF: 'Burkina Faso', TN: 'Tunisia', IE: 'Ireland', UA: 'Ukraine', HR: 'Croatia', RO: 'Romania', PT: 'Portugal', BE: 'Belgium', CU: 'Cuba', CO: 'Colombia', ID: 'Indonesia', PH: 'Philippines', QA: 'Qatar', NZ: 'New Zealand', TZ: 'Tanzania' };
const REGION = { Europe: 'FR DE IT CH CZ ES NL GB DK BA EE GR SE FI PL AT IE UA HR RO PT BE SI RS BG LT LV IS NO LU XK GE AM TR CY MK ME SK HU BY AL RU', 'North America': 'US CA MX CU PR', 'Latin America': 'MX AR BR CU CO CL PE UY CR PA EC BO PY VE DO PR TT JM GT', Asia: 'KR JP CN HK TW SG IN ID PH TH VN KH MY PK BD LK NP BT MV KZ UZ KG TJ AZ MN MO LA MM', 'India & South Asia': 'IN PK BD LK NP BT MV', 'Middle East & Africa': 'SA EG MA ZA BF TN QA TZ IR IL JO LB AE TR NG KE GH ZW UG RW IQ KW OM BH PS ET ZM NA BW MZ SN CM CI DZ', Oceania: 'AU NZ FJ' };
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
