// Rows of the research table, one panel a line; see parse.ts for the columns. `^` repeats the line above.
export default `
## ROE Visual
# Beryl
roe-br39-half|BR3.9 Half|500x500|3.9|500|500|128|128|8|180|90|||||out|IP65|4000|7680|ROE Beryl page, read 2026-12|V|
roe-br39|BR3.9|500x1000|3.9|500|1000|128|256|12|360|180|||||^|^|^|^|^|^|
# Black Marble
roe-bm2|BM2 Matte / BM2V2|floor|2.82|609.6|609.6|216|216|18.6|310|155||||||^|800|^|ROE Black Marble page, read 2026-12|^|White LED version 1700 nits
roe-bm4-glass|BM4 Glass|floor, glass|4.76|609.6|609.6|128|128|23.4|290|145|||||out|^|^|3840|ROE BM4 brochure, 2024-07-22|^|
roe-bm4-matte|BM4 Matte|floor, matte|4.76|609.6|609.6|128|128|17.5|290|145|||||^|^|2000|^|^|^|
roe-bm5-glass|BM5 Glass|floor, glass|5.769|600|600|104|104|18.3|270|135||||||^|800|^|ROE BM5 page, read 2026-12|^|
roe-bm5-matte|BM5 PC Matte|floor, matte|5.769|600|600|104|104|13.5|270|135||||||^|2000|^|^|^|
# Black Onyx
roe-bo2|BO2||2.84|500|500|176|176|9.35|160|80|20|10|TRUE1|100-240|in||||ROE BO/BP manual v1.8, 2023-10-08|M|Chain for 220 / 110 V, third-party copy
roe-bo3|BO3||3.47|500|500|144|144|9.35|170|85|20|10|^|^|^||||^|^|^
# Black Pearl
roe-bp2|BP2||2.84|500|500|176|176|9.35|160|80|20|10|^|^|^||||^|^|^
roe-bp2v2|BP2V2||2.84|500|500|176|176|9.35|190|95|||||^|IP40|1500|7680|ROE BP2V2 brochure, 2024-02-03|V|Manual chain 20 / 10 is above 16 A (17.3 A), not used
roe-bp3|BP3||3.91|500|500|128|128|8.7|170|85|20|10|TRUE1|100-240|^||||ROE BO/BP manual v1.8, 2023-10-08|M|Chain for 220 / 110 V, third-party copy
# Black Quartz
roe-bq39-half|BQ3.9 Half|half|3.9|500|500|128|128|9.8|190|85|||||out|IP65|5000|3840|ROE Black Quartz page, read 2026-12|V|
roe-bq39|BQ 3.9|full|3.9|500|1000|128|256|17.8|360|180|||||^|^|^|^|ROE Black Quartz brochure, 2024-07-22|^|22 kg with frame
roe-bq46-half|BQ4.6 Half|half|4.6|500|500|108|108|9.8|190|85|||||^|^|^|^|ROE Black Quartz page, read 2026-12|^|
roe-bq46|BQ 4.6|full|4.6|500|1000|108|216|17.8|370|185|||||^|^|^|^|ROE Black Quartz brochure, 2024-07-22|^|22 kg with frame
roe-bq62-half|BQ6.2 Half|half|6.25|500|500|80|80|9.8|230|115|||||^|^|^|7680|ROE Black Quartz page, read 2026-12|^|
roe-bq62|BQ 6.2|full|6.25|500|1000|80|160|17.8|450|225|||||^|^|^|^|ROE Black Quartz brochure, 2024-07-22|^|22 kg with frame
# Carbon (first generation)
roe-cb3|CB3|first generation|3.75|600|1200|160|320|13.2|540|270|||||in||1500||ROE Carbon brochure, 2020-11-03|^|
roe-cb5-4500|CB5 (4500 nits)|first generation, 4500 nits|5.77|600|1200|104|208|13.85|650|325|||||out||4500||^|^|Plan with this if the version is unknown
roe-cb5-6000|CB5 (6000 nits)|first generation, 6000 nits|5.77|600|1200|104|208|13.85|500|250|||||^||6000||^|^|
roe-cb8|CB8|first generation|8.33|600|1200|72|144|12.68|430|215|||||^||5000||^|^|
# Carbon MKII
roe-cb3-mkii-half|CB3 MKII Half|600x600|3.75|600|600|160|160|7.8|290|145||||||IP65|4500|7680|ROE CB MKII page, read 2026-12|^|
roe-cb3-mkii|CB3 MKII|600x1200|3.75|600|1200|160|320|14.4|600|300||||||^|^|^|ROE Carbon MKII brochure, 2026-04-01|^|
roe-cb5-mkii-half|CB5 MKII Half|600x600|5.77|600|600|104|104|7.2|250|125||||||^|6000|^|ROE CB MKII page, read 2026-12|^|
roe-cb5-mkii|CB5 MKII|600x1200|5.77|600|1200|104|208|13.6|480|240||||||^|^|^|ROE Carbon MKII brochure, 2026-04-01|^|The first generation draws more
roe-cb5-mkii-rgbca|CB5 MKII RGBCA|full spectrum|5.77|600|1200|104|208|15.5|300|150||||||^|4400|^|ROE full spectrum page, read 2026-12|^|
roe-cb5-mkii-rgbw|CB5 MKII RGBW|^|5.77|600|1200|104|208|17.5|750|375||||||IP40|3200|^|^|^|
roe-cb8-mkii-half|CB8 MKII Half|600x600|8.33|600|600|72|72|6|260|130||||||IP65|6000|^|ROE CB MKII page, read 2026-12|^|
roe-cb8-mkii|CB8 MKII|600x1200|8.33|600|1200|72|144|11|530|260||||||^|^|^|ROE Carbon MKII brochure, 2026-04-01|^|
# Coral
roe-coral-s09|S0.9||0.93|600|337.5|640|360|5.4|60|30|||||||1000|^|ROE Coral page, read 2026-12|^|
roe-coral-s12|S1.2||1.25|600|337.5|480|270|5.4|60|30|||||||^|^|^|^|
roe-coral-s15|S1.5||1.56|600|337.5|384|216|5.4|60|30|||||||^|^|^|^|
# Denali
roe-dl07|DL0.7||0.78|600|337.5|768|432|5.5|70|35|||||||^|^|ROE Denali page, read 2026-12|^|
roe-dl09|DL0.9||0.93|600|337.5|640|360|5.5|95|48|||||||^|^|^|^|
roe-dl12|DL1.2||1.2|600|337.5|480|270|5.5|100|50|||||||^|^|^|^|Real pitch 1.25 (printed 1.2)
# Diamond
roe-dm26|DM2.6||2.6|500|500|192|192|5.76|180|90|||||in|IP40|1500|3840|ROE Diamond brochure, 2023-06-30|^|
roe-dm39|DM3.9||3.906|500|500|128|128|5.76|150|80|||||^|^|^|^|^|^|
# Graphite
roe-gp19-half|GP1.9 Half|500x500|1.953|500|500|256|256|5.51|125|62||||||^|^||ROE Graphite page, read 2026-12|^|
roe-gp19|GP1.9 (4 in 1)|500x1000|1.953|500|1000|256|512|9.32|250|125||||||^|^|7680|^|^|
roe-gp26-half|GP2.6 Half|500x500|2.604|500|500|192|192|5.2|160|80||||||^|^||^|^|
roe-gp26-4in1-half|GP2.6 Half (4 in 1)|500x500, 4 in 1|2.604|500|500|192|192|5.1|125|62||||||^|^||^|^|
roe-gp26|GP2.6|500x1000|2.6|500|1000|192|384|9|320|160|||||in|^|^||ROE Graphite brochure, 2026-03-13|^|
roe-gp26-4in1|GP2.6 (4 in 1)|500x1000, 4 in 1|2.6|500|1000|192|384|8.6|250|125|||||^|^|^||^|^|
roe-gp31-half|GP3.1 Half|500x500|3.125|500|500|160|160|5.2|160|80||||||^|^||ROE Graphite page, read 2026-12|^|
roe-gp31|GP3.1|500x1000|3.125|500|1000|160|320|9|320|160|||||in|^|^||ROE Graphite brochure, 2026-03-13|^|
roe-gp39-half|GP3.9 Half|500x500|3.91|500|500|128|128|5.2|160|80||||||^|^||ROE Graphite page, read 2026-12|^|
roe-gp39|GP3.9|500x1000|3.91|500|1000|128|256|9|320|160|||||in|^|^||ROE Graphite brochure, 2026-03-13|^|
# Jet
roe-jt19|JT1.9 GOB||1.95|500|500|256|256|6.1|140|70||||||^|1000|7680|ROE Jet page, read 2026-12|^|
roe-jt22-half|JT2.2 Half|500x500|2.2|500|500|224|224|6|140|70||||||^|^|^|^|^|
roe-jt22|JT2.2|500x1000|2.2|500|1000|224|448|10.8|280|140||||||^|^|^|^|^|
roe-jt26-half|JT2.6 Half|500x500|2.604|500|500|192|192|5.8|140|70||||||^|1300|^|^|^|
roe-jt26|JT2.6|500x1000|2.604|500|1000|192|384|10.3|280|140||||||^|^|^|^|^|
roe-jt31-half|JT3.1 Half|500x500|3.125|500|500|160|160|5.8|140|70||||||^|^|^|^|^|
roe-jt31|JT3.1|500x1000|3.125|500|1000|160|320|10.3|280|140||||||^|^|^|^|^|
roe-jt39-half|JT3.9 Half|500x500|3.91|500|500|128|128|5.8|145|72.5||||||^|^|^|^|^|
roe-jt39|JT3.9|500x1000|3.91|500|1000|128|256|10.3|290|145||||||^|^|^|^|^|
# Meru
roe-mr15-half|MR1.5 Half|500x500|1.56|500|500|320|320|7.4|160|80||||||^|1000|3840|ROE Meru page, read 2026-12|^|
roe-mr15|MR1.5|500x1000|1.56|500|1000|320|640|14.8|320|160||||||^|^|^|^|^|
roe-mr-c19|MR-C1.9|curve|1.9|500|500|256|256|6|150|75||||||^|^|7680|^|^|Real pitch 1.95
roe-mr19-half|MR1.9 Half|500x500|1.9|500|500|256|256|7.4|150|75||||||^|^|^|^|^|^
roe-mr19|MR1.9|500x1000|1.9|500|1000|256|512|14.8|300|150||||||^|^|^|^|^|^
roe-mr26-half|MR2.6 Half|500x500|2.6|500|500|192|192|7.4|115|58||||||^|1200|^|^|^|
roe-mr26|MR2.6|500x1000|2.6|500|1000|192|384|14.8|230|115||||||^|^|^|^|^|
roe-mr39-half|MR3.9 Half|500x500|3.9|500|500|128|128|7.4|115|58||||||^|1000|^|^|^|
roe-mr39|MR3.9|500x1000|3.9|500|1000|128|256|14.8|230|115||||||^|^|^|^|^|
# Ruby
roe-rb12|RB1.2||1.25|500|500|400|400|8.24|210|105||||||^|800|^|ROE Ruby page, read 2026-12|^|
roe-rb12f|RB1.2F||1.25|500|500|400|400|8.54|140|70||||||^|1500|^|^|^|
roe-rb15f|RB1.5F|new: 8.16 kg, 1500 nits|1.56|500|500|320|320|8.16|140|70||||||^|^|^|^|^|If the version is unknown, plan with 240 W (old entry)
roe-rb15f-2023|RB1.5F (2023 version)|old: 9.06 kg, 1000 nits, 1010 LED|1.56|500|500|320|320|9.06|240|120|||||in||1000||ROE Ruby all specification, 2023-01-14|^|Same model name as the new version
roe-rb-c15f|RB-C1.5F|curve|1.56|500|500|320|320|8.58|140|70||||||IP40|1500|7680|ROE Ruby page, read 2026-12|^|
roe-rb19f|RB1.9F DS|new: 8.3 kg, 1500 nits|1.95|500|500|256|256|8.3|140|70|||||in|^|^|^|ROE Ruby brochure, 2025-09-11|^|If the version is unknown, plan with 240 W (old entry)
roe-rb19f-2023|RB1.9F (2023 version)|old: 8.6 kg, 1100 nits, 1010 LED|1.95|500|500|256|256|8.6|240|120|||||^||1100||ROE Ruby all specification, 2023-01-14|^|Same model name as the new version
roe-rb19bv2|RB1.9BV2||1.95|500|500|256|256|8.46|160|80||||||IP40|1500|7680|ROE Ruby page, read 2026-12|^|
roe-rb-c19bv2|RB-C1.9BV2|curve|1.95|500|500|256|256|8.4|160|80|||||in|^|^|^|ROE Ruby brochure, 2025-09-11|^|
roe-rb-c19f|RB-C1.9F|^|1.95|500|500|256|256|8.5|140|70||||||^|^|^|ROE Ruby page, read 2026-12|^|
roe-rb22|RB2.2||2.23|500|500|224|224|8.24|160|80||||||^|^|^|^|^|
roe-rb22f|RB2.2F||2.23|500|500|224|224|8.24|190|95||||||^|2000|^|^|^|VP brochure 2025-08 gives 140 / 70 W
roe-rb22f-deepsky|RB2.2F Deepsky|Deepsky|2.23|500|500|224|224|8.92|210|105||||||^|^|15360|^|^|
roe-rb-b22f|RB-B2.2F|cube|2.23|500|500|224|224|8.9|190|95||||||^|^|7680|^|^|
roe-rb-c22f|RB-C2.2F|curve|2.23|500|500|224|224|8.4|190|95||||||^|^|^|^|^|
roe-rb26|RB2.6||2.604|500|500|192|192|8.5|160|80||||||^|1500|^|^|^|
roe-rb26f|RB2.6F||2.6|500|500|192|192|8.1|215|110|||||in|^|2500|^|^|^|Brochures of 2023 and 2025 give 210 / 105 W; higher used
roe-rb-b26|RB-B 2.6|cube|2.6|500|500|192|192|9.08|160|80|||||^|^|1500|^|ROE Ruby brochure, 2025-09-11|^|Weight printed as estimated
roe-rb-b26f|RB-B2.6F|cube, high bright|2.604|500|500|192|192|8.7|215|110||||||^|2500|^|ROE Ruby page, read 2026-12|^|
roe-rb-c26|RB-C2.6|curve|2.604|500|500|192|192|8.3|160|80||||||^|1500|^|^|^|
roe-rb-c26f|RB-C 2.6F|curve, high bright|2.6|500|500|192|192|8.32|210|105|||||in|^|2500|^|ROE Ruby brochure, 2025-09-11|^|
# Sierra
roe-sr12|SR1.2||1.25|600|337.5|480|270|5.7|100|50||||||^|1000|3840|ROE Sierra page, read 2026-12|^|
roe-sr15|SR1.5||1.56|600|337.5|384|216|5.7|80|40||||||^|^|7680|^|^|
roe-sr15f|SR1.5F||1.56|600|337.5|384|216|5.7|70|35||||||^|^|^|^|^|
# Strip
roe-strip-rs30|RS30|30 cm strip||300|30|32|2|0.99|10|5||||||IP65|7000|6000|ROE Strip page, read 2026-12|^|Pitch not stated; printed as 2x32 px
roe-strip-rs120|RS120|120 cm strip||1200|30|128|2|1.2|40|20||||||^|^|^|^|^|Pitch not stated; printed as 2x128 px
# Topaz
roe-topaz-15|Topaz 1.5||1.56|500|500|320|320|8.16|160|80|||||in|IP40|1500|7680|ROE Topaz brochure, 2025-05-08|^|
roe-topaz-c15|Topaz-C 1.5|curve|1.56|500|500|320|320|8.5|160|80|||||^|^|^|^|^|^|
roe-topaz-19|Topaz 1.9|4 in 1|1.95|500|500|256|256|8.3|140|70|||||^|^|^|^|^|^|The SMD version draws 160 W; if unknown use 160
roe-tp19-smd|Topaz TP1.9 SMD|SMD|1.95|500|500|256|256|8.3|160|80||||||^|^|^|ROE Topaz page, read 2026-12|^|
roe-topaz-b19|Topaz-B 1.9|cube|1.95|500|500|256|256|8.9|140|70|||||in|^|^|^|ROE Topaz brochure, 2025-05-08|^|
roe-topaz-c19|Topaz-C 1.9|curve|1.95|500|500|256|256|8.5|140|70|||||^|^|^|^|^|^|
roe-topaz-22|Topaz 2.2||2.23|500|500|224|224|8|160|80|||||^|^|^|^|^|^|
roe-topaz-b22|Topaz-B 2.2|cube|2.23|500|500|224|224|9.08|160|80|||||^|^|^|^|^|^|
roe-topaz-c22|Topaz-C 2.2|curve|2.23|500|500|224|224|8.4|160|80|||||^|^|^|^|^|^|
roe-topaz-26|Topaz 2.6||2.6|500|500|192|192|8|140|70|||||^|^|^|^|^|^|
roe-topaz-b26|Topaz-B 2.6|cube|2.6|500|500|192|192|9.08|140|70|||||^|^|^|^|^|^|
roe-topaz-c26|Topaz-C 2.6|curve|2.6|500|500|192|192|8.3|140|70|||||^|^|^|^|^|^|
# Vanish
roe-v5s-mkii|Vanish MKII V5S|MKII|5.6|1000|1000|176|176|10.9|420|210||||||^|2000|3840|ROE Vanish page, read 2026-12|^|
roe-v5s-first|V5S (first version)|first version|5.68|1000|1000|176|176|10.78|420|210|||||||^||ROE Vanish brochure, 2023-07-31|^|
roe-v8s-first|V8S (first version)|^|8.9|1000|1000|112|112|9.4|440|220|||||||3500||^|^|
roe-v8s-mkii|Vanish MKII V8S|MKII|8.9|1000|1000|112|112|9.6|460|230||||||IP40|^|3840|ROE Vanish page, read 2026-12|^|
roe-v8t|V8T|1000x1000|8.9|1000|1000|112|112|18.2|480|240|||||out|IP65|4000|^|ROE V8T brochure, 2025-06-18|^|Panels per circuit not verified
roe-v8t-h|V8T-H|1000x500|8.9|1000|500|112|56|11.22|260|130|||||^|^|^|^|^|^|
roe-v8t-v|V8T-V|500x1000|8.9|500|1000|56|112|14.56|260|130|||||^|^|^|^|^|^|
# Vanish Air
roe-vai|VAI|indoor|6.94|1000|1000|144|144|8.7|650|325||||||IP40|^|7680|ROE Vanish Air page, read 2026-12|^|
roe-vao|VAO|outdoor|6.94|1000|1000|144|144|11.8|650|325||||||IP65|^|^|^|^|
# Vanish ST
roe-v4st|V4ST|1000x1000|4.6|1000|1000|216|216|34.5|700|350||||||^|5000|^|ROE Vanish ST page, read 2026-12|^|
roe-v4st-h|V4ST-H|1000x500|4.6|1000|500|216|108|21.5|350|175||||||^|^|^|^|^|
roe-v4st-q|V4ST-Q|500x500|4.6|500|500|108|108|14.5|180|90||||||^|^|^|^|^|
roe-v4st-v|V4ST-V|500x1000|4.6|500|1000|108|216|22.5|350|175||||||^|^|^|^|^|
roe-v6st|V6ST|1000x1000|6.94|1000|1000|144|144|34.3|700|350||||||^|^|^|^|^|
roe-v6st-h|V6ST-H|1000x500|6.94|1000|500|144|72|21.2|350|175||||||^|^|^|^|^|
roe-v6st-q|V6ST-Q|500x500|6.94|500|500|72|72|14.3|180|90||||||^|^|^|^|^|
roe-v6st-v|V6ST-V|500x1000|6.94|500|1000|72|144|22.2|350|175||||||^|^|^|^|^|
`;
