// Rows of the research table, one panel a line; see parse.ts for the columns. `^` repeats the line above.
export default `
## AOTO
# RL
aoto-rl23|RL2.3||2.31|500|1000|216|432|10|200|69||||100-240|in||||AOTO RL sheet, 2025-11|V|Weight printed as 10 kg or less
aoto-rl26|RL2.6||2.6|500|1000|192|384|10|220|80||||^|^||||^|^|^
# RM
aoto-rm15|RM1.5||1.56|500|500|320|320|8.2|190|95||||^|^||||AOTO RM sheet, 2025-11|^|
aoto-rm15e|RM1.5E||1.56|500|500|320|320|8.2|175|55||||^|^||||AOTO RMxC sheet, 2025-11|^|RM sheet gives 150 / 60 W; higher max used
aoto-rm19|RM1.9||1.95|500|500|256|256|8.2|150|55||||^|^||1500|7680|AOTO RM sheet, 2025-11|^|1500 nits or more
aoto-rm23|RM2.3||2.31|500|500|216|216|8.2|167|52||||^|^||||^|^|
aoto-rm23e|RM2.3E||2.31|500|500|216|216|8.2|153|53||||^|^||||^|^|
# RMxC
aoto-rm15c|RM1.5C|curve|1.56|500|500|320|320|9|175|55||||^|^||||AOTO RMxC sheet, 2025-11|^|Weight printed as 9 kg or less; avg disagrees with printed W/m2
`;
