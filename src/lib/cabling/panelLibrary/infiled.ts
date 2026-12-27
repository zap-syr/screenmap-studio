// Rows of the research table, one panel a line; see parse.ts for the columns. `^` repeats the line above.
export default `
## INFiLED
# AMT
infiled-amt59|ORAMT5.9||5.95|1000|1000|168|168|22.4|660|220||||100-240||IP65|5000|7680|INFiLED AMT brochure, 2025-07|V|28 kg with wind brace
infiled-amt83|ORAMT8.3|mesh|8.33|1000|1000|120|120|15.5|500|166||||^||^|^|3840|^|^|21.5 kg with wind brace
# AP
infiled-ap-irap25|IRAP2.5||2.5|500|1000|200|400|9.1|285|95||||^||IP30|1000|7680|INFiLED AP brochure, 2023-01|^|W calculated from W/m2
infiled-ap-irap391|IRAP3.91||3.91|500|1000|128|256|8.9|285|95||||^||^|^|^|^|^|^
infiled-ap-orap391|ORAP3.91||3.91|500|1000|128|256|8.7|300|100||||^||IP65|5000|^|^|^|^
infiled-ap-orap48|ORAP4.8||4.81|500|1000|104|208|8.7|300|100||||^||^|^|3840|^|^|^
infiled-ap-orap69|ORAP6.9||6.95|500|1000|72|144|8.7|300|100||||^||^|^|7680|^|^|^
infiled-ap-orap89|ORAP8.9||8.92|500|1000|56|112|8.7|300|100||||^||^|4000|3840|^|^|^
# AR (first generation)
infiled-ar-irar297|IRAR2.97|first generation|2.97|500|1000|168|336|14|270|90||||^||IP30|1200|2880|INFiLED AR V2 brochure, 2023-01|^|
infiled-ar-irar347|IRAR3.47|^|3.47|500|1000|144|288|12.46|270|90||||^||^|^|3840|^|^|
infiled-ar-irar391|IRAR3.91|first generation, 66 mm deep|3.91|500|1000|128|256|12.46|270|90||||^||^|^|^|^|^|mk2 is 82 mm deep and draws up to 360 W
infiled-ar-irar391-vss|IRAR3.91-VSS|XR ceiling|3.91|500|1000|128|256|11.5|270|90||||^||^|5000|7680|^|^|
infiled-ar-orar391|ORAR3.91|first generation|3.91|500|1000|128|256|12.46|270|90||||^||IP65|^|3840|^|^|
infiled-ar-orar391-plus|ORAR3.91Plus|first generation, Plus|3.91|500|1000|128|256|12.46|330|110||||^||^|4000|^|^|^|
infiled-ar-orar463|ORAR4.63|first generation|4.63|500|1000|108|216|12.7|270|90||||^||^|5000|^|^|^|
infiled-ar-orar463-plus|ORAR4.63Plus|first generation, Plus|4.63|500|1000|108|216|12.7|330|110||||^||^|4000|^|^|^|
infiled-ar-irar481|IRAR4.81|first generation|4.81|500|1000|104|208|12.3|270|90||||^||IP30|1200|^|^|^|
infiled-ar-irar59|IRAR5.9|^|5.91|500|1000|84|168|12.5|270|90||||^||^|1000|^|^|^|
infiled-ar-irar595-vss|IRAR5.95-VSS|XR ceiling|5.95|500|1000|84|168|11.5|300|100||||^||^|5000|7680|^|^|
infiled-ar-orar595|ORAR5.95|first generation|5.95|500|1000|84|168|12.6|270|90||||^||IP65|^|3840|^|^|
infiled-ar-irar69|IRAR6.9|^|6.91|500|1000|72|144|12.5|270|90||||^||IP30|1000|^|^|^|
infiled-ar-irar781|IRAR7.81|^|7.81|500|1000|64|128|11.7|270|90||||^||^|^|^|^|^|
# ARmk2
infiled-irar297-mk2|IRAR2.97mk2||2.97|500|1000|168|336|12.5|360|120||||^||^|^|^|INFiLED ARmk2 brochure, 2025-01|^|
infiled-orar297-mk2|ORAR2.97mk2||2.97|500|1000|168|336|13.5|360|120||||^||IP65|5000|7680|^|^|
infiled-or39-mk2-mini|ORAR3.9mk2 Ultra mini|500x500|3.9|500|500|128|128|8|180|60||||^|out|^|^|^|INFiLED product page, read 2026-12|^|
infiled-or39-mk2|ORAR3.9mk2 Ultra|500x1000|3.9|500|1000|128|256|12.5|360|120||||^|^|^|^|^|^|^|
infiled-irar391-mk2|IRAR3.91mk2|no AD suffix, 3840 Hz|3.91|500|1000|128|256|12.5|360|120||||^|in|IP30|1000|3840|INFiLED ARmk2 brochure, 2025-01|^|If the version is unknown, plan with this 360 W
infiled-irar391-mk2-ad|IRAR3.91mk2 AD-ENV1.0|AD suffix, 7680 Hz, scan 1/8|3.91|500|1000|128|256|12.5|275|92||||^|^|^|5000|7680|INFiLED product page, read 2026-12|^|Only for the AD-ENV1.0 version
infiled-or39-mk2-turbo-mini|ORAR3.9mk2 Turbo mini|500x500|3.91|500|500|128|128|8|180|60||||^|out|IP65|^|^|INFiLED ARmk2 brochure, 2023-11|^|
infiled-or39-mk2-turbo|ORAR3.9mk2 Turbo|500x1000|3.91|500|1000|128|256|12.5|360|120||||^|^|^|^|^|^|^|
infiled-orar463-mk2|ORAR4.63mk2||4.63|500|1000|108|216|12.7|360|120||||^||^|^|^|INFiLED ARmk2 brochure, 2025-01|^|
infiled-irar481-mk2|IRAR4.81mk2||4.81|500|1000|104|208|12.5|360|120||||^||IP30|1000|3840|^|^|
infiled-orar595-mk2|ORAR5.95mk2||5.95|500|1000|84|168|12.6|360|120||||^||IP65|5000|7680|^|^|
infiled-orar781-mk2|ORAR7.81mk2||7.81|500|1000|64|128|12.5|360|120||||^||^|^|^|^|^|
# Black Widow
infiled-bw39|ORBW3.9 (AMT3.9)||3.91|1000|1000|256|256|23.4|660|220||||^||^|4000|^|INFiLED Black Widow brochure, 2025-11|^|29 kg with wind brace (older page: 29.5 kg)
infiled-bw46|ORBW4.6||4.63|1000|1000|216|216|23.4|660|220||||^||^|^|^|^|^|29 kg with wind brace
infiled-bw78|ORBW7.8|mesh|7.81|1000|1000|128|128|20.7|720|240||||^||^|3600|^|^|^|26.3 kg with wind brace
# DB
infiled-db15m4|IRDB1.5m4|mini|1.56|500|500|320|320|8.8|150|50||||^||IP30|600|3840|INFiLED DB brochure, 2023-01|^|
infiled-db19m4|IRDB1.9m4|^|1.95|500|500|256|256|8.8|150|50||||^||^|800|^|^|^|
infiled-db19|IRDB1.9||1.95|500|500|256|256|8.8|150|50||||^||^|600 to 800|^|^|^|
infiled-db19-vss|IRDB1.95-VSS|XR|1.95|500|500|256|256|8.8|180|60||||^||^|1200 to 2000|7680|^|^|
infiled-db23|IRDB2.3||2.31|500|500|216|216|8.8|150|50||||^||^|1000 to 1200|3840|^|^|
infiled-db23-vss|IRDB2.3-VSS|XR|2.31|500|500|216|216|8.8|180|60||||^||^|1200 to 2000|7680|^|^|
infiled-db26|IRDB2.6||2.6|500|500|192|192|8.8|150|50||||^||^|1000 to 1200|3840|^|^|
infiled-db26-vss|IRDB2.6-VSS|XR|2.6|500|500|192|192|8.8|180|60||||^||^|1200 to 2000|7680|^|^|
infiled-db28|IRDB2.8||2.84|500|500|176|176|8.8|150|50||||^||^|1200|3840|^|^|
infiled-db28-vss|IRDB2.8-VSS|XR|2.84|500|500|176|176|8.8|180|60||||^||^|1200 to 2000|7680|^|^|
infiled-db34|IRDB3.4||3.47|500|500|144|144|8.8|150|50||||^||^|1000 to 1800|3840|^|^|
# DFmk2
infiled-df26-mk2|ORDF2.6mk2|floor|2.6|500|500|192|192|10.5|210|70||||^||^|1200|7680|INFiLED DFmk2 brochure, 2023-03|^|OR model printed with IP30
infiled-df39-mk2|ORDF3.9mk2|^|3.91|500|500|128|128|10.91|180|60||||^||IP65|3000|3840|^|^|
infiled-df39-mk2-vss|ORDF3.9mk2-VSS|XR floor|3.91|500|500|128|128|10.91|180|60||||^||^|1500|7680|^|^|
infiled-df59-mk2|ORDF5.9mk2|floor|5.95|500|500|84|84|11.4|180|60||||^||^|3000|3840|^|^|
infiled-df78-mk2|ORDF7.8mk2|^|7.81|500|500|64|64|11.4|180|60||||^||^|^|^|^|^|
# EZmk2
infiled-ez156-mk2|IREZ1.56||1.56|500|500|320|320|6.5|150|50||||^||IP30|1200|7680|INFiLED EZmk2 brochure, 2025-06|^|
infiled-ez19-mk2|IREZ1.9|also Lite|1.95|500|500|256|256|5.9|150|50||||^||^|1000|^|^|^|
infiled-ez26-mk2|IREZ2.6|^|2.6|500|500|192|192|5.9|150|50||||^||^|1200|^|^|^|
# GXII
infiled-gx195|GX1.95||1.95|500|1000|256|512|13.5|260|87||||200-240||^|800 to 1000|3840 to 7680|INFiLED GXII brochure, 2023-03|^|200-240 V only
infiled-gx25|GX2.5||2.5|500|1000|200|400|13.5|300|100||||^||^|1000|^|^|^|^
infiled-gx26|GX2.6||2.6|500|1000|192|384|14.5|360|120||||^||^|1500|7680|^|^|^
infiled-gx297|GX2.97||2.97|500|1000|168|336|13.5|300|100||||^||^|1000|3840|^|^|^
infiled-gx391|GX3.91 indoor|indoor|3.91|500|1000|128|256|13.5|300|100||||^|in|^|^|^|^|^|^
infiled-gx391-outdoor|GX3.91 outdoor|outdoor|3.91|500|1000|128|256|13.5|340|113||||^|out|IP65/IP54|5000|^|^|^|^
infiled-gx463-outdoor|GX4.63 outdoor|^|4.63|500|1000|108|216|13.5|340|113||||^|^|^|^|^|^|^|^
infiled-gx481|GX4.81||4.81|500|1000|104|208|13.5|300|100||||^||IP30|1000|^|^|^|^
infiled-gx595-outdoor|GX5.95 outdoor|outdoor|5.95|500|1000|84|168|13.5|340|113||||^|out|IP65/IP54|5000|^|^|^|^
infiled-gx694-outdoor|GX6.94 outdoor|^|6.94|500|1000|72|144|13.5|340|113||||^|^|^|^|^|^|^|^
# RS
infiled-rs25-lite|IRRS2.50-Lite|Lite|2.5|500|1000|200|400|9.2|270|90||||100-240||IP30|1000|7680|INFiLED product page, read 2026-12|^|
infiled-rs25-ultra|IRRS2.5 Ultra|Ultra|2.5|500|1000|200|400|9.45|270|90||||^||^|1200|^|INFiLED RS brochure, 2025-07|^|
infiled-rs26-ultra|IRRS2.6 Ultra|^|2.6|500|1000|192|384|9.45|270|90||||^||^|^|^|^|^|
infiled-rs29-lite|IRRS2.9 Lite|Lite|2.97|500|1000|168|336|9.2|270|90||||^||^|1000|^|^|^|
infiled-rs39-outdoor|ORRS3.9 Lite|outdoor|3.91|500|1000|128|256|8.7|300|100||||^||IP65|5000|^|^|^|
infiled-rs48-outdoor|ORRS4.8 Lite|^|4.81|500|1000|104|208|8.7|300|100||||^||^|4500|3840|^|^|
infiled-rs69-outdoor|ORRS6.9 Lite|^|6.94|500|1000|72|144|8.7|300|100||||^||^|5000|7680|^|^|
# Titan X
infiled-titan-x83|ORAM8.3|mesh|8.33|1200|1200|144|144|33|750|250||||^||^|4000 to 5000|3840|INFiLED Titan-X brochure, 2023-01|^|
`;
