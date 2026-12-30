// The example data of the Statistics page. Both are published and come with R (package MASS), rows and values unchanged (their yes and no in words: SAY, below).
// birth: 189 births at Baystate Medical Center, Springfield, 1986. Hosmer & Lemeshow, Applied Logistic Regression, Wiley 1989.
// weight: 72 young women treated for anorexia, weight in lb before and after. Hand et al., A Handbook of Small Data Sets, Chapman & Hall 1993, data set 285.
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
};
const HEAD = {
  birth: ['Smoking in pregnancy', 'Birth weight (g)', 'Size at birth', 'Ethnic group', 'Mother’s age (years)', 'Mother’s weight (lb)', 'Blood pressure before'],
  weight: ['Treatment', 'Weight before (lb)', 'Weight after (lb)'],
};
// The Yes and No of these columns, in words that stand alone in a sentence. Low is under 2,500 g.
const SAY = { 0: { Yes: 'Smoker', No: 'Non-smoker' }, 2: { Yes: 'Low weight', No: 'Normal weight' }, 6: { Yes: 'High blood pressure', No: 'Normal blood pressure' } };
const SOURCE = {
  birth: '189 births in Springfield, USA, in 1986 (Hosmer and Lemeshow, Applied Logistic Regression, 1989).',
  weight: '72 young women treated for anorexia, weighed before and after (Hand and others, A Handbook of Small Data Sets, 1993).',
  peas: '556 peas that Gregor Mendel counted in 1865. His theory expected them in the ratio 9 to 3 to 3 to 1.',
  approval: '1,600 Americans who were asked twice whether they approve of the president (Agresti, Categorical Data Analysis, 1990).',
};
export const source = (id, t) => t(SOURCE[id]);
// The names of the columns and the groups come in the page's language.
export const example = (id, t) => [HEAD[id].map(h => t(h)), ...ROWS[id].split('\n').map(r => r.split(',').map((c, j) => (/\d/.test(c) ? c : t((id === 'birth' && SAY[j]?.[c]) || c))))];
