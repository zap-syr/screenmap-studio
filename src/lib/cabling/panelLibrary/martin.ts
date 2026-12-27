// Rows of the research table, one panel a line; see parse.ts for the columns. `^` repeats the line above.
export default `
## Martin
# EC
martin-ec10|EC-10||10|480|720|48|72|13.2|330|110||||200-240||IP65|3000||Martin EC manual Rev. G, 2013|V|Manual chain of 16 is above 16 A, not used
martin-ec20|EC-20||20|480|720|24|36|10.3|270|100||||^||^|4000||^|^|^
# VDO Face
martin-vdo-face5-hb|VDO Face 5 HB|high black|5.208|500|562.5|96|108|10.5|191|64|||TRUE1|100-240||^|5000||Martin VDO Face 5 manual Rev. C|^|Limit the chain by current, not by the manual count
martin-vdo-face5-hc|VDO Face 5 HC|high contrast|5.208|500|562.5|96|108|10.5|260|87|||^|^||^|3000|3400|Martin VDO Face 5 manual; HC sheet 2015|^|SAFETY: manual 20 / 10 chain exceeds its own 20 A limit
`;
