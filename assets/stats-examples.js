// The example data of the Statistics page. All are published and come with R (birth and weight with its package MASS), rows and values unchanged (their yes and no in words: SAY, below).
// birth: 189 births at Baystate Medical Center, Springfield, 1986. Hosmer & Lemeshow, Applied Logistic Regression, Wiley 1989.
// weight: 72 young women treated for anorexia, weight in lb before and after. Hand et al., A Handbook of Small Data Sets, Chapman & Hall 1993, data set 285.
// lung: 228 people with advanced lung cancer (R package survival). Loprinzi et al., J Clin Oncol 1994;12:601-607.
// jaw: distance from the pituitary to the maxillary fissure of 27 children, every two years (R package nlme). Potthoff & Roy, Biometrika 1964;51:313-326.
// scans: 85 xeromammograms read by two radiologists (Boyd et al. 1982). Altman, Practical Statistics for Medical Research, Chapman & Hall 1991, page 403; Stata's manual for kap.
// judges: 6 targets, 4 judges. Shrout & Fleiss, Psychol Bull 1979;86:420-428, table 2. flow: the first readings of 17 people. Bland & Altman, Lancet 1986;1:307-310.
// plans: items C1 to C5 of bfi (R package psychTools), the first 100 rows without a gap in the 25 items. C4 and C5 ask the opposite.
// approval (counts only): 1,600 Americans asked twice, a month apart, whether they approve of the president. Agresti, Categorical Data
// Analysis, Wiley 1990, page 350; R's help for mcnemar.test.
const ROWS = {
birth: `No,2523,No,Black,19,182,No
No,2551,No,Other,33,155,No
Yes,2557,No,White,20,105,No
Yes,2594,No,White,21,108,No
Yes,2600,No,White,18,107,No
No,2622,No,Other,21,124,No
No,2637,No,White,22,118,No
No,2637,No,Other,17,103,No
Yes,2663,No,White,29,123,No
Yes,2665,No,White,26,113,No
No,2722,No,Other,19,95,No
No,2733,No,Other,19,150,No
No,2751,No,Other,22,95,Yes
No,2750,No,Other,30,107,No
Yes,2769,No,White,18,100,No
Yes,2769,No,White,18,100,No
No,2778,No,Black,15,98,No
Yes,2782,No,White,25,118,No
No,2807,No,Other,20,120,No
Yes,2821,No,White,28,120,No
No,2835,No,Other,32,121,No
No,2835,No,White,31,100,No
No,2836,No,White,36,202,No
No,2863,No,Other,28,120,No
No,2877,No,Other,25,120,No
No,2877,No,White,28,167,No
Yes,2906,No,White,17,122,No
No,2920,No,White,29,150,No
Yes,2920,No,Black,26,168,No
No,2920,No,Black,17,113,No
No,2920,No,Black,17,113,No
Yes,2948,No,White,24,90,No
Yes,2948,No,Black,35,121,No
No,2977,No,White,25,155,No
No,2977,No,Black,25,125,No
Yes,2977,No,White,29,140,No
Yes,2977,No,White,19,138,No
Yes,2922,No,White,27,124,No
Yes,3005,No,White,31,215,No
Yes,3033,No,White,33,109,No
Yes,3042,No,Black,21,185,No
No,3062,No,White,19,189,No
No,3062,No,Black,23,130,No
No,3062,No,White,21,160,No
Yes,3062,No,White,18,90,No
Yes,3062,No,White,18,90,No
No,3080,No,White,32,132,No
No,3090,No,Other,19,132,No
No,3090,No,White,24,115,No
Yes,3090,No,Other,22,85,No
No,3100,No,White,22,120,Yes
No,3104,No,Other,23,128,No
Yes,3132,No,White,22,130,No
Yes,3147,No,White,30,95,No
No,3175,No,Other,19,115,No
No,3175,No,Other,16,110,No
Yes,3203,No,Other,21,110,No
No,3203,No,Other,30,153,No
No,3203,No,Other,20,103,No
No,3225,No,Other,17,119,No
No,3225,No,Other,17,119,No
No,3232,No,Other,23,119,No
No,3232,No,Other,24,110,No
No,3234,No,White,28,140,No
Yes,3260,No,Other,26,133,No
No,3274,No,Other,20,169,No
No,3274,No,Other,24,115,No
Yes,3303,No,Other,28,250,No
No,3317,No,White,20,141,No
No,3317,No,Black,22,158,No
Yes,3317,No,White,22,112,No
Yes,3321,No,Other,31,150,No
Yes,3331,No,Other,23,115,No
No,3374,No,Black,16,112,No
Yes,3374,No,White,16,135,No
No,3402,No,Black,18,229,No
No,3416,No,White,25,140,No
Yes,3430,No,White,32,134,No
Yes,3444,No,Black,20,121,No
No,3459,No,White,23,190,No
No,3460,No,White,22,131,No
No,3473,No,White,32,170,No
No,3544,No,Other,30,110,No
No,3487,No,Other,20,127,No
No,3544,No,Other,23,123,No
Yes,3572,No,Other,17,120,No
No,3572,No,Other,19,105,No
No,3586,No,White,23,130,No
No,3600,No,White,36,175,No
No,3614,No,White,22,125,No
No,3614,No,White,24,133,No
No,3629,No,Other,21,134,No
Yes,3629,No,White,19,235,Yes
Yes,3637,No,White,25,95,No
Yes,3643,No,White,16,135,No
No,3651,No,White,29,135,No
No,3651,No,White,29,154,No
Yes,3651,No,White,19,147,No
Yes,3651,No,White,19,147,No
No,3699,No,White,30,137,No
No,3728,No,White,24,110,No
Yes,3756,No,White,19,184,Yes
No,3770,No,Other,24,110,No
No,3770,No,White,23,110,No
No,3770,No,Other,20,120,No
No,3790,No,Black,25,241,Yes
No,3799,No,White,30,112,No
No,3827,No,White,22,169,No
Yes,3856,No,White,18,120,No
No,3860,No,Black,16,170,No
No,3860,No,White,32,186,No
No,3884,No,Other,18,120,No
Yes,3884,No,White,29,130,No
No,3912,No,White,33,117,No
Yes,3940,No,White,20,170,No
No,3941,No,Other,28,134,No
No,3941,No,White,14,135,No
No,3969,No,Other,28,130,No
No,3983,No,White,25,120,No
No,3997,No,Other,16,95,No
No,3997,No,White,20,158,No
No,4054,No,Other,26,160,No
No,4054,No,White,21,115,No
No,4111,No,White,22,129,No
No,4153,No,White,25,130,No
No,4167,No,White,31,120,No
No,4174,No,White,35,170,No
Yes,4238,No,White,19,120,No
No,4593,No,White,24,116,No
No,4990,No,White,45,123,No
Yes,709,Yes,Other,28,120,No
No,1021,Yes,White,29,130,No
Yes,1135,Yes,Black,34,187,Yes
No,1330,Yes,Other,25,105,Yes
No,1474,Yes,Other,25,85,No
No,1588,Yes,Other,27,150,No
No,1588,Yes,Other,23,97,No
No,1701,Yes,Black,24,128,No
No,1729,Yes,Other,24,132,Yes
Yes,1790,Yes,White,21,165,Yes
Yes,1818,Yes,White,32,105,No
Yes,1885,Yes,White,19,91,No
No,1893,Yes,Other,25,115,No
No,1899,Yes,Other,16,130,No
Yes,1928,Yes,White,25,92,No
Yes,1928,Yes,White,20,150,No
No,1928,Yes,Black,21,200,No
Yes,1936,Yes,White,24,155,No
No,1970,Yes,Other,21,103,No
No,2055,Yes,Other,20,125,No
No,2055,Yes,Other,25,89,No
No,2082,Yes,White,19,102,No
Yes,2084,Yes,White,19,112,No
Yes,2084,Yes,White,26,117,No
No,2100,Yes,White,24,138,No
Yes,2125,Yes,Other,17,130,No
Yes,2126,Yes,Black,20,120,No
Yes,2187,Yes,White,22,130,No
No,2187,Yes,Black,27,130,No
Yes,2211,Yes,Other,20,80,No
Yes,2225,Yes,White,17,110,No
No,2240,Yes,Other,25,105,No
No,2240,Yes,Other,20,109,No
No,2282,Yes,Other,18,148,No
Yes,2296,Yes,Black,18,110,No
Yes,2296,Yes,White,20,121,No
No,2301,Yes,Other,21,100,No
No,2325,Yes,Other,26,96,No
Yes,2353,Yes,White,31,102,No
No,2353,Yes,White,15,110,No
Yes,2367,Yes,Black,23,187,No
Yes,2381,Yes,Black,20,122,No
Yes,2381,Yes,Black,24,105,No
No,2381,Yes,Other,15,115,No
No,2410,Yes,Other,23,120,No
Yes,2410,Yes,White,30,142,No
Yes,2410,Yes,White,22,130,No
Yes,2414,Yes,White,17,120,No
Yes,2424,Yes,White,23,110,No
No,2438,Yes,Black,17,120,No
No,2442,Yes,Other,26,154,Yes
No,2450,Yes,Other,20,105,No
Yes,2466,Yes,White,26,190,No
Yes,2466,Yes,Other,14,101,No
Yes,2466,Yes,White,28,95,No
No,2495,Yes,Other,14,100,No
Yes,2495,Yes,Other,23,94,No
No,2495,Yes,Black,17,142,Yes
Yes,2495,Yes,White,21,130,Yes`,
weight: `Usual care,80.7,80.2
Usual care,89.4,80.1
Usual care,91.8,86.4
Usual care,74,86.3
Usual care,78.1,76.1
Usual care,88.3,78.1
Usual care,87.3,75.1
Usual care,75.1,86.7
Usual care,80.6,73.5
Usual care,78.4,84.6
Usual care,77.6,77.4
Usual care,88.7,79.5
Usual care,81.3,89.6
Usual care,78.1,81.4
Usual care,70.5,81.8
Usual care,77.3,77.3
Usual care,85.2,84.2
Usual care,86,75.4
Usual care,84.1,79.5
Usual care,79.7,73
Usual care,85.5,88.3
Usual care,84.4,84.7
Usual care,79.6,81.4
Usual care,77.5,81.2
Usual care,72.3,88.2
Usual care,89,78.8
Cognitive therapy,80.5,82.2
Cognitive therapy,84.9,85.6
Cognitive therapy,81.5,81.4
Cognitive therapy,82.6,81.9
Cognitive therapy,79.9,76.4
Cognitive therapy,88.7,103.6
Cognitive therapy,94.9,98.4
Cognitive therapy,76.3,93.4
Cognitive therapy,81,73.4
Cognitive therapy,80.5,82.1
Cognitive therapy,85,96.7
Cognitive therapy,89.2,95.3
Cognitive therapy,81.3,82.4
Cognitive therapy,76.5,72.5
Cognitive therapy,70,90.9
Cognitive therapy,80.4,71.3
Cognitive therapy,83.3,85.4
Cognitive therapy,83,81.6
Cognitive therapy,87.7,89.1
Cognitive therapy,84.2,83.9
Cognitive therapy,86.4,82.7
Cognitive therapy,76.5,75.7
Cognitive therapy,80.2,82.6
Cognitive therapy,87.8,100.4
Cognitive therapy,83.3,85.2
Cognitive therapy,79.7,83.6
Cognitive therapy,84.5,84.6
Cognitive therapy,80.8,96.2
Cognitive therapy,87.4,86.7
Family therapy,83.8,95.2
Family therapy,83.3,94.3
Family therapy,86,91.5
Family therapy,82.5,91.9
Family therapy,86.7,100.3
Family therapy,79.6,76.7
Family therapy,76.9,76.8
Family therapy,94.2,101.6
Family therapy,73.4,94.9
Family therapy,80.5,75.2
Family therapy,81.6,77.8
Family therapy,82.1,95.5
Family therapy,77.6,90.7
Family therapy,83.5,92.5
Family therapy,89.9,93.8
Family therapy,86,91.7
Family therapy,87.3,98`,
lung: `306,Died,74,Men,1
455,Died,68,Men,0
1010,Alive,56,Men,0
210,Died,57,Men,1
883,Died,60,Men,0
1022,Alive,74,Men,1
310,Died,68,Women,2
361,Died,71,Women,2
218,Died,53,Men,1
166,Died,61,Men,2
170,Died,57,Men,1
654,Died,68,Women,2
728,Died,68,Women,1
71,Died,60,Men,
567,Died,57,Men,1
144,Died,67,Men,1
613,Died,70,Men,1
707,Died,63,Men,2
61,Died,56,Women,2
88,Died,57,Men,1
301,Died,67,Men,1
81,Died,49,Women,0
624,Died,50,Men,1
371,Died,58,Men,0
394,Died,72,Men,0
520,Died,70,Women,1
574,Died,60,Men,0
118,Died,70,Men,3
390,Died,53,Men,1
12,Died,74,Men,2
473,Died,69,Women,1
26,Died,73,Men,2
533,Died,48,Men,2
107,Died,60,Women,2
53,Died,61,Men,2
122,Died,62,Women,2
814,Died,65,Men,2
965,Alive,66,Women,1
93,Died,74,Men,2
731,Died,64,Women,1
460,Died,70,Men,1
153,Died,73,Women,2
433,Died,59,Women,0
145,Died,60,Women,2
583,Died,68,Men,1
95,Died,76,Women,2
303,Died,74,Men,0
519,Died,63,Men,1
643,Died,74,Men,0
765,Died,50,Women,1
735,Died,72,Women,1
189,Died,63,Men,0
53,Died,68,Men,0
246,Died,58,Men,0
689,Died,59,Men,1
65,Died,62,Men,0
5,Died,65,Women,0
132,Died,57,Men,2
687,Died,58,Women,1
345,Died,64,Women,1
444,Died,75,Women,2
223,Died,48,Men,1
175,Died,73,Men,1
60,Died,65,Women,1
163,Died,69,Men,1
65,Died,68,Men,2
208,Died,67,Women,2
821,Alive,64,Women,0
428,Died,68,Men,0
230,Died,67,Men,1
840,Alive,63,Men,0
305,Died,48,Women,1
11,Died,74,Men,2
132,Died,40,Men,1
226,Died,53,Women,1
426,Died,71,Women,1
705,Died,51,Women,0
363,Died,56,Women,1
11,Died,81,Men,0
176,Died,73,Men,0
791,Died,59,Men,0
95,Died,55,Men,1
196,Alive,42,Men,1
167,Died,44,Women,1
806,Alive,44,Men,1
284,Died,71,Men,1
641,Died,62,Women,1
147,Died,61,Men,0
740,Alive,44,Women,1
163,Died,72,Men,2
655,Died,63,Men,0
239,Died,70,Men,1
88,Died,66,Men,1
245,Died,57,Women,1
588,Alive,69,Women,0
30,Died,72,Men,2
179,Died,69,Men,1
310,Died,71,Men,1
477,Died,64,Men,1
166,Died,70,Women,0
559,Alive,58,Women,0
450,Died,69,Women,1
364,Died,56,Men,1
107,Died,63,Men,1
177,Died,59,Men,2
156,Died,66,Men,1
529,Alive,54,Women,1
11,Died,67,Men,1
429,Died,55,Men,1
351,Died,75,Women,2
15,Died,69,Men,0
181,Died,44,Men,1
283,Died,80,Men,1
201,Died,75,Women,0
524,Died,54,Women,1
13,Died,76,Men,2
212,Died,49,Men,2
524,Died,68,Men,2
288,Died,66,Men,2
363,Died,80,Men,1
442,Died,75,Men,0
199,Died,60,Women,2
550,Died,69,Women,1
54,Died,72,Men,2
558,Died,70,Men,0
207,Died,66,Men,1
92,Died,50,Men,1
60,Died,64,Men,1
551,Alive,77,Women,2
543,Alive,48,Women,0
293,Died,59,Women,1
202,Died,53,Men,1
353,Died,47,Men,0
511,Alive,55,Women,1
267,Died,67,Men,0
511,Alive,74,Women,2
371,Died,58,Women,1
387,Died,56,Men,2
457,Died,54,Men,1
337,Died,56,Men,0
201,Died,73,Women,2
404,Alive,74,Men,1
222,Died,76,Men,2
62,Died,65,Women,1
458,Alive,57,Men,1
356,Alive,53,Women,1
353,Died,71,Men,0
163,Died,54,Men,1
31,Died,82,Men,0
340,Died,59,Women,0
229,Died,70,Men,1
444,Alive,60,Men,0
315,Alive,62,Women,0
182,Died,53,Women,1
156,Died,55,Men,2
329,Died,69,Men,2
364,Alive,68,Women,1
291,Died,62,Men,2
179,Died,63,Men,1
376,Alive,56,Women,1
384,Alive,62,Women,0
268,Died,44,Women,1
292,Alive,69,Men,2
142,Died,63,Men,1
413,Alive,64,Men,1
266,Alive,57,Women,0
194,Died,60,Women,1
320,Died,46,Men,0
181,Died,61,Men,1
285,Died,65,Men,0
301,Alive,61,Men,1
348,Died,58,Women,0
197,Died,56,Men,1
382,Alive,43,Women,0
303,Alive,53,Men,1
296,Alive,59,Women,1
180,Died,56,Men,2
186,Died,55,Women,1
145,Died,53,Women,1
269,Alive,74,Women,0
300,Alive,60,Men,0
284,Alive,39,Men,0
350,Died,66,Women,0
272,Alive,65,Women,1
292,Alive,51,Women,0
332,Alive,45,Women,0
285,Died,72,Women,2
259,Alive,58,Men,0
110,Died,64,Men,1
286,Died,53,Men,0
270,Died,72,Men,1
81,Died,52,Men,2
131,Died,50,Men,1
225,Alive,64,Men,1
269,Died,71,Men,1
225,Alive,70,Men,0
243,Alive,63,Women,1
279,Alive,64,Men,1
276,Alive,52,Women,0
135,Died,60,Men,1
79,Died,64,Women,1
59,Died,73,Men,1
240,Alive,63,Women,0
202,Alive,50,Women,0
235,Alive,63,Women,0
105,Died,62,Men,2
224,Alive,55,Women,0
239,Died,50,Women,2
237,Alive,69,Men,1
173,Alive,59,Women,1
252,Alive,60,Women,0
221,Alive,67,Men,1
185,Alive,69,Men,1
92,Alive,64,Women,2
13,Died,65,Men,1
222,Alive,65,Men,1
192,Alive,41,Women,1
183,Died,76,Men,2
211,Alive,70,Women,2
175,Alive,57,Women,0
197,Alive,67,Men,1
203,Alive,71,Women,1
116,Died,76,Men,1
188,Alive,77,Men,1
191,Alive,39,Men,0
105,Alive,75,Women,2
174,Alive,66,Men,1
177,Alive,58,Women,1`,
jaw: `Boys,26,25,29,31
Boys,21.5,22.5,23,26.5
Boys,23,22.5,24,27.5
Boys,25.5,27.5,26.5,27
Boys,20,23.5,22.5,26
Boys,24.5,25.5,27,28.5
Boys,22,22,24.5,26.5
Boys,24,21.5,24.5,25.5
Boys,23,20.5,31,26
Boys,27.5,28,31,31.5
Boys,23,23,23.5,25
Boys,21.5,23.5,24,28
Boys,17,24.5,26,29.5
Boys,22.5,25.5,25.5,26
Boys,23,24.5,26,30
Boys,22,21.5,23.5,25
Girls,21,20,21.5,23
Girls,21,21.5,24,25.5
Girls,20.5,24,24.5,26
Girls,23.5,24.5,25,26.5
Girls,21.5,23,22.5,23.5
Girls,20,21,21,22.5
Girls,21.5,22.5,23,25
Girls,23,23,23.5,24
Girls,20,21,22,21.5
Girls,16.5,19,19,19.5
Girls,24.5,25,28,28`,
scans: `Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Normal
Normal,Benign
Normal,Benign
Normal,Benign
Normal,Benign
Normal,Benign
Normal,Benign
Normal,Benign
Normal,Benign
Normal,Benign
Normal,Benign
Normal,Benign
Normal,Benign
Benign,Normal
Benign,Normal
Benign,Normal
Benign,Normal
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Benign
Benign,Suspected cancer
Suspected cancer,Normal
Suspected cancer,Normal
Suspected cancer,Normal
Suspected cancer,Benign
Suspected cancer,Benign
Suspected cancer,Benign
Suspected cancer,Benign
Suspected cancer,Benign
Suspected cancer,Benign
Suspected cancer,Benign
Suspected cancer,Benign
Suspected cancer,Benign
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Suspected cancer
Suspected cancer,Cancer
Suspected cancer,Cancer
Cancer,Cancer`,
judges: `9,2,5,8
6,1,3,2
8,4,6,8
7,1,2,6
10,5,6,9
6,2,4,7`,
flow: `494,512
395,430
516,520
434,428
476,500
557,600
413,364
442,380
650,658
433,445
417,432
656,626
267,260
478,477
178,259
423,350
427,451`,
plans: `2,3,3,4,4
5,4,4,3,4
4,5,4,2,5
4,4,3,5,5
4,4,5,3,2
6,6,6,1,3
5,4,4,2,3
3,2,4,2,4
6,5,6,2,1
4,3,5,3,2
5,4,3,2,2
4,4,4,2,1
5,5,5,2,2
5,5,5,3,5
4,4,4,4,4
5,5,5,4,3
5,4,5,4,6
1,1,1,5,6
4,6,5,5,4
5,4,4,2,3
4,3,2,4,5
3,5,6,3,6
5,5,4,1,1
5,2,5,1,1
6,5,6,1,1
4,5,4,3,4
5,4,5,2,5
5,5,3,5,4
5,5,5,4,3
5,5,5,2,4
1,5,6,4,6
4,6,4,2,4
2,2,4,3,4
5,6,3,1,5
6,5,6,3,4
6,6,6,1,1
6,5,5,2,2
4,4,4,3,4
4,5,4,3,3
5,3,3,4,5
5,4,5,3,4
5,2,1,2,1
4,4,3,4,5
3,2,3,4,6
3,6,3,1,3
5,5,4,1,2
4,3,1,4,2
6,6,6,6,2
5,5,3,2,5
5,6,2,5,2
6,5,5,2,2
5,5,4,4,5
5,5,5,5,1
5,4,5,2,4
6,6,6,1,4
6,4,4,2,2
5,3,2,4,6
5,5,4,3,4
6,5,5,2,2
4,6,6,1,4
1,2,2,2,6
4,2,2,4,5
5,5,4,2,2
6,5,6,1,4
4,6,6,1,2
5,4,6,2,4
5,5,5,1,2
5,5,5,1,1
5,4,6,3,2
5,4,5,1,2
5,5,6,3,4
2,4,2,5,1
4,2,3,5,4
6,5,4,4,3
6,6,5,1,6
3,3,4,4,5
5,6,5,1,1
4,5,5,2,3
2,5,4,4,3
4,4,5,2,2
4,5,4,4,5
4,4,5,2,4
5,2,4,1,2
5,4,5,3,4
2,2,3,4,4
6,6,5,1,1
4,5,6,3,1
5,6,4,1,4
2,1,2,6,6
6,4,4,1,1
4,5,6,2,6
4,2,5,3,5
4,3,4,4,2
6,6,4,1,5
2,1,2,4,6
6,4,5,2,1
5,3,4,6,5
3,6,3,3,4
5,4,4,4,6
3,5,2,3,4`,
};
const HEAD = {
  birth: ['Smoking in pregnancy', 'Birth weight (g)', 'Size at birth', 'Ethnic group', 'Mother’s age (years)', 'Mother’s weight (lb)', 'Blood pressure before'],
  lung: ['Follow-up (days)', 'Outcome', 'Age (years)', 'Sex', 'Performance status'],
  jaw: ['Child', 'Age 8', 'Age 10', 'Age 12', 'Age 14'],
  scans: ['First radiologist', 'Second radiologist'], judges: ['Judge 1', 'Judge 2', 'Judge 3', 'Judge 4'], flow: ['Wright meter (L/min)', 'Mini Wright meter (L/min)'],
  plans: ['Exacting in my work', 'Continue until all is perfect', 'Do things by a plan', 'Do things half-way', 'Waste my time'],
  weight: ['Treatment', 'Weight before (lb)', 'Weight after (lb)'],
};
// The Yes and No of these columns, in words that stand alone in a sentence. Low is under 2,500 g.
const SAY = { 0: { Yes: 'Smoker', No: 'Non-smoker' }, 2: { Yes: 'Low weight', No: 'Normal weight' }, 6: { Yes: 'High blood pressure', No: 'Normal blood pressure' } };
// The order of the answers, where they have one: the columns are ordinal.
export const ORDER = { scans: ['Normal', 'Benign', 'Suspected cancer', 'Cancer'] };
const SOURCE = {
  scans: '85 breast X-rays, each read by two radiologists (Altman, Practical Statistics for Medical Research, 1991).',
  judges: 'Six people, each scored by the same four judges (Shrout and Fleiss, Psychological Bulletin, 1979).',
  flow: 'The breathing of 17 people, measured with two kinds of peak flow meter (Bland and Altman, Lancet, 1986).',
  plans: 'Five questions about working carefully, answered from 1 (very inaccurate) to 6 (very accurate) by the first 100 people with every answer in a large online survey (bfi, R package psychTools; Revelle and others, 2010).',
  size: 'How many people are needed to find a difference of half an SD between two groups?',
  birth: '189 births in Springfield, USA, in 1986 (Hosmer and Lemeshow, Applied Logistic Regression, 1989).',
  weight: '72 young women treated for anorexia, weighed before and after (Hand and others, A Handbook of Small Data Sets, 1993).',
  lung: '228 people with advanced lung cancer, followed until they died or the study ended (Loprinzi and others, Journal of Clinical Oncology, 1994).',
  jaw: 'A distance in the face of 27 children, measured on X-rays at 8, 10, 12 and 14 years (Potthoff and Roy, Biometrika, 1964).',
  peas: '556 peas that Gregor Mendel counted in 1865. His theory expected them in the ratio 9 to 3 to 3 to 1.',
  approval: '1,600 Americans who were asked twice whether they approve of the president (Agresti, Categorical Data Analysis, 1990).',
};
export const source = (id, t) => t(SOURCE[id]);
// The same in two or three words, for a label.
const SHORT = { scans: '85 breast X-rays', judges: 'six people, four judges', flow: '17 people, two meters', plans: '100 people, five questions', birth: '189 births', weight: '72 women treated for anorexia', lung: '228 people with lung cancer', jaw: '27 children', peas: 'Mendel’s 556 peas', approval: '1,600 Americans' };
export const short = (id, t) => t(SHORT[id]);
// The names of the columns and the groups come in the page's language.
export const example = (id, t) => [HEAD[id].map(h => t(h)), ...ROWS[id].split('\n').map(r => r.split(',').map((c, j) => (!c || /\d/.test(c) ? c : t((id === 'birth' && SAY[j]?.[c]) || c))))];
