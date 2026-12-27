// Rows of the research table, one panel a line; see parse.ts for the columns. `^` repeats the line above.
export default `
## Unilumin
# UpadIV
unilumin-upad-iv-15-mip|UpadIV 1.5 MIP|MIP, 27 scan|1.5|500|500|320|320|7.2|90|35|||||in|IP30|1200|7680|Unilumin spec sheet V1.2, 2026-04|V|Real pitch 1.5625
unilumin-upad-iv-15-vp|UpadIV 1.5 VP|VP, 10 scan|1.5|500|500|320|320|8.3|180|60|||||^|^|1500|15360|Unilumin spec sheet V1.1, 2026-05-14|^|Real pitch 1.5625; +/-15% power
unilumin-upad-iv-19c-16s|UpadIV1.9-C (16 scan)|curve, 16 scan|1.9|500|500|256|256|7.2|130||||||^|^|1200|7680|Unilumin product page, read 2026-12|^|
unilumin-upad-iv-19c-32s|UpadIV1.9-C (32 scan)|curve, 32 scan|1.9|500|500|256|256|7.2|120||||||^|^|800|3840|^|^|
unilumin-upad-iv-19s-16s|UpadIV1.9-S (16 scan)|S, 16 scan|1.9|500|500|256|256|7.7|130||||||^|^|1200|7680|^|^|
unilumin-upad-iv-19s-32s|UpadIV1.9-S (32 scan)|S, 32 scan|1.9|500|500|256|256|7.7|120|40|||||^|^|800|3840|Unilumin page and 32 scan sheet, read 2026-12|^|
unilumin-upad-iv-26-old|UPAD IV 2.6 (older)|older: 3840 Hz, 1000 nits|2.6|500|500|192|192|6.3|120|40|||||^|^|1000|^|Unilumin UpadIV manual, rev. to 2020, third-party copy|M|Only if the refresh rate confirms the older version
unilumin-upad-iv-26|UPAD IV 2.6 (SMD1515, V3.0)|current: 7680 Hz, 1200 nits|2.6|500|500|192|192|6.3|155|52|||||^|^|1200|7680|Unilumin spec sheet V3.0, 2023-05|V|Older version draws 120 W; if unknown use this
unilumin-upad-iv-26-ushield|UpadIV 2.6 U-shield|U-shield LED|2.6|500|500|192|192|6.3|135||||||^|^|1500|^|Unilumin product page, read 2026-12|^|
unilumin-upad-iv-26c-16s|UpadIV2.6-C (16 scan)|curve, 16 scan|2.6|500|500|192|192|7.2|155|52|||||^|^|1200|^|Unilumin spec sheet V1.1, 2023-05|^|Printed 150/155 W
unilumin-upad-iv-26c-8s|UpadIV2.6-C (8 scan)|curve, 8 scan|2.6|500|500|192|192|7.2|165|58|||||^|^|1500|^|Unilumin spec sheet V1.0, 2023-05|^|Printed 160/165 W
unilumin-upad-iv-2c-xr|UpadIV2-C XR|curve, XR|2.6|500|500|192|192|7.2|150|50|||||^|^|1200|^|Unilumin spec sheet V1.3, 2024-04|^|
unilumin-upad-iv-2s|UpadIV2-S|S|2.6|500|500|192|192|7.7|150|50|||||^|^|^|^|Unilumin spec sheet V1.2, 2024-10|^|A rental sheet gives 45 W average
unilumin-upad-iv-29|UpadIV2.9||2.9|500|500|168|168|6.3|120|40|||||^|^|800|2880|Unilumin UpadIV sheet, third-party copy|M|Older data; nits and Hz from the maker manual
unilumin-upad-iv-hb39|UpadIV HB3.9||3.9|500|1000|128|256|19|290|100|||||out|IP65||7680|Unilumin sheet V1.0, 2025-03-05|V|
unilumin-upad-iv-me0307|UpadIV ME0307|mesh|3.9|1000|1000|256|128|20|510|170|||||^|^|5000|^|Unilumin spec sheet V1.3, 2026-06-25|^|Pitch 3.9 x 7.8
unilumin-upad-iv-hb48|UpadIV HB4.8||4.8|500|1000|104|208|19|290|100|||||^|^||^|Unilumin sheet V1.0, 2025-03-05|^|px from the maker's pixel density; 128x256 is misprinted
unilumin-upad-iv-hb78|UpadIV HB7.8||7.8|500|1000|64|128|19|290|100|||||^|^||^|^|^|^
unilumin-upad-iv-me07|UpadIV ME07|mesh|7.8|1000|1000|128|128|23|530|175|||||^|^|5000|^|Unilumin spec sheet V0.1, 2024-03|^|Both 18 and 23 kg printed; higher used
# URM2.6-S
unilumin-urm26-s|URM2.6-S|flex|2.6|500|500|192|192|7.9|130|45|||||in|IP30|1100|^|Unilumin URM2.6-S sheet V1.3, 2025-02, third-party copy|M|
# URMIII
unilumin-urmiii-19|URMIII 1.9 (32 scan)|32 scan|1.9|500|500|256|256|7.3|120||||||^|^|800|^|Unilumin URMIII page, read 2026-12|V|
unilumin-urmiii-19-pro|URMIII 1.9 Pro|Pro, 16 scan|1.9|500|500|256|256|7.3|130|45|||||^|^|1000|^|Unilumin URMIII Pro sheet V1.1, 2025-06-18|^|
unilumin-urmiii-19pc|URMIII 1.9P C|cube / corner|1.9|500|500|256|256|7.9|140|46|||Neutrik TRUE1|100-240|^|^|||Unilumin sheet V3.0, 2025-10, third-party copy|M|8.0 kg with flight pins
unilumin-urmiii-26|URMIII 2.6 (24 scan)|24 scan|2.6|500|500|192|192|7.3|120||||||^|^|800|7680|Unilumin URMIII page, read 2026-12|V|
unilumin-urmiii-26-16s|URMIII 2.6 (16 scan)|16 scan|2.6|500|500|192|192|7.3|130|45|||||^|^|1000|^|Unilumin 16 scan sheet V1.2, 2025-06-18|^|
unilumin-urmiii-26-lightweight|URMIII 2.6 Lightweight|500x1000|2.6|500|1000|192|384|11.6|260|80|||||^|^|^|^|Unilumin U-shield sheet V0.1, 2026-05|^|SMD1515 sheet and page give 130 / 45 W; 260 used until confirmed
unilumin-urmiii-26-mk2-pro|URMIII 2.6 MK2 Pro|MK2 Pro|2.6|500|500|192|192|7.62|130|45||||100-240|^|^|||Unilumin sheet V0.1, 2024-02, third-party copy|M|7.8 kg with flight pins
unilumin-urmiii-26pc|URMIII 2.6P C|cube / corner|2.6|500|500|192|192|7.9|130|45|||Neutrik TRUE1|^|^|^|||Unilumin sheet V2.0, 2025-09, third-party copy|^|8.0 kg with flight pins
unilumin-urmiii-29|URMIII 2.9 indoor|500x500|2.9|500|500|168|168|7.3|120||||||^|^|800|7680|Unilumin URMIII page, read 2026-12|V|
unilumin-urmiii-29-tall|URMIII 2.9 indoor tall|500x1000|2.9|500|1000|168|336|12.5|240||||||^|^|^|^|^|^|
unilumin-urmiii-02|URMIII 02 outdoor|500x500|2.9|500|500|168|168|7.5|145|45|||||out|IP65|3500|^|Unilumin URMIII 02 sheet, 2025-06-18|^|
unilumin-urmiii-02-tall|URMIII 02 outdoor tall|500x1000|2.9|500|1000|168|336|13.2|290||||||^|^|^|^|Unilumin URMIII page, read 2026-12|^|
unilumin-urmiii-02-black-pro|URMIII 02 Black Pro|500x500|2.9|500|500|168|168|8|160|50|||||^|^|^|^|Unilumin URMIII 02 Black sheet, 2025-06-18|^|
unilumin-urmiii-02-black-pro-tall|URMIII 02 Black Pro tall|500x1000|2.9|500|1000|168|336|13.6|320||||||^|^|^|^|Unilumin URMIII page, read 2026-12|^|
unilumin-urmiii-03|URMIII 03 outdoor|current: 7680 Hz, 500x500|3.9|500|500|128|128|7.5|135|40|||||^|^|4500|^|Unilumin spec sheet V1.1, 2025-06-18|^|If the version is unknown, plan with 170 W
unilumin-urmiii-03-2022|URMIII 03 outdoor (2022 version)|older: 3840 Hz, 500x500|3.9|500|500|128|128|7.5|170|50||||100-240|^|^|^|3840|Unilumin URMIII brochure 2022, third-party copy|M|Same name as the current version
unilumin-urmiii-03-tall|URMIII 03 outdoor tall|current: 7680 Hz, 500x1000|3.9|500|1000|128|256|13.2|270|80|||||^|^|^|7680|Unilumin spec sheet V1.1, 2025-06-18|V|If the version is unknown, plan with 335 W
unilumin-urmiii-03-tall-2022|URMIII 03 outdoor tall (2022 version)|older: 3840 Hz, 500x1000|3.9|500|1000|128|256|13.2|335|100||||100-240|^|^|^|3840|Unilumin URMIII brochure 2022, third-party copy|M|Same name as the current version
unilumin-urmiii-03-black-tall|URMIII 03 Black tall|500x1000|3.9|500|1000|128|256|13.2|320|100|||||^|^|3500|7680|Unilumin spec sheet V1.2, 2025-09-28|V|
unilumin-urmiii-03-black-pro-tall|URMIII 03 Black Pro tall|500x1000, Pro|3.9|500|1000|128|256|13.6|320|100|||||^|^|4000|^|Unilumin spec sheet V1.2, 2025-07-28|^|
unilumin-urmiii-03p-bf-mk2|URMIII 03P BF MK2|BF MK2|3.9|500|500|128|128|7.5|160|53|||Neutrik TRUE1|100-240|^|^|||Unilumin sheet V2.0, 2025-09, third-party copy|M|
unilumin-urmiii-39|URMIII 3.9 indoor|500x500|3.9|500|500|128|128|7.3|120||||||in|IP30|800|7680|Unilumin URMIII page, read 2026-12|V|
unilumin-urmiii-39-tall|URMIII 3.9 indoor tall|500x1000|3.9|500|1000|128|256|12.5|240|70|||||^|^|^|^|Unilumin 3.9 sheet V1.1, 2025-06-18|^|
# USlim
unilumin-uslim-26|USlim 2.6|older|2.6|500|500|192|192|13|120|40||||100-240|^|^|1000|1920 to 2880|Unilumin USlim 2.6 sheet, 2020-04-17, third-party copy|M|Weight as printed
# XF
unilumin-xf19|XF1.9|floor capable|1.9|500|500|256|256|9|135|45||||||IP40|^|7680|Unilumin XF sheet V1.3, 2026-03-12|V|
unilumin-xf26|XF2.6|^|2.6|500|500|192|192|9|120|40||||||^|^|^|Unilumin XF sheet V1.0, 2025-02-24|^|
unilumin-xf03-matte|XF03 Matte|matte|3.9|500|500|128|128|10|135|45||||||IP65|^|^|Unilumin XF03 sheet V1.0, 2026-03-12|^|
`;
