// Pooled: the kinds of data, their example sets (published studies, each with its source), and the R script each one becomes.
// The page runs exactly the script built here, so what you export is what ran.
import GGFOREST, { ON_PAGE, NAMES_APART, NETWORK, DTA } from './ggforest.js';

export const SCENARIOS = {
  binary: {
    name: 'Two groups, events',
    short: 'Events / total in two arms',
    fn: 'metabin',
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'event.e', label: 'Events (exp.)', type: 'int' },
      { key: 'n.e', label: 'Total (exp.)', type: 'int' },
      { key: 'event.c', label: 'Events (ctrl)', type: 'int' },
      { key: 'n.c', label: 'Total (ctrl)', type: 'int' },
    ],
    sm: [['OR', 'Odds ratio'], ['RR', 'Risk ratio'], ['RD', 'Risk difference']],
    smDefault: 'RR',
    methods: [['MH', 'Mantel-Haenszel'], ['Inverse', 'Inverse variance'], ['Peto', 'Peto (odds ratio only)'], ['GLMM', 'Logistic model (GLMM, odds ratio only)']],
    methodDefault: 'MH',
    arms: true,
    example: {
      title: 'Deaths in critically ill COVID-19 patients: steroids vs no steroids',
      labels: { e: 'Steroids', c: 'No steroids', xlab: '28-day mortality' },
      source: ['WHO REACT Working Group, JAMA 2020;324:1330-1341', 'https://doi.org/10.1001/jama.2020.17023'],
      rows: [
        ['DEXA-COVID 19', 2, 7, 2, 12],
        ['CoDEX', 69, 128, 76, 128],
        ['RECOVERY', 95, 324, 283, 683],
        ['CAPE COVID', 11, 75, 20, 73],
        ['COVID STEROID', 6, 15, 2, 14],
        ['REMAP-CAP', 26, 105, 29, 92],
        ['Steroids-SARI', 13, 24, 13, 23],
      ],
    },
  },
  continuous: {
    name: 'Two groups, means',
    short: 'Mean, SD and n in two arms',
    fn: 'metacont',
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'mean.e', label: 'Mean (exp.)', type: 'num' },
      { key: 'sd.e', label: 'SD (exp.)', type: 'num' },
      { key: 'n.e', label: 'N (exp.)', type: 'int' },
      { key: 'mean.c', label: 'Mean (ctrl)', type: 'num' },
      { key: 'sd.c', label: 'SD (ctrl)', type: 'num' },
      { key: 'n.c', label: 'N (ctrl)', type: 'int' },
    ],
    sm: [['MD', 'Mean difference'], ['SMD', 'Standardised mean difference'], ['ROM', 'Ratio of means']],
    smDefault: 'MD',
    arms: true,
    example: {
      title: 'Length of hospital stay after stroke: specialist vs routine care',
      labels: { e: 'Specialist care', c: 'Routine care', xlab: 'Length of stay (days)' },
      source: ['Normand, Statistics in Medicine 1999;18:321-359', 'https://doi.org/10.1002/(SICI)1097-0258(19990215)18:3%3C321::AID-SIM28%3E3.0.CO;2-P'],
      rows: [
        ['Edinburgh', 55, 47, 155, 75, 64, 156],
        ['Orpington-Mild', 27, 7, 31, 29, 4, 32],
        ['Orpington-Moderate', 64, 17, 75, 119, 29, 71],
        ['Orpington-Severe', 66, 20, 18, 137, 48, 18],
        ['Montreal-Home', 14, 8, 8, 18, 11, 13],
        ['Montreal-Transfer', 19, 7, 57, 18, 4, 52],
        ['Newcastle', 52, 45, 34, 41, 34, 33],
        ['Umea', 21, 16, 110, 31, 27, 183],
        ['Uppsala', 30, 27, 60, 23, 20, 52],
      ],
    },
  },
  inc: {
    name: 'Two groups, rates',
    short: 'Events and time at risk in two arms',
    fn: 'metainc',
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'event.e', label: 'Events (exp.)', type: 'int' },
      { key: 'time.e', label: 'Time (exp.)', type: 'num' },
      { key: 'event.c', label: 'Events (ctrl)', type: 'int' },
      { key: 'time.c', label: 'Time (ctrl)', type: 'num' },
    ],
    sm: [['IRR', 'Incidence rate ratio'], ['IRD', 'Incidence rate difference']],
    smDefault: 'IRR',
    methods: [['MH', 'Mantel-Haenszel'], ['Inverse', 'Inverse variance']],
    methodDefault: 'MH',
    arms: true,
    example: {
      title: 'Bloodstream infections: anti-infective vs standard central venous catheters',
      labels: { e: 'Anti-infective catheter', c: 'Standard catheter', xlab: 'Catheter-related bloodstream infection', unit: 'catheter days' }, per: 1000,
      source: ['Niel-Weise et al., Journal of Hospital Infection 2008;69:114-123', 'https://doi.org/10.1016/j.jhin.2008.02.020'],
      // As distributed with the metadat package (dat.nielweise2008).
      rows: [
        ['Bong 2003', 7, 1344, 11, 1988], ['Ciresi 1996', 8, 1600, 8, 1461], ['Hanna 2004', 3, 12012, 14, 10962],
        ['Harter 2002', 6, 1536, 10, 1503], ['Jaeger 2001', 1, 370, 1, 483], ['Jaeger 2005', 1, 729, 8, 913],
        ['Logghe 1997', 17, 6760, 15, 6840], ['Ostendorf 2005', 3, 1107, 7, 1015], ['Pemberton 1996', 2, 320, 3, 440],
      ],
    },
  },
  proportion: {
    name: 'One group, proportions',
    short: 'Events / total in one arm',
    fn: 'metaprop',
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'event', label: 'Events', type: 'int' },
      { key: 'n', label: 'Total', type: 'int' },
    ],
    sm: [['PLOGIT', 'Logit (default)'], ['PFT', 'Freeman-Tukey double arcsine'], ['PAS', 'Arcsine'], ['PLN', 'Log'], ['PRAW', 'Raw proportions']],
    smDefault: 'PLOGIT',
    methods: [['GLMM', 'Random intercept logistic model (GLMM)'], ['Inverse', 'Inverse variance']],
    methodDefault: 'GLMM',
    example: {
      title: 'People with COVID-19 who never had symptoms',
      labels: { xlab: 'No symptoms at any time' },
      source: ['Buitrago-Garcia et al., PLoS Medicine 2020;17:e1003346', 'https://doi.org/10.1371/journal.pmed.1003346'],
      // The studies that screened a defined population.
      rows: [
        ['Hoehl 2020', 1, 2], ['Chang 2020', 2, 4], ['Arima 2020', 4, 12], ['Rivett 2020', 5, 30],
        ['Treibel 2020', 12, 44], ['Lavezzo 2020', 29, 73], ['Lombardi 2020', 41, 138],
      ],
    },
  },
  mean: {
    name: 'One group, means',
    short: 'Mean, SD and n in one arm',
    fn: 'metamean',
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'mean', label: 'Mean', type: 'num' },
      { key: 'sd', label: 'SD', type: 'num' },
      { key: 'n', label: 'N', type: 'int' },
    ],
    sm: [['MRAW', 'Raw mean'], ['MLN', 'Log mean (skewed, positive data)']],
    smDefault: 'MRAW',
    example: {
      title: 'Oral temperature in people aged 60 and over',
      labels: { xlab: 'Oral temperature (°C)' },
      source: ['Geneva et al., Open Forum Infectious Diseases 2019;6:ofz032', 'https://doi.org/10.1093/ofid/ofz032'],
      // Table 2 of the review gives each mean with a range of 2 SD on either side, so the SD here is a quarter of that range.
      rows: [
        ['Castle 1993', 36.33, 0.33, 85], ['Collins 1977', 36.28, 0.49, 47], ['Collins 1981', 36.6, 0.3, 17],
        ['Fox 1973a', 36.24, 0.62, 1020], ['Fox 1973b', 36.1, 0.6, 72], ['Gommolin 2005', 36.4, 0.44, 150],
        ['Gommolin 2007', 36.3, 0.49, 167], ['Keilson 1985', 36.41, 0.42, 95], ['Lu 2009', 36.79, 0.2, 519],
        ['Marion 1991', 36.89, 0.25, 93], ['Nakamura 1997', 36.49, 0.47, 57], ['Salvosa 1971', 36.02, 0.61, 40],
      ],
    },
  },
  rate: {
    name: 'One group, rates',
    short: 'Events and time at risk in one arm',
    fn: 'metarate',
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'event', label: 'Events', type: 'int' },
      { key: 'time', label: 'Time at risk', type: 'num' },
    ],
    sm: [['IRLN', 'Log (default)'], ['IRS', 'Square root'], ['IR', 'Raw rates']],
    smDefault: 'IRLN',
    example: {
      title: 'Bloodstream infections with standard central venous catheters',
      labels: { xlab: 'Catheter-related bloodstream infection', unit: 'catheter days' }, per: 1000,
      source: ['Niel-Weise et al., Journal of Hospital Infection 2008;69:114-123', 'https://doi.org/10.1016/j.jhin.2008.02.020'],
      // The control groups of the trials below.
      rows: [
        ['Bong 2003', 11, 1988], ['Ciresi 1996', 8, 1461], ['Hanna 2004', 14, 10962], ['Harter 2002', 10, 1503], ['Jaeger 2001', 1, 483],
        ['Jaeger 2005', 8, 913], ['Logghe 1997', 15, 6840], ['Ostendorf 2005', 7, 1015], ['Pemberton 1996', 3, 440],
      ],
    },
  },
  cor: {
    name: 'Correlations',
    short: 'A correlation (r) and N in each study',
    fn: 'metacor',
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'cor', label: 'Correlation (r)', type: 'num' },
      { key: 'n', label: 'N', type: 'int' },
    ],
    sm: [['ZCOR', 'Fisher’s z (default)'], ['COR', 'Untransformed correlations']],
    smDefault: 'ZCOR',
    example: {
      title: 'Conscientiousness and taking medication as prescribed',
      labels: { xlab: 'Conscientiousness and medication adherence' },
      source: ['Molloy et al., Annals of Behavioral Medicine 2014;47:92-101', 'https://doi.org/10.1007/s12160-013-9524-4'],
      // As distributed with the metadat package (dat.molloy2014).
      rows: [
        ['Axelsson 2009', 0.187, 109], ['Axelsson 2011', 0.162, 749], ['Bruce 2010', 0.34, 55], ['Christensen 1999', 0.32, 107],
        ['Christensen & Smith 1995', 0.27, 72], ['Cohen 2004', 0, 65], ['Dobbels 2005', 0.175, 174], ['Ediger 2007', 0.05, 326],
        ['Insel 2006', 0.26, 58], ['Jerant 2011', 0.01, 771], ['Moran 1997', -0.09, 56], ['O’Cleirigh 2007', 0.37, 91],
        ['Penedo 2003', 0, 116], ['Quine 2012', 0.15, 537], ['Stilley 2004', 0.24, 158], ['Wiebe & Christensen 1997', 0.04, 65],
      ],
    },
  },
  generic: {
    name: 'Ratios from papers',
    short: 'A ratio or difference with its 95% CI or SE',
    fn: 'metagen',
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'est', label: 'Estimate', type: 'num' },
      { key: 'lower', label: 'Lower 95% CI', type: 'num' },
      { key: 'upper', label: 'Upper 95% CI', type: 'num' },
    ],
    sm: [['HR', 'Hazard ratio'], ['OR', 'Odds ratio'], ['RR', 'Risk ratio'], ['IRR', 'Incidence rate ratio'], ['MD', 'Mean difference'], ['SMD', 'Standardised mean difference'], ['RD', 'Risk difference']],
    smDefault: 'HR',
    example: {
      title: 'Heart attack, stroke or cardiovascular death with GLP-1 receptor agonists',
      labels: { xlab: 'Major cardiovascular events' },
      source: ['Giugliano et al., Cardiovascular Diabetology 2021;20:189', 'https://doi.org/10.1186/s12933-021-01366-8'],
      rows: [
        ['ELIXA 2015', 1.02, 0.89, 1.17], ['LEADER 2016', 0.87, 0.78, 0.97], ['SUSTAIN-6 2016', 0.74, 0.58, 0.95],
        ['EXSCEL 2017', 0.91, 0.83, 1], ['Harmony Outcomes 2018', 0.78, 0.68, 0.9], ['REWIND 2019', 0.88, 0.79, 0.99],
        ['PIONEER 6 2019', 0.79, 0.57, 1.11], ['AMPLITUDE-O 2021', 0.73, 0.58, 0.92],
      ],
    },
  },
  // One test against the reference standard. Two numbers are pooled together, so it has its own model, tabs and plots.
  dta: {
    name: 'Diagnostic accuracy',
    short: 'True and false positives and negatives of a test',
    fn: 'glmer',
    dta: true,
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'tp', label: 'TP', type: 'int' },
      { key: 'fp', label: 'FP', type: 'int' },
      { key: 'fn', label: 'FN', type: 'int' },
      { key: 'tn', label: 'TN', type: 'int' },
    ],
    sm: [['DTA', 'Sensitivity and specificity']],
    smDefault: 'DTA',
    methods: [['auto', 'Bivariate, or simpler if it cannot be estimated'], ['full', 'Bivariate only'], ['separate', 'Sensitivity and specificity separately']],
    methodDefault: 'auto',
    example: {
      title: 'Lymph node metastases in cervical cancer: lymphangiography',
      labels: { xlab: 'Lymphangiography', cond: 'lymph node metastases' },
      source: ['Scheidler et al., JAMA 1997;278:1096-1101', 'https://doi.org/10.1001/jama.1997.03550130070040'],
      rows: [
        ['Kindermann 1970', 19, 1, 10, 81], ['Lecart 1971', 8, 9, 2, 13], ['Piver 1971', 41, 1, 12, 49], ['Piver 1973', 5, 1, 2, 18],
        ['Kolbenstvedt 1975', 45, 58, 32, 165], ['Leman 1975', 8, 6, 2, 32], ['Brown 1979', 5, 8, 1, 7], ['Lagasse 1979', 15, 17, 11, 52],
        ['Kjorstad 1980', 16, 11, 8, 24], ['Ashraf 1982', 4, 8, 2, 25], ['de Muylder 1984', 8, 12, 10, 70], ['Smales 1986', 10, 4, 4, 55],
        ['Feigen 1987', 2, 5, 6, 23], ['Swart 1989', 7, 10, 7, 30], ['Heller 1990', 44, 50, 12, 135], ['Lafianza 1990', 8, 3, 1, 37], ['Stellato 1992', 4, 3, 0, 14],
      ],
    },
  },
  netbin: {
    name: 'Network, events',
    short: 'Events / total in each arm, three or more treatments',
    fn: 'netmeta',
    network: true,
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'treat', label: 'Treatment', type: 'text' },
      { key: 'event', label: 'Events', type: 'int' },
      { key: 'n', label: 'Total', type: 'int' },
    ],
    sm: [['OR', 'Odds ratio'], ['RR', 'Risk ratio'], ['RD', 'Risk difference']],
    smDefault: 'OR',
    example: {
      title: 'Smoking cessation: four interventions',
      labels: { xlab: 'Smoking cessation' },
      ref: 'No contact', small: 'undesirable',
      source: ['Hasselblad, Medical Decision Making 1998;18:37-43', 'https://doi.org/10.1177/0272989X9801800110'],
      // As distributed with the netmeta package (smokingcessation).
      rows: [
        ["Study 1",  "No contact",  9, 140], ["Study 1",  "Individual counselling",  23, 140], ["Study 1",  "Group counselling",  10, 138],
        ["Study 2",  "Self-help",  11, 78], ["Study 2",  "Individual counselling",  12, 85], ["Study 2",  "Group counselling",  29, 170],
        ["Study 3",  "No contact",  75, 731], ["Study 3",  "Individual counselling",  363, 714], ["Study 4",  "No contact",  2, 106],
        ["Study 4",  "Individual counselling",  9, 205], ["Study 5",  "No contact",  58, 549], ["Study 5",  "Individual counselling",  237, 1561],
        ["Study 6",  "No contact",  0, 33], ["Study 6",  "Individual counselling",  9, 48], ["Study 7",  "No contact",  3, 100],
        ["Study 7",  "Individual counselling",  31, 98], ["Study 8",  "No contact",  1, 31], ["Study 8",  "Individual counselling",  26, 95],
        ["Study 9",  "No contact",  6, 39], ["Study 9",  "Individual counselling",  17, 77], ["Study 10",  "No contact",  79, 702],
        ["Study 10",  "Self-help",  77, 694], ["Study 11",  "No contact",  18, 671], ["Study 11",  "Self-help",  21, 535],
        ["Study 12",  "No contact",  64, 642], ["Study 12",  "Individual counselling",  107, 761], ["Study 13",  "No contact",  5, 62],
        ["Study 13",  "Individual counselling",  8, 90], ["Study 14",  "No contact",  20, 234], ["Study 14",  "Individual counselling",  34, 237],
        ["Study 15",  "No contact",  0, 20], ["Study 15",  "Group counselling",  9, 20], ["Study 16",  "No contact",  8, 116],
        ["Study 16",  "Self-help",  19, 149], ["Study 17",  "No contact",  95, 1107], ["Study 17",  "Individual counselling",  143, 1031],
        ["Study 18",  "No contact",  15, 187], ["Study 18",  "Individual counselling",  36, 504], ["Study 19",  "No contact",  78, 584],
        ["Study 19",  "Individual counselling",  73, 675], ["Study 20",  "No contact",  69, 1177], ["Study 20",  "Individual counselling",  54, 888],
        ["Study 21",  "Self-help",  20, 49], ["Study 21",  "Individual counselling",  16, 43], ["Study 22",  "Self-help",  7, 66],
        ["Study 22",  "Group counselling",  32, 127], ["Study 23",  "Individual counselling",  12, 76], ["Study 23",  "Group counselling",  20, 74],
        ["Study 24",  "Individual counselling",  9, 55], ["Study 24",  "Group counselling",  3, 26],
      ],
    },
  },
  netcont: {
    name: 'Network, means',
    short: 'Mean, SD and n in each arm, three or more treatments',
    fn: 'netmeta',
    network: true,
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'treat', label: 'Treatment', type: 'text' },
      { key: 'mean', label: 'Mean', type: 'num' },
      { key: 'sd', label: 'SD', type: 'num' },
      { key: 'n', label: 'N', type: 'int' },
    ],
    sm: [['MD', 'Mean difference'], ['SMD', 'Standardised mean difference (Hedges’ g)']],
    smDefault: 'MD',
    example: {
      title: 'Parkinson’s disease: off-time reduction with dopamine agonists',
      labels: { xlab: 'Change in off-time (hours)' },
      ref: 'Placebo', small: 'desirable',
      source: ['Franchini et al., Research Synthesis Methods 2012;3:142-160', 'https://doi.org/10.1002/jrsm.1049'],
      // As distributed with the netmeta package (Franchini2012).
      rows: [
        ["Lieberman 1998",  "Placebo",  -1.22, 3.7, 54], ["Lieberman 1998",  "Ropinirole",  -1.53, 4.28, 95], ["Lieberman 1997",  "Placebo",  -0.7, 3.7, 172],
        ["Lieberman 1997",  "Pramipexole",  -2.4, 3.4, 173], ["Guttman 1997",  "Placebo",  -0.3, 4.4, 76], ["Guttman 1997",  "Pramipexole",  -2.6, 4.3, 71],
        ["Guttman 1997",  "Bromocriptine",  -1.2, 4.3, 81], ["Brunt 2002, Group A",  "Ropinirole",  -0.24, 3, 128], ["Brunt 2002, Group A",  "Bromocriptine",  -0.59, 3, 72],
        ["Brunt 2002, Group B",  "Ropinirole",  -0.73, 3, 80], ["Brunt 2002, Group B",  "Bromocriptine",  -0.18, 3, 46], ["Gershanik 1994b",  "Bromocriptine",  -2.2, 2.31, 137],
        ["Gershanik 1994b",  "Cabergoline",  -2.5, 2.18, 131], ["Gershanik 1994a",  "Bromocriptine",  -1.8, 2.48, 154], ["Gershanik 1994a",  "Cabergoline",  -2.1, 2.99, 143],
      ],
    },
  },
  // One row per comparison, as papers report it: a hazard ratio has no numbers for each arm.
  netgen: {
    name: 'Network, ratios',
    short: 'A ratio or difference with its 95% CI for each pair, three or more treatments',
    fn: 'netmeta',
    network: true,
    cols: [
      { key: 'studlab', label: 'Study', type: 'text' },
      { key: 'treat', label: 'Treatment', type: 'text' },
      { key: 'treat2', label: 'Compared with', type: 'text' },
      { key: 'est', label: 'Estimate', type: 'num' },
      { key: 'lower', label: 'Lower 95% CI', type: 'num' },
      { key: 'upper', label: 'Upper 95% CI', type: 'num' },
    ],
    sm: [['HR', 'Hazard ratio'], ['OR', 'Odds ratio'], ['RR', 'Risk ratio'], ['IRR', 'Incidence rate ratio'], ['MD', 'Mean difference'], ['SMD', 'Standardised mean difference'], ['RD', 'Risk difference']],
    smDefault: 'HR',
    example: {
      title: 'Lung cancer with an EGFR mutation: survival without progression on targeted drugs',
      labels: { xlab: 'Progression or death' },
      ref: 'Chemotherapy', small: 'desirable',
      source: ['Holleman et al., OncoTargets and Therapy 2019;12:1413-1421', 'https://doi.org/10.2147/OTT.S189438'],
      // Table 2 of the paper. FLAURA is left out: its control group took either of two of these drugs.
      rows: [
        ['NEJ002 2010', 'Gefitinib', 'Chemotherapy', 0.3, 0.22, 0.41], ['WJTOG3405 2010', 'Gefitinib', 'Chemotherapy', 0.489, 0.336, 0.71],
        ['IPASS 2011', 'Gefitinib', 'Chemotherapy', 0.48, 0.36, 0.64], ['First-SIGNAL 2012', 'Gefitinib', 'Chemotherapy', 0.544, 0.269, 1.1],
        ['OPTIMAL 2011', 'Erlotinib', 'Chemotherapy', 0.16, 0.1, 0.26], ['EURTAC 2012', 'Erlotinib', 'Chemotherapy', 0.37, 0.25, 0.54],
        ['ENSURE 2015', 'Erlotinib', 'Chemotherapy', 0.34, 0.22, 0.51], ['LUX-Lung 3 2013', 'Afatinib', 'Chemotherapy', 0.58, 0.43, 0.78],
        ['LUX-Lung 6 2014', 'Afatinib', 'Chemotherapy', 0.28, 0.2, 0.39], ['LUX-Lung 7 2016', 'Afatinib', 'Gefitinib', 0.73, 0.57, 0.95],
        ['CTONG0901 2017', 'Erlotinib', 'Gefitinib', 0.96, 0.69, 1.35], ['ARCHER 1050 2017', 'Dacomitinib', 'Gefitinib', 0.59, 0.47, 0.74],
      ],
    },
  },
};

// Optional columns for the two-group and one-group data types: a subgroup (for subgroup
// analysis) and a numeric covariate (for meta-regression). Each data type's model says
// whether they are shown; the rows keep their values either way.
export const EXTRA_COLS = {
  subgroup: { key: 'subgroup', label: 'Subgroup', type: 'text', extra: true },
  cov: { key: 'cov', label: 'Covariate', type: 'num', extra: true },
  cov2: { key: 'cov2', label: 'Second covariate', type: 'num', extra: true },
};
// Example values for the extra columns, from the same papers as the example studies, or read off the studies
// themselves (where they were done, their year, their size). Ventilation is the share of both arms together.
export const EXTRA_EXAMPLE = {
  binary: { subgroup: ['High dose', 'High dose', 'Low dose', 'Low dose', 'Low dose', 'Low dose', 'High dose'], cov: [100, 100, 100, 81.2, 51.7, 59.4, 57.4], sub: 'Steroid dose', covName: 'On a ventilator at the start (%)', cov2: [19, 256, 1007, 148, 29, 197, 47], cov2Name: 'Patients in the study' },
  continuous: { subgroup: ['UK', 'UK', 'UK', 'UK', 'Canada', 'Canada', 'UK', 'Sweden', 'Sweden'], cov: [311, 63, 146, 36, 21, 109, 67, 293, 112], sub: 'Country', covName: 'Patients in the study' },
  proportion: { subgroup: ['Europe', 'Asia', 'Asia', 'Europe', 'Europe', 'Europe', 'Europe'], cov: [2, 4, 12, 30, 44, 73, 138], sub: 'Region', covName: 'People infected' },
  mean: { subgroup: ['1990 onward', 'Before 1990', 'Before 1990', 'Before 1990', 'Before 1990', '1990 onward', '1990 onward', 'Before 1990', '1990 onward', '1990 onward', '1990 onward', 'Before 1990'], cov: [1993, 1977, 1981, 1973, 1973, 2005, 2007, 1985, 2009, 1991, 1997, 1971], sub: 'Publication period', covName: 'Publication year', cov2: [85, 47, 17, 1020, 72, 150, 167, 95, 519, 93, 57, 40], cov2Name: 'People in the study' },
  generic: { subgroup: ['Exendin-4', 'Human GLP-1', 'Human GLP-1', 'Exendin-4', 'Human GLP-1', 'Human GLP-1', 'Human GLP-1', 'Exendin-4'], cov: [2015, 2016, 2016, 2017, 2018, 2019, 2019, 2021], sub: 'Drug structure', covName: 'Publication year' },
  cor: { subgroup: ['Cross-sectional', 'Cross-sectional', 'Prospective', 'Cross-sectional', 'Prospective', 'Prospective', 'Cross-sectional', 'Prospective', 'Prospective', 'Prospective', 'Prospective', 'Prospective', 'Cross-sectional', 'Prospective', 'Prospective', 'Prospective'], cov: [22, 53.59, 43.36, 41.7, 46.39, 41.2, 52.3, 41, 77, 78.6, 57.2, 37.9, 39.2, 69, 46.2, 56], sub: 'Study design', covName: 'Mean age (years)', cov2: [2009, 2011, 2010, 1999, 1995, 2004, 2005, 2007, 2006, 2011, 1997, 2007, 2003, 2012, 2004, 1997], cov2Name: 'Publication year' },
  rate: { subgroup: ['2000 onward', 'Before 2000', '2000 onward', '2000 onward', '2000 onward', '2000 onward', 'Before 2000', '2000 onward', 'Before 2000'], cov: [2003, 1996, 2004, 2002, 2001, 2005, 1997, 2005, 1996], sub: 'Publication period', covName: 'Publication year' },
  inc: { subgroup: ['2000 onward', 'Before 2000', '2000 onward', '2000 onward', '2000 onward', '2000 onward', 'Before 2000', '2000 onward', 'Before 2000'], cov: [2003, 1996, 2004, 2002, 2001, 2005, 1997, 2005, 1996], sub: 'Publication period', covName: 'Publication year' },
  dta: { subgroup: ['1970s', '1970s', '1970s', '1970s', '1970s', '1970s', '1970s', '1970s', '1980s', '1980s', '1980s', '1980s', '1980s', '1980s', '1990s', '1990s', '1990s'], sub: 'Publication period' },
};
// Rates are shown for a round amount of time, such as 4.3 per 1,000 catheter days, instead of 0.0043 per day.
export const PER = [1, 100, 1000, 10000, 100000];
export const RATES = new Set(['IRLN', 'IRS', 'IR']);
export const CORS = new Set(['ZCOR', 'COR']);
export const scaled = sm => RATES.has(sm) || sm === 'IRD';
export const perOf = st => (scaled(st.sm) && PER.includes(+st.per) ? +st.per : 1);
const unitOf = (st, usual = 'person-years') => (st.labels?.unit || '').trim() || usual;
// How a study with an empty cell is handled, and what a standardised difference is divided by.
export const ZERO = [['half', 'Add 0.5 to every cell (standard)'], ['TACC', 'Treatment-arm correction (TACC), for groups of unequal size'], ['exact', 'No correction in Mantel-Haenszel']];
export const SMD = [['Hedges', 'Hedges’ g (corrected for small samples)'], ['Cohen', 'Cohen’s d'], ['Glass', 'Glass’s Δ (SD of the control group)']];
export const INPUT = [['ci', 'Estimate and 95% CI'], ['se', 'Estimate and standard error']];
// Which of these settings the model can use: none for a method that adds nothing, and MH alone can go without a correction.
export const zeroOf = m => (['OR', 'RR'].includes(m.sm) && ['MH', 'Inverse'].includes(m.method || 'MH') ? (m.zero === 'exact' && m.method === 'Inverse' ? 'half' : m.zero || 'half') : null);
// Papers that give a standard error for a ratio give it for its logarithm.
const seCols = sm => [{ key: 'studlab', label: 'Study', type: 'text' }, { key: 'te', label: RATIO.has(sm) ? 'ln of the ratio' : 'Estimate', type: 'num' }, { key: 'se', label: RATIO.has(sm) ? 'SE of the ln' : 'SE', type: 'num' }];
// The columns of a data type's table, with the extra ones its model has switched on.
export function colsOf(scn, m) {
  const S = SCENARIOS[scn];
  if (S.network) return S.cols;
  return [...(m?.input === 'se' ? seCols(m.sm) : S.cols), ...(m?.use_sub ? [EXTRA_COLS.subgroup] : []), ...(m?.use_cov && !S.dta ? [EXTRA_COLS.cov, ...(m.use_cov2 ? [EXTRA_COLS.cov2] : [])] : [])];
}

export const RATIO = new Set(['OR', 'RR', 'HR', 'IRR', 'PLN', 'MLN', 'ROM']);

// netmeta offers these three τ² estimators.
export const NET_TAU = [
  ['REML', 'Restricted maximum likelihood (REML)'],
  ['DL', 'DerSimonian-Laird'],
  ['ML', 'Maximum likelihood'],
];
export const TAU = [
  ['REML', 'Restricted maximum likelihood (REML)'],
  ['DL', 'DerSimonian-Laird'],
  ['PM', 'Paule-Mandel'],
  ['ML', 'Maximum likelihood'],
  ['SJ', 'Sidik-Jonkman'],
  ['HE', 'Hedges'],
  ['EB', 'Empirical Bayes'],
];

// Plot themes. "meta" is the package default; the others set only what differs.
export const THEMES = {
  meta: { name: 'Classic grey' },
  navy: {
    name: 'Blue squares, green diamond',
    plot: { col_square: '#07398f', col_square_lines: '#07398f', col_diamond: '#055925', col_diamond_lines: '#055925', fontsize: 16, fs_heading: 16, squaresize: 0.8, plotwidth: 10, colgap: 1.1, spacing: 1.4 },
  },
  journal: {
    name: 'Black squares, red diamond',
    plot: { col_square: '#1b1d22', col_square_lines: '#1b1d22', col_study: '#1b1d22', col_diamond: '#8c1c24', col_diamond_lines: '#8c1c24', col_predict: '#8c1c24', font: 'serif', fontsize: 11, squaresize: 0.7, spacing: 1.1 },
  },
  revman: { name: 'Cochrane style (RevMan 5)', plot: { layout: 'RevMan5', col_square: '#2a7a2a', col_square_lines: '#2a7a2a', col_diamond: '#000000', col_diamond_lines: '#000000' } },
  jama: { name: 'JAMA journal style', plot: { layout: 'JAMA', font: 'sans', fontsize: 10, squaresize: 0.6 } },
  // Drawn with ggplot2 instead of meta's forest(); these are the defaults of forest_panel() in ggforest.js.
  ggplot: { name: 'Modern, navy and red', plot: { layout: 'ggplot', fontsize: 11, col_square: '#1b3a5c', col_square_lines: '#1b3a5c', col_study: '#1b3a5c', col_diamond: '#a62626', col_diamond_lines: '#a62626', col_predict: '#a62626' } },
  // The look of the pictures on the Learn page, on its light and its dark page.
  light: { name: 'Cream background', plot: { layout: 'ggplot', plain: true, fontsize: 11, col_paper: '#f3efe7', col_ink: '#16181d', col_mute: '#5b5e66', col_square: '#16181d', col_square_lines: '#16181d', col_study: '#16181d', col_diamond: '#8c1c24', col_diamond_lines: '#8c1c24', col_predict: '#8c1c24', funnel_col: '#16181d' } },
  dark: { name: 'Dark background', plot: { layout: 'ggplot', plain: true, fontsize: 11, col_paper: '#1a1c21', col_ink: '#ece7dd', col_mute: '#a39e94', col_square: '#ece7dd', col_square_lines: '#ece7dd', col_study: '#ece7dd', col_diamond: '#e2747a', col_diamond_lines: '#e2747a', col_predict: '#e2747a', funnel_col: '#ece7dd' } },
};

export const PLOT_DEFAULTS = {
  col_paper: '#ffffff', col_ink: '#000000', col_mute: '#000000', plain: false,
  layout: 'meta', font: 'sans', fontsize: 12, fs_heading: 12,
  squaresize: 0.8, spacing: 1, plotwidth: 6, colgap: 0.2,
  col_square: '#bebebe', col_square_lines: '#bebebe', col_study: '#000000',
  col_diamond: '#bebebe', col_diamond_lines: '#000000', col_predict: '#ff0000',
  lwd: 1, xlim_lo: '', xlim_hi: '', at: '', ref: '',
  digits: 2, digits_pval: 4, show_weights: true, show_het: true, test_overall: true,
  show_events: true, show_total: true, show_sd: true, show_effect: true, show_wcol: true, show_subtest: true,
  sort: 'entered', extra: '',
  funnel_contour: false, funnel_legend: true, funnel_studlab: false, funnel_col: '#1b1d22', funnel_pch: 21, funnel_cex: 1.2,
  export_dpi: 300, export_scale: 1,
  plot_lang: 'en',
  // Leave-one-out plot. Defaults are meta's own, so nothing is written to R until changed.
  loo_sort: 'entered', loo_type: 'square', loo_prediction: true,
  loo_show_pval: true, loo_show_tau2: true, loo_show_tau: true, loo_show_I2: true,
  loo_smlab: '', loo_font: 'sans', loo_fontsize: 12, loo_digits: 2,
  loo_col_bg: '#bebebe', loo_col_border: '#bebebe', loo_col: '#000000',
  loo_col_diamond: '#bebebe', loo_col_diamond_lines: '#000000', loo_col_predict: '#ff0000',
  loo_squaresize: 0.8, loo_lwd: 1, loo_spacing: 1, loo_plotwidth: 6,
  loo_xlim_lo: '', loo_xlim_hi: '', loo_at: '', loo_ref: '', loo_extra: '',
  // The plots under More analyses. Cumulative: meta's own defaults, as for leave-one-out.
  cum_sort: 'entered', cum_type: 'square', cum_prediction: true,
  cum_show_pval: true, cum_show_tau2: true, cum_show_tau: true, cum_show_I2: true,
  cum_smlab: '', cum_font: 'sans', cum_fontsize: 12, cum_digits: 2,
  cum_col_bg: '#bebebe', cum_col_border: '#bebebe', cum_col: '#000000',
  cum_col_diamond: '#bebebe', cum_col_diamond_lines: '#000000', cum_col_predict: '#ff0000',
  cum_squaresize: 0.8, cum_lwd: 1, cum_spacing: 1, cum_plotwidth: 6,
  cum_xlim_lo: '', cum_xlim_hi: '', cum_at: '', cum_ref: '', cum_extra: '',
  tf_contour: false, tf_legend: true, tf_studlab: false, tf_col: '#1b1d22', tf_col_fill: '#1b1d22', tf_pch: 21, tf_cex: 1.2, tf_text: 1,
  bub_col: '#8c1c24', bub_max: 5, bub_studlab: true, bub_labsize: 0.7, bub_pos: 2, bub_regline: true, bub_col_line: '#000000', bub_lwd: 1, bub_ref: true,
  bub_ylab: '', bub_text: 1, bub_xlim_lo: '', bub_xlim_hi: '', bub_ylim_lo: '', bub_ylim_hi: '',
  bau_col: '#8c1c24', bau_pch: 21, bau_cex: 1.2, bau_names: 'most', bau_labsize: 0.8, bau_grid: true, bau_text: 1,
  gal_col: '#8c1c24', gal_pch: 21, gal_cex: 1.2, gal_names: 'outside', gal_labsize: 0.8, gal_band: true, gal_text: 1,
  lab_col: '#8c1c24', lab_cex: 1, lab_studlab: false, lab_labsize: 0.8, lab_col_line: '#000000', lab_lwd: 1.5, lab_ref: true, lab_text: 1,
  tsa_col_z: '#000000', tsa_col_bound: '#ff0000', tsa_col_naive: '#006400', tsa_col_fut: '#0000ff', tsa_lwd: 0.25, tsa_text: 1, tsa_head: true, tsa_note: true,
  // Network meta-analysis: the plots of netmeta, or those of network.R ("colour"). net_n: people under each treatment, in both.
  net_look: 'meta', net_n: true, net_dashes: true, net_k: true, net_col_node: '#8c1c24', net_col_line: '#5b5e66', net_point: 1, net_line: 1, net_text: 1,
  // Its two forest plots take fonts, sizes and colours from the forest plot above, and have an axis of their own.
  net_sort: 'best', net_col_k: false, net_pscore: false, net_xlim_lo: '', net_xlim_hi: '', net_at: '', net_fun_cex: 1.3, net_fun_legend: true,
  // Diagnostic accuracy: its forest plot, then its ROC plot. Fonts, sizes and the page colour are those of the forest plot above.
  dta_stacked: false, dta_counts: true, dta_estimates: true, dta_sort: 'entered', dta_percent: false,
  dta_col_square: '#1e293b', dta_col_study: '#1e293b', dta_col_pooled: '#8c1c24', dta_col_curve: '#1e293b',
  dta_curve: true, dta_conf: true, dta_pred: 'auto', dta_names: false, dta_by_size: true, dta_chance: true, dta_reversed: false, dta_width: 13,
  dta_deeks_names: false, dta_deeks_line: true, dta_deeks_width: 13, dta_pre: '',
  dta_summary: true, dta_spread: false, dta_weight: true, dta_gap: 1, dta_xlim_lo: '', dta_xlim_hi: '', dta_at: '',
  dta_col_pred: '#8c1c24', dta_pch: 21, dta_grid: true, dta_key: true, dta_labsize: 1, dta_sens_lo: '', dta_spec_lo: '', dta_fagan_ci: true,
};

// Settings whose meta default depends on another setting. The sliders show these values, and a value
// is written to R only when it differs from what meta would use anyway.
export const AUTO = {
  squaresize: p => +(0.8 / (+p.spacing || 1)).toFixed(2),
  plotwidth: p => ({ JAMA: 8, ggplot: 8 }[p.layout] || 6),
  fs_heading: p => +p.fontsize,
  loo_squaresize: p => +(0.8 / (+p.loo_spacing || 1)).toFixed(2),
  cum_squaresize: p => +(0.8 / (+p.cum_spacing || 1)).toFixed(2),
};
// Which setting each automatic one follows.
export const AUTO_DRIVER = { spacing: 'squaresize', layout: 'plotwidth', fontsize: 'fs_heading', loo_spacing: 'loo_squaresize', cum_spacing: 'cum_squaresize' };
const isAuto = (p, k) => Math.abs(+p[k] - AUTO[k](p)) < 0.006;
// Another layout. ggplot2 and meta's forest() start from different colours, so colours still at the start
// of one move to the start of the other; colours you picked stay.
const GG = THEMES.ggplot.plot, JAMA_SQUARE = THEMES.jama.plot.squaresize;
// Where a layout starts: what "Reset" goes back to.
export const startOf = layout => (layout === 'ggplot' ? { ...PLOT_DEFAULTS, ...GG } : layout === 'JAMA' ? { ...PLOT_DEFAULTS, squaresize: JAMA_SQUARE } : PLOT_DEFAULTS);
export function relayout(p, layout) {
  const out = { ...p, layout }, was = p.layout === 'ggplot', now = layout === 'ggplot';
  // JAMA's rows are close together: smaller squares, unless you chose a size.
  const free = isAuto(p, 'squaresize') || (p.layout === 'JAMA' && +p.squaresize === JAMA_SQUARE); if (free) out.squaresize = layout === 'JAMA' ? JAMA_SQUARE : AUTO.squaresize(out);
  if (was !== now) for (const k of Object.keys(GG)) if (k.startsWith('col_') && p[k] === (was ? GG : PLOT_DEFAULTS)[k]) out[k] = (now ? GG : PLOT_DEFAULTS)[k];
  return out;
}
// What a theme never touches: the data in the plots, your axis and your own R code. It changes only how they look.
const DATA_KEYS = /^(funnel_|export_|loo_|cum_|tf_|bub_|bau_|gal_|lab_|tsa_|net_|dta_|plot_lang$|xlim|at$|ref$|sort$|extra$|digits|show_|test_overall$)/;
export const dataOf = p => Object.fromEntries(Object.entries(p).filter(([k]) => /^(plot_lang$|xlim|at$|ref$|sort$|extra$|digits|show_|test_overall$|net_(?!look|col_[nl]|point|line|text)|dta_(?!col_|width|gap|pch|grid|key|labsize))/.test(k)));
export function applyTheme(p, key) {
  const keep = Object.fromEntries(Object.entries(p).filter(([k]) => DATA_KEYS.test(k))), look = THEMES[key].plot || {};
  // Points take the colour of a theme that has one, and lose it again with the next theme: light points vanish on white.
  if (look.funnel_col || Object.values(THEMES).some(x => x.plot?.funnel_col === keep.funnel_col)) keep.funnel_col = look.funnel_col || PLOT_DEFAULTS.funnel_col;
  const given = { ...look, ...keep }, out = withAuto({ ...PLOT_DEFAULTS, ...given }, given);
  for (const [l, f] of Object.entries(LOO_FROM_FOREST)) out[l] = out[f];
  Object.assign(out, moreLook(out), { loo_digits: keep.loo_digits ?? PLOT_DEFAULTS.loo_digits, cum_digits: keep.cum_digits ?? PLOT_DEFAULTS.cum_digits });
  return out;
}
// Fill every automatic setting not named in `given` from the settings it follows.
// An analysis or theme from before the plots under More analyses had settings keeps the look it had: those plots took
// their points from the funnel plot, their font from the forest plot and their colours from a theme with a page colour.
export function withAuto(p, given = {}) {
  for (const k of Object.keys(AUTO)) if (!(k in given)) p[k] = AUTO[k](p);
  return fillMore(p, given);
}
export function fillMore(p, given) {
  const m = moreLook(p), old = pageOf(p) ? Object.keys(m) : ['tf_col', 'tf_col_fill', 'cum_font'];
  for (const k of old) if (!(k in given)) p[k] = m[k];
  if (!('tf_cex' in given)) p.tf_cex = p.funnel_cex;
  if (!('dta_col_pred' in given)) p.dta_col_pred = p.dta_col_pooled;   // the prediction region had the colour of the summary
  return p;
}
// The settings that differ from the start, for a saved analysis or theme. Those that withAuto() would fill in are always named.
export function plotDiff(p) { const named = new Set([...Object.keys(moreLook(p)), 'tf_cex']); return Object.fromEntries(Object.entries(p).filter(([k, v]) => PLOT_DEFAULTS[k] !== v || named.has(k))); }

// The colours of the page, the words and the axis, when they are not black on white. meta and netmeta cannot set them, so
// their plots are drawn through on_page() (onpage.R); base R plots take them from par().
export function pageOf(p) { return p && ['col_paper', 'col_ink', 'col_mute'].some(k => p[k] && p[k] !== PLOT_DEFAULTS[k]) ? { paper: p.col_paper, ink: p.col_ink, mute: p.col_mute } : null; }
export function onPage(p, call, accent, keep) { const c = pageOf(p); return c ? `on_page(${call},\n  paper = ${rStr(c.paper)}, ink = ${rStr(c.ink)}, mute = ${rStr(c.mute)}${accent ? `, accent = ${rStr(accent)}` : ''}${keep ? `, keep = ${rVec(keep)}` : ''})` : call; }
function basePage(p, call) { const c = pageOf(p); return c ? `par(bg = ${rStr(c.paper)}, fg = ${rStr(c.mute)}, col = ${rStr(c.ink)}, col.axis = ${rStr(c.mute)}, col.lab = ${rStr(c.ink)}, col.main = ${rStr(c.ink)})\n${call}` : call; }
// One colour laid thinly over another, for shading.
const over = (paper, col, a) => `#${[1, 3, 5].map(i => Math.round(parseInt(paper.slice(i, i + 2), 16) * (1 - a) + parseInt(col.slice(i, i + 2), 16) * a).toString(16).padStart(2, '0')).join('')}`;

// Leave-one-out settings that mirror a forest plot setting (used by themes and "Match the forest plot").
export const LOO_FROM_FOREST = {
  loo_col_bg: 'col_square', loo_col_border: 'col_square_lines', loo_col: 'col_study',
  loo_col_diamond: 'col_diamond', loo_col_diamond_lines: 'col_diamond_lines', loo_col_predict: 'col_predict',
  loo_font: 'font', loo_fontsize: 'fontsize', loo_digits: 'digits',
};

// The same for the plots under More analyses: what a theme gives them.
// Diagnostic accuracy has journal colours of its own: Cochrane draws these studies as blue squares. "Classic grey" is a choice
// here, not the start, which is slate and dark red.
const DTA_OWN = { RevMan5: { dta_col_square: '#2040c8' }, JAMA: { dta_col_square: '#00008b', dta_col_study: '#000000', dta_col_curve: '#000000', dta_col_pooled: '#2b6ca3', dta_col_pred: '#2b6ca3' } };
const DTA_GREY = { dta_col_square: '#bebebe', dta_col_study: '#000000', dta_col_curve: '#000000', dta_col_pooled: '#808080', dta_col_pred: '#808080' };
export const dtaTheme = (p, key) => ({ ...applyTheme(p, key === 'start' ? 'meta' : key), ...(key === 'meta' ? DTA_GREY : {}) });
export const CUM_FROM_FOREST = Object.fromEntries(Object.entries(LOO_FROM_FOREST).map(([l, f]) => [l.replace('loo_', 'cum_'), f]));
export function moreLook(p) {
  const pg = pageOf(p), d = PLOT_DEFAULTS, coloured = pg || p.col_diamond !== d.col_diamond;   // any theme but the plain one
  return {
    ...Object.fromEntries([['dta_col_square', 'col_square'], ['dta_col_study', 'col_study'], ['dta_col_pooled', 'col_diamond'], ['dta_col_curve', 'col_study'], ['dta_col_pred', 'col_diamond']].map(([k, f]) => [k, coloured ? p[f] : d[k]])), ...(pg ? {} : DTA_OWN[p.layout]),
    ...Object.fromEntries(Object.entries(CUM_FROM_FOREST).map(([c, f]) => [c, p[f]])), tf_col: p.funnel_col, tf_col_fill: p.funnel_col,
    bub_col: pg ? p.col_diamond : d.bub_col, bub_col_line: pg ? pg.ink : d.bub_col_line,
    ...Object.fromEntries(['bau_col', 'gal_col', 'lab_col'].map(k => [k, pg ? p.col_diamond : d[k]])), lab_col_line: pg ? pg.ink : d.lab_col_line,
    tsa_col_z: pg ? pg.ink : d.tsa_col_z, tsa_col_bound: pg ? p.col_diamond : d.tsa_col_bound, tsa_col_naive: pg ? pg.mute : d.tsa_col_naive,
    tsa_col_fut: pg ? p.col_predict : d.tsa_col_fut,
    net_col_node: coloured ? p.col_diamond : d.net_col_node, net_col_line: pg ? pg.mute : d.net_col_line,
  };
}

// A colour still at its start, chosen for a white page, takes the theme's on another one.
const onTheme = (p, pg) => (pg ? { ...p, ...Object.fromEntries(Object.entries(moreLook(p)).filter(([k]) => /^(bub|bau|gal|lab|tsa|dta|net)_/.test(k) && p[k] === PLOT_DEFAULTS[k])) } : p);

// --- Plot language ----------------------------------------------------------
// The words meta draws in the plots, for the plot language the user picks.
// English writes nothing extra: meta's own labels are English.
export const PLOT_LANGS = [['en', 'English'], ['tr', 'Türkçe'], ['ar', 'العربية']];
const PT = {
  tr: {
    study: 'Çalışma', source: 'Kaynak', events: 'Olay', total: 'Toplam', time: 'Süre', cor: 'Korelasyon', rate: 'Hız', per: '{n} {unit} başına {what}', unit: 'kişi-yılı', mean: 'Ortalama', sd: 'SS',
    ci: '%95 GA', cipi: '%95 GA/TA', weight: 'Ağırlık', wC: 'Ağırlık\n(ortak)', wR: 'Ağırlık\n(rastgele)',
    exp: 'Deney', ctrl: 'Kontrol', common: 'Ortak etki modeli', random: 'Rastgele etkiler modeli', subgroups: 'Alt gruplar arasındaki fark testi', predict: 'Tahmin aralığı',
    het: 'Heterojenite: ', none: 'uygulanamaz', overall: 'Genel etki testi: ', overallC: 'Genel etki testi (ortak etki): ', overallR: 'Genel etki testi (rastgele etkiler): ',
    tot: 'Toplam', totC: 'Toplam (ortak etki)', totR: 'Toplam (rastgele etkiler)',
    totCI: 'Toplam (%95 GA)', totCCI: 'Toplam (ortak etki, %95 GA)', totRCI: 'Toplam (rastgele etkiler, %95 GA)',
    pval: 'P değeri', se: 'Standart hata', omitting: 'Hariç: ', loo: 'Birini dışarıda bırakma', adding: 'Eklenen: ', cum: 'Kümülatif meta-analiz', prop: 'Oran',
    fixed: 'Sabit', rnd: 'Rastgele', fixrnd: 'Sabit + Rastgele',
    sm: { OR: 'Odds oranı', RR: 'Risk oranı', RD: 'Risk farkı', MD: 'Ortalama fark', SMD: 'Standartlaştırılmış ortalama fark', HR: 'Hazard oranı', IRR: 'İnsidans hızı oranı', IRD: 'İnsidans hızı farkı', ROM: 'Ortalamalar oranı' },
    funnel: { PLOGIT: 'Logit dönüşümlü oran', PFT: 'Freeman-Tukey dönüşümlü oran', PAS: 'Arksinüs dönüşümlü oran', PLN: 'Log dönüşümlü oran', PRAW: 'Oran', MRAW: 'Ortalama', MLN: 'Log dönüşümlü ortalama', ZCOR: 'Fisher z dönüşümlü korelasyon', COR: 'Korelasyon', IRLN: 'Log dönüşümlü hız', IRS: 'Karekök dönüşümlü hız', IR: 'Hız' },
    script: ['Pooled tarafından {date} tarihinde yazılan meta-analiz betiği', '{name}: meta paketinden {fn}(){ver}', 'Aynı sonuçları ve grafikleri almak için R veya RStudio’da çalıştırın.', 'bir kez', 'Orman grafiği (dosyaya kaydetmek için filename = "forest.pdf" ekleyin)', 'Huni grafiği', 'Huni grafiği asimetrisi testi ({test})', 'Huni grafiği asimetrisi testi en az 10 çalışma gerektirir (sizde {k} var), bu yüzden çalıştırılmadı.', 'Birini dışarıda bırakma duyarlılık analizi', 'ggplot2 ile orman grafiği: önce fonksiyon, sonra grafik', 'Huni grafiği asimetrisi testi yok: odds oranları için geliştirilen testler her gruptaki olay sayısını gerektirir.', 'Orman grafiği (kaydetmek için önce pdf("forest.pdf", width = 11, height = 7) açın, ardından dev.off() çalıştırın)', 'Huni grafiği asimetrisi testi yok: dönüştürülmemiş bir korelasyonun standart hatası korelasyonun kendisine bağlıdır.'],
    names: { binary: 'İki grup, olaylar', continuous: 'İki grup, ortalamalar', proportion: 'Tek grup, oranlar', mean: 'Tek grup, ortalamalar', generic: 'Makalelerden oranlar', cor: 'Korelasyonlar', rate: 'Tek grup, hızlar', inc: 'İki grup, hızlar' },
  },
  ar: {
    study: 'الدراسة', source: 'المصدر', events: 'الأحداث', total: 'المجموع', time: 'الزمن', cor: 'الارتباط', rate: 'المعدل', per: '{what} لكل {n} {unit}', unit: 'سنة-شخص', mean: 'المتوسط', sd: 'الانحراف المعياري',
    ci: 'فترة الثقة 95%', cipi: 'فترة الثقة/التنبؤ 95%', weight: 'الوزن', wC: 'الوزن\n(المشترك)', wR: 'الوزن\n(العشوائي)',
    exp: 'التجريبية', ctrl: 'الضابطة', common: 'نموذج التأثير المشترك', random: 'نموذج التأثيرات العشوائية', subgroups: 'اختبار الفرق بين المجموعات الفرعية', predict: 'فترة التنبؤ',
    het: 'عدم التجانس: ', none: 'لا ينطبق', overall: 'اختبار التأثير الكلي: ', overallC: 'اختبار التأثير الكلي (المشترك): ', overallR: 'اختبار التأثير الكلي (العشوائي): ',
    tot: 'المجموع', totC: 'المجموع (التأثير المشترك)', totR: 'المجموع (التأثيرات العشوائية)',
    totCI: 'المجموع (فترة الثقة 95%)', totCCI: 'المجموع (المشترك، فترة الثقة 95%)', totRCI: 'المجموع (العشوائي، فترة الثقة 95%)',
    pval: 'القيمة الاحتمالية', se: 'الخطأ المعياري', omitting: 'باستثناء ', loo: 'حذف دراسة في كل مرة', adding: 'بإضافة ', cum: 'التحليل التلوي التراكمي', prop: 'النسبة',
    fixed: 'ثابت', rnd: 'عشوائي', fixrnd: 'ثابت + عشوائي',
    sm: { OR: 'نسبة الأرجحية', RR: 'نسبة الخطر', RD: 'فرق الخطر', MD: 'فرق المتوسطات', SMD: 'الفرق المعياري بين المتوسطات', HR: 'نسبة المخاطر', IRR: 'نسبة معدلات الحدوث', IRD: 'فرق معدلات الحدوث', ROM: 'نسبة المتوسطات' },
    funnel: { PLOGIT: 'النسبة بتحويل اللوجيت', PFT: 'النسبة بتحويل فريمان-توكي', PAS: 'النسبة بتحويل الجيب العكسي', PLN: 'النسبة بالتحويل اللوغاريتمي', PRAW: 'النسبة', MRAW: 'المتوسط', MLN: 'المتوسط بالتحويل اللوغاريتمي', ZCOR: 'الارتباط بتحويل فيشر z', COR: 'الارتباط', IRLN: 'المعدل بالتحويل اللوغاريتمي', IRS: 'المعدل بتحويل الجذر التربيعي', IR: 'المعدل' },
    script: ['نص تحليل تلوي كتبه Pooled بتاريخ {date}', '{name}: الدالة {fn}() من حزمة meta{ver}', 'شغّله في R أو RStudio للحصول على النتائج والرسوم نفسها.', 'مرة واحدة', 'مخطط الغابة (أضف filename = "forest.pdf" لحفظه في ملف)', 'مخطط القمع', 'اختبار عدم تماثل مخطط القمع ({test})', 'يحتاج اختبار عدم تماثل مخطط القمع إلى 10 دراسات على الأقل (لديك {k})، لذا لم يُشغَّل.', 'تحليل الحساسية بحذف دراسة في كل مرة', 'مخطط الغابة باستخدام ggplot2: الدالة أولًا ثم الرسم', 'لا يوجد اختبار لعدم تماثل مخطط القمع: الاختبارات المصمَّمة لنسب الأرجحية تحتاج إلى عدد الأحداث في كل مجموعة.', 'مخطط الغابة (لحفظه افتح أولًا pdf("forest.pdf", width = 11, height = 7) ثم شغّل dev.off() بعده)', 'لا يوجد اختبار لعدم تماثل مخطط القمع: الخطأ المعياري للارتباط غير المحوَّل يعتمد على الارتباط نفسه.'],
    names: { binary: 'مجموعتان، أحداث', continuous: 'مجموعتان، متوسطات', proportion: 'مجموعة واحدة، نسب', mean: 'مجموعة واحدة، متوسطات', generic: 'نسب من الأبحاث', cor: 'الارتباطات', rate: 'مجموعة واحدة، معدلات', inc: 'مجموعتان، معدلات' },
  },
};
const plotText = p => PT[p?.plot_lang] || null;
const PROP = new Set(['PLOGIT', 'PFT', 'PAS', 'PLN', 'PRAW']);
// What one group or one correlation gives, named in the plots instead of the code of its transformation. Null for the rest.
const plainName = (sm, L) => (PROP.has(sm) ? L?.prop || 'Proportion' : ['MRAW', 'MLN'].includes(sm) ? L?.mean || 'Mean' : CORS.has(sm) ? L?.cor || 'Correlation' : RATES.has(sm) ? L?.rate || 'Rate' : null);
// "Rate per 1,000 catheter days". English writes the thousands with a comma; in Turkish and Arabic that would be a decimal.
export function perText(what, st, L = plotText(st.plot)) {
  const n = perOf(st), unit = unitOf(st, L?.unit);
  return (L?.per || '{what} per {n} {unit}').replace(/\{(\w+)\}/g, (m, k) => ({ what, unit, n: L ? String(n) : n.toLocaleString('en') })[k]);
}
// The columns forest() draws for each data type and layout (checked against meta in tests).
// The name of a rate, or of a difference between rates, with the time it is for.
const rateName = (st, L = plotText(st.plot)) => perText(L?.sm[st.sm] || (st.sm === 'IRD' ? 'Rate difference' : plainName(st.sm, L)), st, L);
// Which data the forest plot can show: its columns and the lines under it, for the "Data shown" settings.
export const ONE_GROUP = ['proportion', 'mean', 'rate'];
export function dataChoices(scn, st) {
  const means = [['show_events', 'Mean'], ['show_sd', 'SD'], ['show_total', 'Total']], counts = [['show_events', 'Events'], ['show_total', 'Total']], timed = [['show_events', 'Events'], ['show_total', 'Time']];
  const raw = { binary: counts, proportion: counts, continuous: means, mean: means, generic: [['show_events', 'Effect as entered'], ['show_sd', 'Standard error']], cor: [['show_total', 'Total']], rate: timed, inc: timed }[scn] || [];
  return {
    columns: [...raw, ['show_effect', 'Effect and confidence interval'], ...(st.method === 'GLMM' ? [] : [['show_wcol', 'Weight']])],
    lines: [['show_het', 'Heterogeneity line'], ...(ONE_GROUP.includes(scn) ? [] : [['test_overall', 'Test for overall effect']]), ...(st.use_sub ? [['show_subtest', 'Test for subgroup differences']] : [])],
  };
}
const COLUMN_OF = [['show_events', /^(event|mean|TE)/, 'events'], ['show_sd', /^(sd|seTE)/, 'sd'], ['show_total', /^(n|time)(\.|$)/, 'total'], ['show_effect', /^(effect|ci$)/, 'effect'], ['show_wcol', /^w\./, 'weight']];
// The total comes last in its group, as in the data table. meta starts means with it, but for its RevMan layout.
const TOTAL_FIRST = ['continuous', 'mean'];
export function forestCols(scn, st) {
  const cols = everyCol(scn, st), stays = c => !COLUMN_OF.some(([k, re]) => st.plot?.[k] === false && re.test(c));
  return { left: cols.left.filter(stays), right: cols.right.filter(stays) };
}
function everyCol(scn, st) {
  const lay = st.plot?.layout || 'meta';
  const data = { binary: ['event.e', 'n.e', 'event.c', 'n.c'], continuous: ['mean.e', 'sd.e', 'n.e', 'mean.c', 'sd.c', 'n.c'], proportion: ['event.e', 'n.e'], mean: ['mean.e', 'sd.e', 'n.e'], generic: ['TE', 'seTE'], cor: ['n.e'], rate: ['event.e', 'time.e'], inc: ['event.e', 'time.e', 'event.c', 'time.c'] }[scn];
  const w = st.method === 'GLMM' ? [] : [...(st.common ? ['w.common'] : []), ...(st.random ? ['w.random'] : [])];
  if (lay === 'JAMA') return { left: ['studlab', ...data, ...w, 'effect.ci'], right: [] };
  if (lay === 'RevMan5') return { left: ['studlab', ...data, ...w, 'effect.ci'], right: [] };
  return { left: ['studlab', ...data], right: ['effect', 'ci', ...w] };
}
const rVec = labs => (labs.some(x => x != null) ? `c(${labs.map(x => (x == null ? 'NA' : rStr(x))).join(', ')})` : null);
// The effect in JAMA's words, such as "MD (95% CI)".
const jamaEffect = st => { const L = plotText(st.plot), sm = st.sm; const name = plainName(sm, L) || sm; return `${scaled(sm) ? perText(name, st) : name} (${L?.ci || '95% CI'})`; };
// forest() does not make room for a group name longer than its columns: it runs into the next name. Spaces before the first
// heading under it do. (Widths in ems.) Gives each column whose heading changes its new one.
function roomForNames(scn, st, cols, lab) {
  const em = s => [...s].reduce((n, c) => n + (/[A-ZÇĞİÖŞÜMWmw%]/.test(c) ? 0.75 : /[ .,;:()|Iil'-]/.test(c) ? 0.29 : 0.56), 0) * 1.07, out = {}, L = plotText(st.plot);
  if (!SCENARIOS[scn].arms) return out;
  for (const g of ['e', 'c']) {
    const own = cols.filter(c => c.endsWith(`.${g}`)); if (!own.length) continue;
    const name = st.labels?.[g] || L?.[g === 'e' ? 'exp' : 'ctrl'] || (g === 'e' ? 'Experimental' : 'Control'), head = c => lab(c) || { event: 'Events', n: 'Total', time: 'Time', mean: 'Mean', sd: 'SD' }[c.split('.')[0]];
    const short = em(name) + 0.7 - own.reduce((n, c) => n + em(head(c)), 0) - 0.45 * (own.length - 1);
    if (short > 0) out[own[0]] = ' '.repeat(Math.ceil(short / 0.25)) + head(own[0]);
  }
  return out;
}
const ownCols = p => /\b(left|right)(cols|labs)\b/.test(p.extra || '');
function forestLangArgs(scn, st) {
  const p = st.plot, L = plotText(p);
  const both = st.common && st.random, method = { MH: 'MH', Peto: 'Peto', GLMM: 'GLMM' }[st.method] || 'IV';
  // For rates, how much time they are for. meta breaks this over too many lines for some words, and then stops.
  const rate = scaled(st.sm) ? rateName(st) : null, head = rate && `${rate}\n${method}, ${both ? 'Fixed + Random' : st.random ? 'Random' : 'Fixed'}, 95% CI`;
  if (!L) {   // English: meta's own words, but room for long group names, and "Mean" and the like for its codes
    const own = [];
    if (rate && !st.labels?.smlab && p.layout !== 'JAMA') own.push(`smlab = ${rStr(p.layout === 'RevMan5' ? head : rate)}`);
    if (ownCols(p)) return own;
    const name = ['mean', 'cor', 'rate'].includes(scn) ? plainName(st.sm) : null;
    const { left, right } = forestCols(scn, st), room = roomForNames(scn, st, left, () => null), named = c => room[c] ?? (c === 'effect' ? name : c !== 'effect.ci' ? null : p.layout === 'JAMA' ? (name || rate ? jamaEffect(st) : null) : head);
    return [...[['left', left], ['right', right]].map(([side, cols]) => [side, rVec(cols.map(named))]).filter(x => x[1]).map(([side, v]) => `${side}labs = ${v}`), ...own];
  }
  const a = [], lay = p.layout, sm = st.sm;
  const smName = rate || (PROP.has(sm) ? L.prop : CORS.has(sm) ? L.cor : L.sm[sm]);
  const revHead = smName ? `${smName}\n${method}, ${both ? L.fixrnd : st.random ? L.rnd : L.fixed}, ${L.ci}` : null;
  const lab = c => {
    if (c === 'studlab') return lay === 'JAMA' ? L.source : L.study;
    if (/^event/.test(c)) return L.events;
    if (/^n(\.|$)/.test(c)) return L.total;
    if (/^time/.test(c)) return L.time;
    if (/^mean/.test(c)) return L.mean;
    if (/^sd/.test(c)) return L.sd;
    if (c === 'ci') return L.ci;
    if (c === 'w.common') return both ? L.wC : L.weight;
    if (c === 'w.random') return both ? L.wR : L.weight;
    if (c === 'effect') return PROP.has(sm) || CORS.has(sm) || RATES.has(sm) ? plainName(sm, L) : null;
    if (c === 'effect.ci') return lay === 'JAMA' ? jamaEffect(st) : revHead;
    return null;
  };
  // Your own leftcols / rightcols in the extra arguments win: labels would no longer line up.
  if (!ownCols(p)) {
    const { left, right } = forestCols(scn, st), room = roomForNames(scn, st, left, lab);
    const l = rVec(left.map(c => room[c] ?? lab(c))), r = rVec(right.map(lab));
    if (l) a.push(`leftlabs = ${l}`);
    if (r) a.push(`rightlabs = ${r}`);
  }
  const SC = SCENARIOS[scn];
  if (SC.arms && !st.labels?.e) a.push(`label.e = ${rStr(L.exp)}`);
  if (SC.arms && !st.labels?.c) a.push(`label.c = ${rStr(L.ctrl)}`);
  if (!st.labels?.smlab && lay !== 'JAMA') { const h = lay === 'RevMan5' ? revHead : smName; if (h) a.push(`smlab = ${rStr(h)}`); }
  const txt = lay === 'RevMan5' ? [both ? L.totCCI : L.totCI, both ? L.totRCI : L.totCI] : lay === 'JAMA' ? [both ? L.totC : L.tot, both ? L.totR : L.tot] : [L.common, L.random];
  if (st.common) a.push(`text.common = ${rStr(txt[0])}`);
  if (st.random) a.push(`text.random = ${rStr(txt[1])}`);
  if (st.random && st.prediction) a.push(`text.predict = ${rStr(L.predict)}`);
  if (p.show_het) a.push(`hetlab = ${rStr(L.het)}`);
  if (p.test_overall) {
    if (st.common) a.push(`label.test.overall.common = ${rStr(both ? L.overallC : L.overall)}`);
    if (st.random) a.push(`label.test.overall.random = ${rStr(both ? L.overallR : L.overall)}`);
  }
  if (st.use_sub && L.subgroups) for (const [on, k] of [[st.common, 'C'], [st.random, 'R']]) {
    if (on) a.push(`label.test.subgroup.${k === 'C' ? 'common' : 'random'} = ${rStr(`${L.subgroups}${both ? ` ${/\([^)]*\)/.exec(L[`overall${k}`])[0]}` : ''}: `)}`);
  }
  return a;
}

// --- R code builders -------------------------------------------------------

const rStr = s => JSON.stringify(String(s ?? ''));
const rNum = v => (v === '' || v == null || Number.isNaN(+v)) ? 'NA' : String(+v);

export function dataFrameCode(scn, rows, m) {
  const lines = colsOf(scn, m).map(c => {
    const vals = rows.map(r => c.type === 'text' ? rStr(r[c.key]) : rNum(r[c.key]));
    return `  ${c.key.includes('.') ? '`' + c.key + '`' : c.key} = c(${vals.join(', ')})`;
  });
  return `dat <- data.frame(\n${lines.join(',\n')},\n  check.names = FALSE\n)`;
}

// meta 9.0 changed defaults for Mantel-Haenszel pooling and forest plots. This keeps those of meta 8, which Pooled is
// tested with, so results do not change with the version. The engine and every exported script run it.
export const KEEP_META8 = 'if (packageVersion("meta") >= "9.0") settings.meta("meta8")';
// The test for funnel plot asymmetry. Egger's test is misleading for odds ratios and SMDs, whose size is tied to their own
// standard error (Cochrane Handbook 13.3.4.4). Harbord's needs event counts and Pustejovsky's the group sizes, so ready-made odds ratios and SMDs get no test.
// Harbord's and Peters' both suit odds ratios from event counts; pick is the one chosen on the page.
export function biasMethod(scn, sm, pick) {
  if (['OR', 'SMD'].includes(sm) && scn === 'generic') return null;
  if (sm === 'OR') return pick === 'Peters' ? 'Peters' : 'Harbord';
  if (sm === 'COR') return null;   // the standard error of a correlation depends on the correlation, unless it is transformed
  return sm === 'SMD' ? 'Pustejovsky' : 'Egger';
}

// Events per day are numbers such as 0.004, and their variance between studies is far smaller than the 0.00001 at which R
// stops looking for it. Rates that are pooled as they are therefore need a finer search, or the result would depend on the unit of time.
export const RAW_RATES = new Set(['IR', 'IRS', 'IRD']);
const tinyCode = (scn, sm) => {
  const rate = scn === 'inc' ? 'c((dat$event.e + 0.5) / dat$time.e, (dat$event.c + 0.5) / dat$time.c)' : '(dat$event + 0.5) / dat$time';
  return `tiny <- 1e-8 * max(${rate})${sm === 'IRS' ? '' : '^2'}\n`;
};
export function modelCode(scn, st) {
  const S = SCENARIOS[scn];
  const a = [];
  const rel = RATIO.has(st.sm);
  if (scn === 'binary') a.push('event.e, n.e, event.c, n.c');
  if (scn === 'continuous') a.push('n.e, mean.e, sd.e, n.c, mean.c, sd.c');
  if (scn === 'proportion') a.push('event, n');
  if (scn === 'mean') a.push('n, mean, sd');
  if (scn === 'cor') a.push('cor, n');
  if (scn === 'rate') a.push('event, time');
  if (scn === 'inc') a.push('event.e, time.e, event.c, time.c');
  if (scn === 'generic') a.push(st.input === 'se' ? 'TE = te, seTE = se' : rel ? 'TE = log(est), lower = log(lower), upper = log(upper)' : 'TE = est, lower = lower, upper = upper');
  a.push('studlab = studlab', 'data = dat', `sm = ${rStr(st.sm)}`);
  if (S.methods && st.method && st.method !== S.methodDefault) a.push(`method = ${rStr(st.method)}`);
  const zero = scn === 'binary' && zeroOf(st);
  if (scn === 'binary' && (st.method || 'MH') === 'MH') a.push(`MH.exact = ${zero === 'exact' ? 'TRUE' : 'FALSE'}`);   // the default changed in meta 9.0
  if (zero === 'TACC') a.push('incr = "TACC"');
  if (zero && st.allstudies) a.push('allstudies = TRUE');
  a.push(`common = ${st.common ? 'TRUE' : 'FALSE'}`, `random = ${st.random ? 'TRUE' : 'FALSE'}`);
  if (st.random) {
    a.push(`prediction = ${st.prediction ? 'TRUE' : 'FALSE'}`);
    const glmm = st.method === 'GLMM';
    if (!glmm) a.push(`method.tau = ${rStr(st.method_tau)}`);
    if (!glmm && st.use_sub && st.tau_common) a.push('tau.common = TRUE');
    a.push(`method.random.ci = ${rStr(st.hk ? 'HK' : 'classic')}`);
    if (st.hk && !glmm) a.push('adhoc.hakn.ci = "ci"');   // never narrower than the classic interval, in subgroups too
  }
  if (scn === 'continuous' && st.sm === 'SMD') a.push(`method.smd = ${rStr(st.smd || 'Hedges')}`);
  const raw = st.random && RAW_RATES.has(st.sm);
  if (raw) a.push('control = list(threshold = tiny, tol = tiny, maxiter = 1000)');
  if (perOf(st) !== 1) a.push(`irscale = ${perOf(st).toFixed(0)}`, `irunit = ${rStr(unitOf(st))}`);
  const L = st.labels || {};
  if (S.arms) {
    if (L.e) a.push(`label.e = ${rStr(L.e)}`);
    if (L.c) a.push(`label.c = ${rStr(L.c)}`);
  }
  if (L.left) a.push(`label.left = ${rStr(L.left)}`);
  if (L.right) a.push(`label.right = ${rStr(L.right)}`);
  if (st.use_sub) { a.push('subgroup = subgroup'); if (L.sub) a.push(`subgroup.name = ${rStr(L.sub)}`); }
  // Hartung-Knapp only with more than two studies and τ² above zero (Cochrane); otherwise the classic interval.
  const hk = st.random && st.hk ? '\nif (m$k < 3 || m$tau2 < ' + (raw ? 'tiny' : '1e-10') + ') m <- update(m, method.random.ci = "classic")' : '';
  return `${raw ? tinyCode(scn, st.sm) : ''}m <- ${S.fn}(${a.join(',\n' + ' '.repeat(S.fn.length + 6))})${hk}`;
}

const csv = s => String(s).split(/[\s,;]+/).filter(Boolean).map(Number).filter(n => !Number.isNaN(n));

const TABLE_WORDS = { study: 'study', events: 'events', total: 'total', time: 'time', mean: 'mean', sd: 'sd', weight: 'weight', weight_common: 'wC', weight_random: 'wR', exp: 'exp', ctrl: 'ctrl', het: 'het', none: 'none', overall: 'overall', overall_common: 'overallC', overall_random: 'overallR' };
// The same forest plot drawn with ggplot2, by forest_panel() in ggforest.js.
const RATIO_AXIS = new Set(['OR', 'RR', 'HR', 'IRR', 'MLN', 'ROM']);
// The axis settings of a plot (pre is '', loo_ or cum_) that R can draw. They stay when the data or the measure change,
// and a ratio has a log axis: with limits or ticks at 0 or below, forest() stops with an error. A proportion lies between 0 and 1,
// a correlation between -1 and 1, and a rate is not below 0, so limits beyond that were typed for something else.
const isNum = v => v !== '' && v != null && Number.isFinite(+v);
export function axisOf(p, sm, pre = '') {
  const lo = p[pre + 'xlim_lo'], hi = p[pre + 'xlim_hi'], ref = p[pre + 'ref'], at = csv(p[pre + 'at']), ratio = RATIO_AXIS.has(sm), fits = v => (ratio ? +v > 0 : PROP.has(sm) ? +v >= 0 && +v <= 1 : CORS.has(sm) ? Math.abs(+v) <= 1 : !RATES.has(sm) || +v >= 0);
  const both = isNum(lo) && isNum(hi), given = [...(both ? [lo, hi] : []), ...at, ...(isNum(ref) ? [ref] : [])], ticks = at.filter(fits);
  return {
    xlim: both && +lo < +hi && fits(lo) && fits(hi) ? [+lo, +hi] : null,
    at: ticks.length > 1 ? ticks : null,
    ref: isNum(ref) && fits(ref) ? +ref : null,
    unused: !given.every(fits) ? (ratio ? 'ratio' : CORS.has(sm) ? 'correlation' : RATES.has(sm) ? 'rate' : 'proportion') : both && +lo >= +hi ? 'order' : '',
  };
}
export function panelCode(st, title = st.labels?.xlab, table = false) {
  const p = st.plot, a = ['m'], L = plotText(p), sm = st.sm, ax = axisOf(p, sm);
  const set = (k, code) => { if (p[k] !== (GG[k] ?? PLOT_DEFAULTS[k])) a.push(code); };
  if (table) a.push('table = TRUE');
  if (title?.trim()) a.push(`title = ${rStr(title.trim())}`);
  const one = L && plainName(sm, L);
  if (one) a.push(`measure = ${rStr(one)}`);
  if (st.labels?.smlab) a.push(`xlab = ${rStr(st.labels.smlab)}`);
  else if (scaled(sm)) a.push(`xlab = ${rStr(`${rateName(st)} (${L?.ci || '95% CI'})`)}`);
  else if (L && !one) a.push(`xlab = ${rStr(`${L.sm[sm] || sm} (${L.ci})`)}`);
  const order = { effect: 'm$TE', weight: st.random ? '-m$w.random' : '-m$w.common', se: 'm$seTE', name: 'm$studlab' }[p.sort];
  if (order) a.push(`order = ${order}`);
  if (ax.xlim) a.push(`xlim = c(${ax.xlim.join(', ')})`);
  if (ax.at) a.push(`breaks = c(${ax.at.join(', ')})`);
  if (ax.ref != null) a.push(`ref = ${ax.ref}`);
  if (p.font !== 'sans') a.push(`font = ${rStr(p.font)}`);
  set('fontsize', `base_size = ${p.fontsize}`);
  if (!isAuto(p, 'squaresize')) a.push(`square = ${+(p.squaresize * p.spacing / 0.8).toFixed(3)}`);
  if (p.spacing !== 1) a.push(`spacing = ${p.spacing}`);
  if (!isAuto(p, 'plotwidth')) a.push(`width = ${p.plotwidth}`);
  if (p.lwd !== 1) a.push(`line = ${p.lwd}`);
  set('col_square', `col_study = ${rStr(p.col_square)}`);
  if (p.col_study !== p.col_square) a.push(`col_line = ${rStr(p.col_study)}`);
  set('col_diamond', `col_pooled = ${rStr(p.col_diamond)}`);
  if (p.col_predict !== p.col_diamond) a.push(`col_predict = ${rStr(p.col_predict)}`);
  if (p.digits !== 2) a.push(`digits = ${p.digits}`);
  set('digits_pval', `digits_p = ${p.digits_pval}`);
  if (!p.show_weights) a.push('by_weight = FALSE');
  if (!p.show_het) a.push('het = FALSE');
  if (!p.test_overall) a.push('test = FALSE');
  if (p.show_subtest === false && st.use_sub) a.push('test_sub = FALSE');
  const hide = COLUMN_OF.filter(([k]) => p[k] === false).map(x => x[2]); if (table && hide.length) a.push(`hide = ${rVec(hide)}`);
  const pg = pageOf(p); if (pg) a.push(`paper = ${rStr(pg.paper)}`, `ink = ${rStr(pg.ink)}`, `mute = ${rStr(pg.mute)}`);
  if (p.plain) a.push('plain = TRUE');
  if (L) a.push(`words = list(${Object.entries({ random: 'random', common: 'common', predict: 'predict', ci: 'ci', subgroups: 'subgroups', ...(table ? TABLE_WORDS : {}) }).map(([k, l]) => `${k} = ${rStr(L[l])}`).join(', ')})`);
  return `forest_panel(${a.join(',\n             ')})`;
}
export function forestCode(st, obj = 'm', scn = st.scn) {
  if (st.plot.layout === 'ggplot' && obj === 'm') return panelCode(st, undefined, true);
  const p = st.plot, d = PLOT_DEFAULTS, a = [obj], ax = axisOf(p, st.sm);
  let first = '';   // sums that forest() writes for other data, but does not find in these models
  const set = (k, code) => { if (p[k] !== d[k] && p[k] !== '' && p[k] != null) a.push(code); };
  if (p.layout !== 'meta') a.push(`layout = ${rStr(p.layout)}`);
  // Every layout shows the same data, but for the columns you leave out. JAMA's own has only the names and the results, no
  // tau2, and p values such as .17.
  const hidden = COLUMN_OF.some(([k]) => p[k] === false), moved = TOTAL_FIRST.includes(scn) && p.layout !== 'RevMan5';
  if (obj === 'm' && scn && (p.layout === 'JAMA' || hidden || moved) && !ownCols(p)) {
    const { left, right } = forestCols(scn, st), name = c => (ONE_GROUP.includes(scn) ? c.replace(/\.e$/, '') : c);
    if (scn === 'cor' && left.includes('n.e')) first = 'm$n.e <- m$n\n';
    a.push(`leftcols = ${rVec(left.map(name))}`); if (p.layout === 'meta' && hidden) a.push(`rightcols = ${rVec(right) || 'FALSE'}`);
    // The group names stand over the last column each group still has.
    for (const g of ['e', 'c']) { const on = left.filter(c => c.endsWith(`.${g}`)).pop(); if (on && SCENARIOS[scn].arms && (hidden || moved)) a.push(`label.${g}.attach = ${rStr(on)}`); }
  }
  // Settings you typed under "Extra arguments" win over the ones added here.
  const jama = p.layout === 'JAMA' && obj === 'm', typed = k => new RegExp(`\\b${k.replace('.', '\\.')}\\s*=`).test(p.extra || '');
  const add = (k, code) => { if (obj === 'm' && scn && !typed(k)) a.push(code); };
  // JAMA has no heading over the plot to name the effect, so the axis title does, under the outcome.
  if (jama) a.push(`xlab = ${rStr([st.labels?.xlab, st.labels?.smlab || jamaEffect(st)].filter(Boolean).join('\n'))}`);
  else {
    if (st.labels?.xlab) a.push(`xlab = ${rStr(st.labels.xlab)}`);
    if (st.labels?.smlab) a.push(`smlab = ${rStr(st.labels.smlab)}`);
  }
  const sorts = { effect: 'TE', weight: st.random ? '-w.random' : '-w.common', se: 'seTE', name: 'studlab' };
  if (obj === 'm' && sorts[p.sort]) a.push(`sortvar = ${sorts[p.sort]}`);
  if (ax.xlim) a.push(`xlim = c(${ax.xlim.join(', ')})`);
  // JAMA's row lines run up to the plot, and forest() starts the plot at the widest interval: leave a margin between them.
  // (Not for ratios: with limits of its own, forest() prints them unrounded on a log axis.)
  else if (jama && ['MD', 'SMD', 'RD', 'ASD', 'IRD'].includes(st.sm)) add('xlim', `xlim = c(-1, 1) * ${st.sm === 'IRD' ? perOf(st) * 1.08 : 1.08} * max(abs(c(m$lower, m$upper${st.prediction && st.random ? ', m$lower.predict, m$upper.predict' : ''})), na.rm = TRUE)`);
  if (ax.at) a.push(`at = c(${ax.at.join(', ')})`);
  if (ax.ref != null) a.push(`ref = ${ax.ref}`);
  if (p.font !== 'sans') a.push(`fontfamily = ${rStr(p.font)}`);
  set('fontsize', `fontsize = ${p.fontsize}`);
  if (!isAuto(p, 'fs_heading')) a.push(`fs.heading = ${p.fs_heading}`);
  if (!isAuto(p, 'squaresize')) a.push(`squaresize = ${p.squaresize}`);
  set('spacing', `spacing = ${p.spacing}`);
  if (!isAuto(p, 'plotwidth')) a.push(`plotwidth = "${p.plotwidth}cm"`);
  set('colgap', `colgap = "${p.colgap}cm"`);
  set('lwd', `lwd = ${p.lwd}`);
  set('col_square', `col.square = ${rStr(p.col_square)}`);
  set('col_square_lines', `col.square.lines = ${rStr(p.col_square_lines)}`);
  set('col_study', `col.study = ${rStr(p.col_study)}`);
  set('col_diamond', `col.diamond = ${rStr(p.col_diamond)}`);
  set('col_diamond_lines', `col.diamond.lines = ${rStr(p.col_diamond_lines)}`);
  if (st.prediction) set('col_predict', `col.predict = ${rStr(p.col_predict)}`);
  set('digits', `digits = ${p.digits}`);
  set('digits_pval', `digits.pval = ${p.digits_pval}`);
  if (['rate', 'inc'].includes(scn)) add('pooled.times', 'pooled.times = TRUE');   // the sum under Time, as under Total for the other data
  if (scn === 'rate' && st.use_sub && obj === 'm') first = 'm$time.e.w <- tapply(m$time, m$subgroup, sum)[m$subgroup.levels]\n';
  if (['continuous', 'mean'].includes(scn)) add('digits.sd', `digits.sd = ${p.digits}`);
  // With meta's small gap, a square or an interval at the edge of the plot touches the table.
  add('colgap.forest', `colgap.forest = "${+(+p.colgap + 0.4).toFixed(2)}cm"`);
  if (jama) { add('just', 'just = "right"'); add('print.tau2', 'print.tau2 = TRUE'); add('JAMA.pval', 'JAMA.pval = FALSE'); add('zero.pval', 'zero.pval = TRUE'); }
  if (jama && st.prediction && st.random) add('calcwidth.predict', 'calcwidth.predict = TRUE');
  // With few columns, such as after leaving some out, the table is narrower than these lines: they go below the axis.
  // With a line under each subgroup too, the names get the room it needs. (Widths in letters, a little on the safe side.)
  const WIDE = { event: 7, n: 6, time: 6, mean: 7, sd: 6, TE: 8, seTE: 9, effect: 20, w: 8 };
  const narrow = obj === 'm' && scn && 20 + forestCols(scn, st).left.slice(1).reduce((n, c) => n + (WIDE[c.split('.')[0]] || 7), 0) < ({ RevMan5: 74, JAMA: 54 }[p.layout] || 44);
  if (narrow && st.use_sub && p.show_het) add('calcwidth.hetstat', 'calcwidth.hetstat = TRUE');
  if (narrow && !jama && (p.show_het || p.test_overall || (st.use_sub && p.show_subtest !== false))) add('addrows.below.overall', `addrows.below.overall = ${st.labels?.xlab ? 3 : 2}`);
  if (!p.show_weights && obj === 'm') a.push('weight.study = "same"');
  if (!p.show_het) a.push('hetstat = FALSE');
  if (p.test_overall) a.push('test.overall = TRUE');
  if (p.show_subtest === false && st.use_sub && obj === 'm') a.push('test.subgroup = FALSE');
  if (obj === 'm' && scn) a.push(...forestLangArgs(scn, st));
  if (p.extra && p.extra.trim()) a.push(p.extra.trim().replace(/^,|,$/g, ''));
  return first + onPage(p, `forest(${a.join(',\n       ')})`);
}

// The names of the studies on a base R plot, kept apart by names_apart() (tools/ggforest/names.R). size: of the points.
const named = (p, at, names, size, cex = 0.8, side = 2) => { const pg = pageOf(p); return `\nnames_apart(${at}, ${names}${cex === 0.8 ? '' : `, cex = ${cex}`}, size = ${size}${side === 2 ? '' : `, side = ${side}`}${pg ? `, line = ${rStr(pg.mute)}` : ''})`; };
const funnelLines = pg => [`col.common = ${rStr(pg.mute)}`, `col.random = ${rStr(pg.mute)}`, `col.ref = ${rStr(pg.mute)}`];
const contourColours = pg => (pg ? [0.24, 0.15, 0.07].map(x => over(pg.paper, pg.mute, x)) : ['#d9d3c7', '#e7e2d8', '#f3f0ea']);
const contours = pg => ['contour = c(0.9, 0.95, 0.99)', `col.contour = ${rVec(contourColours(pg))}`];
// What the shades mean: the p value a study there would have by itself. The middle, where p is above 0.10, has no shade.
const contourKey = (p, pg) => `\nlegend("topright", c("p > 0.10", "0.05 to 0.10", "0.01 to 0.05", "p < 0.01"), fill = ${rVec([pg?.paper || '#ffffff', ...contourColours(pg)])}, border = ${rStr(pg?.mute || '#8d897f')}, box.col = ${rStr(pg?.mute || '#8d897f')}, bg = ${rStr(pg?.paper || '#ffffff')}, ${pg ? `text.col = ${rStr(pg.ink)}, ` : ''}cex = 0.8)`;
function funnelWords(st) {
  const L = plotText(st.plot), scale = RATES.has(st.sm) || CORS.has(st.sm) || st.sm === 'IRD' ? L?.funnel[st.sm] || L?.sm[st.sm] || { ZCOR: 'Fisher’s z', COR: 'Correlation', IRLN: 'Log rate', IRS: 'Square root of the rate', IR: 'Rate', IRD: 'Rate difference' }[st.sm] : '';
  const x = st.labels?.xlab ? st.labels.xlab + (scale && ` (${scale})`) : scale || (L && (L.funnel[st.sm] || L.sm[st.sm]));
  return [...(x ? [`xlab = ${rStr(x)}`] : []), ...(L ? [`ylab = ${rStr(L.se)}`] : [])];
}
export function funnelCode(st) {
  const p = st.plot, a = ['m'], pg = pageOf(p);
  if (p.funnel_contour) a.push(...contours(pg));
  a.push(`pch = ${p.funnel_pch}`, `bg = ${rStr(p.funnel_col)}`, `col = ${rStr(p.funnel_col)}`, `cex = ${p.funnel_cex}`);
  a.push(...funnelWords(st));
  if (p.font !== 'sans') a.push(`family = ${rStr(p.font)}`);
  if (pg) a.push(...funnelLines(pg));
  return basePage(p, `${p.funnel_studlab ? 'f <- ' : ''}funnel(${a.join(', ')})`) + (p.funnel_contour && p.funnel_legend ? contourKey(p, pg) : '') + (p.funnel_studlab ? named(p, 'f$xvals, f$yvals', 'm$studlab', +p.funnel_cex) : '');
}

// meta 8.5 stops when it writes the name of a logistic model under these results, so it gets the name here. One study, or
// a few, without events in one group have no estimate: the model then gives an endless interval.
const namedGlmm = (st, x) => (st.scn === 'binary' && st.method === 'GLMM' ? `\n${x}$method <- "Logistic regression model (GLMM)"\nnone <- which(${x}$seTE > 100); ${x}$TE[none] <- ${x}$lower[none] <- ${x}$upper[none] <- NA` : '');
export function looCode(st) {
  const pooled = st.random ? 'random' : 'common';
  const sorts = {
    effect: 'TE',
    precision: 'seTE',
    // order by the pooled estimate left after omitting each study
    loo: `metainf(m, pooled = "${pooled}")$TE[seq_along(m$TE)]`,
  };
  const sv = sorts[st.plot?.loo_sort];
  return `m.inf <- metainf(m, pooled = "${pooled}"${sv ? `, sortvar = ${sv}` : ''})${namedGlmm(st, 'm.inf')}`;
}

export const looHasP = st => !ONE_GROUP.includes(st.scn);
// Leave-one-out and cumulative results are drawn by the same forest(), with settings of their own (loo_, cum_).
function resultsForestCode(st, pre, obj, word, title) {
  const p = st.plot, d = PLOT_DEFAULTS, a = [obj], ax = axisOf(p, st.sm, pre), v = k => p[pre + k];
  const set = (k, code) => { if (v(k) !== d[pre + k] && v(k) !== '' && v(k) != null) a.push(code); };
  const under = [st.labels?.xlab, scaled(st.sm) ? rateName(st) : ''].filter(Boolean).join('\n');   // the title over the plot does not say what the rates are for
  if (under) a.push(`xlab = ${rStr(under)}`);
  if (v('smlab') && v('smlab').trim()) a.push(`smlab = ${rStr(v('smlab').trim())}`);
  // metainf() and metacum() have no p value column for one-group data (no null hypothesis to test).
  const cols = looHasP(st) ? ['pval', 'tau2', 'tau', 'I2'] : ['tau2', 'tau', 'I2'];
  const extra = cols.filter(c => v('show_' + c) !== false);
  if (extra.length < cols.length) a.push(`rightcols = c(${['effect', 'ci', ...extra].map(rStr).join(', ')})`);
  if (st.prediction && v('prediction') === false) a.push('prediction = FALSE');
  if (perOf(st) !== 1) a.push(`irscale = ${perOf(st).toFixed(0)}`);   // it is not taken over from the model
  if (v('type') === 'diamond') a.push('type = "diamond"');
  if (ax.xlim) a.push(`xlim = c(${ax.xlim.join(', ')})`);
  if (ax.at) a.push(`at = c(${ax.at.join(', ')})`);
  if (ax.ref != null) a.push(`ref = ${ax.ref}`);
  if (v('font') && v('font') !== 'sans') a.push(`fontfamily = ${rStr(v('font'))}`);
  set('fontsize', `fontsize = ${v('fontsize')}`);
  set('digits', `digits = ${v('digits')}`);
  if (!isAuto(p, pre + 'squaresize')) a.push(`squaresize = ${v('squaresize')}`);
  set('lwd', `lwd = ${v('lwd')}`);
  set('spacing', `spacing = ${v('spacing')}`);
  set('plotwidth', `plotwidth = "${v('plotwidth')}cm"`);
  if (CORS.has(st.sm)) a.push('colgap.forest.right = "0.8cm"');   // the heading Correlation is longer than its numbers
  set('col_bg', `col.bg = ${rStr(v('col_bg'))}`);
  set('col_border', `col.border = ${rStr(v('col_border'))}`);
  set('col', `col = ${rStr(v('col'))}`);
  set('col_diamond', `col.diamond = ${rStr(v('col_diamond'))}`);
  set('col_diamond_lines', `col.diamond.lines = ${rStr(v('col_diamond_lines'))}`);
  if (v('col_predict') !== d[pre + 'col_predict']) a.push(`col.predict = ${rStr(v('col_predict'))}`, `col.predict.lines = ${rStr(v('col_predict'))}`, `col.bg.predict = ${rStr(v('col_predict'))}`, `col.border.predict = ${rStr(v('col_predict'))}`);
  const L = plotText(p), named = CORS.has(st.sm) || RATES.has(st.sm) || PROP.has(st.sm) ? plainName(st.sm, L) : null, own = /\b(left|right)(cols|labs)\b/.test(v('extra') || '');
  let words = '';
  if (!L && !PROP.has(st.sm) && named && !own) a.push(`rightlabs = ${rVec(['effect', 'ci', ...extra].map(c => (c === 'effect' ? named : null)))}`);
  if (L) {
    // metainf() names each row "Omitting <study>" and metacum() "Adding <study>"; say it in the plot language.
    words = `${obj}$studlab <- sub("^${word} ", ${rStr(L[word === 'Adding' ? 'adding' : 'omitting'])}, ${obj}$studlab)\n`;
    if (!own) {
      a.push(`leftlabs = ${rStr(L.study)}`);
      a.push(`rightlabs = ${rVec(['effect', 'ci', ...extra].map(c => (c === 'effect' ? named : c === 'ci' ? L.cipi : c === 'pval' ? L.pval : null)))}`);
    }
    if (!(v('smlab') && v('smlab').trim())) a.push(`smlab = ${rStr(L[title])}`);
    a.push(st.random ? `text.random = ${rStr(L.random)}` : `text.common = ${rStr(L.common)}`);
    if (st.random && st.prediction && v('prediction') !== false) a.push(`text.predict = ${rStr(L.predict)}`);
  }
  if (v('extra') && v('extra').trim()) a.push(v('extra').trim().replace(/^,|,$/g, ''));
  return words + onPage(p, a.length > 2 ? `forest(${a.join(',\n       ')})` : `forest(${a.join(', ')})`);
}
export const looForestCode = st => resultsForestCode(st, 'loo_', 'm.inf', 'Omitting', 'loo');

// Draw a ggplot2 figure and say how to save it at its own size (cairo_pdf keeps letters such as τ).
export const panelScript = (code, name, paper = 'white') => [`figure <- ${code}`, 'print(figure)', 'size <- attr(figure, "forest")',
  `# ggplot2::ggsave("${name}.png", figure, width = size$width, height = size$height, dpi = 300, bg = "${paper}")`,
  `# ggplot2::ggsave("${name}.pdf", figure, width = size$width, height = size$height, device = cairo_pdf${paper === 'white' ? '' : `, bg = "${paper}"`})`];
const SCRIPT_EN = ['Meta-analysis script written by Pooled on {date}', '{name}: {fn}() from the meta package{ver}', 'Run it in R or RStudio to get the same results and plots.', 'once', 'Forest plot (add filename = "forest.pdf" to save it to a file)', 'Funnel plot', 'Test for funnel plot asymmetry ({test})', 'The test for funnel plot asymmetry needs at least 10 studies (you have {k}), so it is not run.', 'Leave-one-out sensitivity analysis', 'Forest plot in ggplot2: the function first, then the plot', 'No test for funnel plot asymmetry: the ones made for odds ratios need the number of events in each group.', 'Forest plot (to save it, open pdf("forest.pdf", width = 11, height = 7) first and run dev.off() after it)', 'No test for funnel plot asymmetry: the standard error of an untransformed correlation depends on the correlation itself.'];
export function fullScript(scn, rows, st, versions) {
  if (SCENARIOS[scn].network) return netScript(scn, rows, st, versions);
  if (SCENARIOS[scn].dta) return dtaScript(rows, st, versions);
  st = { ...st, scn };
  const S = SCENARIOS[scn], L = plotText(st.plot);
  const today = new Date();
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const k = rows.length, gg = st.plot?.layout === 'ggplot', bias = biasMethod(scn, st.sm, st.bias);
  // The comments follow the plot language too.
  const c = (i, v = {}) => '# ' + (L ? L.script : SCRIPT_EN)[i].replace(/\{(\w+)\}/g, (m, x) => v[x] ?? m);
  const script = [
    c(0, { date }),
    c(1, { name: L ? L.names[scn] : S.name, fn: S.fn, ver: versions ? ` (meta ${versions.meta}, ${versions.R})` : '' }),
    c(2),
    '',
    `# install.packages(${gg ? 'c("meta", "ggplot2")' : '"meta"'})   ${c(3)}`,
    'library(meta)',
    KEEP_META8,
    '',
    ...(pageOf(st.plot) ? [ON_PAGE, ''] : []),
    dataFrameCode(scn, rows, st),
    '',
    ...(st.random && RAW_RATES.has(st.sm) ? ['# ' + (FINE_TXT[st.plot?.plot_lang] || FINE_TXT.en)] : []),
    modelCode(scn, st),
    'summary(m)',
    '',
    ...(gg ? [c(9), GGFOREST.split('\n\n# Several panels')[0], '', ...panelScript(forestCode(st, 'm', scn), 'forest', pageOf(st.plot)?.paper)] : [c(pageOf(st.plot) ? 11 : 4), forestCode(st, 'm', scn)]),
    '',
    c(5),
    funnelCode(st),
    '',
    !bias ? c(st.sm === 'COR' ? 12 : 10) : k >= 10 ? `${c(6, { test: bias })}\nmetabias(${st.use_sub ? 'update(m, subgroup = NULL)' : 'm'}, method.bias = "${bias}")` :
      `${c(7, { k })}\n# metabias(m, method.bias = "${bias}")`,
    '',
    c(8),
    looCode(st),
    'm.inf',
    looForestCode(st),
    '',
    ...moreScript(scn, st, k),
  ].join('\n');
  return script.includes('names_apart(') ? script.replace(`${KEEP_META8}\n`, () => `${KEEP_META8}\n\n${NAMES_APART}\n`) : script;
}

// --- More analyses (two-group and one-group data) ---------------------------------
// Comments in the script, in the plot language.
const MORE_TXT = {
  en: ['Subgroup analysis: the model above pools each subgroup and tests the difference', 'Meta-regression on the covariate', 'Bubble plot of the meta-regression', 'Trim-and-fill: adjusts for funnel plot asymmetry by imputing missing studies', 'Cumulative meta-analysis, adding studies in table order', 'Trial sequential analysis (needs the RTSA package)', 'Plot heading: the final estimate with its own interval, not that of the estimate from when the boundary was crossed'],
  tr: ['Alt grup analizi: yukarıdaki model her alt grubu birleştirir ve farkı test eder', 'Ortak değişken üzerinde meta-regresyon', 'Meta-regresyonun kabarcık grafiği', 'Kırp-ve-doldur: eksik çalışmaları ekleyerek huni grafiği asimetrisini düzeltir', 'Kümülatif meta-analiz, çalışmalar tablo sırasıyla eklenir', 'Ardışık deneme analizi (RTSA paketi gerekir)', 'Grafik başlığı: son tahmin kendi aralığıyla verilir, sınırın geçildiği andaki tahminin aralığıyla değil'],
  ar: ['تحليل المجموعات الفرعية: يجمع النموذج أعلاه كل مجموعة فرعية ويختبر الفرق بينها', 'الانحدار التلوي على المتغيّر المصاحب', 'مخطط الفقاعات للانحدار التلوي', 'التشذيب والملء: يصحّح عدم تماثل مخطط القمع بإضافة الدراسات المفقودة', 'التحليل التلوي التراكمي، بإضافة الدراسات بترتيب الجدول', 'تحليل التجارب المتتابعة (يتطلب حزمة RTSA)', 'عنوان المخطط: التقدير النهائي مع فترته الخاصة، لا فترة التقدير وقت تجاوز الحد'],
};
const FINE_TXT = {
  en: 'Rates per unit of time are tiny numbers, so the variance between studies (tau2) is searched for in finer steps',
  tr: 'Birim zaman başına hızlar çok küçük sayılardır; bu yüzden çalışmalar arası varyans (tau2) daha ince adımlarla aranır',
  ar: 'المعدلات لكل وحدة زمن أرقام صغيرة جدًا، لذا يُبحث عن التباين بين الدراسات (tau2) بخطوات أدق',
};
const LOOK_TXT = {
  en: ['Baujat plot: which studies add most to the heterogeneity, and which move the pooled result most', 'Galbraith (radial) plot: studies outside the dashed lines are further from the common effect than chance explains', 'Names of the studies', 'L’Abbé plot: the event rate in one group against the other', 'Influence of each study (metafor): studentised residual, Cook’s distance and hat value'],
  tr: ['Baujat grafiği: heterojeniteye en çok katkı yapan ve birleşik sonucu en çok değiştiren çalışmalar', 'Galbraith (radyal) grafiği: kesikli çizgilerin dışındaki çalışmalar ortak etkiden şansla açıklanamayacak kadar uzaktır', 'Çalışmaların adları', 'L’Abbé grafiği: bir gruptaki olay oranına karşı diğer gruptaki olay oranı', 'Her çalışmanın etkisi (metafor): öğrencileştirilmiş artık, Cook uzaklığı ve hat değeri'],
  ar: ['مخطط بوجا: الدراسات الأكثر إسهامًا في عدم التجانس والأكثر تأثيرًا في النتيجة المجمّعة', 'مخطط غالبريث (الشعاعي): الدراسات خارج الخطوط المتقطعة أبعد عن التأثير المشترك مما تفسّره الصدفة', 'أسماء الدراسات', 'مخطط لابيه: معدل الأحداث في مجموعة مقابل الأخرى', 'تأثير كل دراسة (metafor): الباقي الاستيودنتي ومسافة كوك وقيمة الرافعة'],
};
// The words on their axes. In English meta's own words stay, but for the radial plot's, which are long.
const LOOK_AXES = {
  tr: { bauX: 'Toplam heterojeniteye katkı', bauY: 'Genel sonuca etki', galX: '1 / standart hata', galY: 'Etki / standart hata (z)', rate: 'Olay oranı ({g})' },
  ar: { bauX: 'الإسهام في عدم التجانس الكلي', bauY: 'التأثير في النتيجة الكلية', galX: 'مقلوب الخطأ المعياري', galY: 'التأثير / الخطأ المعياري (z)', rate: 'معدل الأحداث ({g})' },
};
// What the meta-regression puts in the model: one or two covariates, and the subgroups if you ask for them.
export const moderators = st => [...(st.use_cov ? ['cov', ...(st.use_cov2 ? ['cov2'] : [])] : []), ...(st.use_sub && st.reg_sub ? ['subgroup'] : [])];
export function metaregCode(st) { return `mr <- metareg(m, ~ ${moderators(st).join(' + ')})`; }
// Base R plots: larger or smaller words on the axes.
const axisText = x => (+x && +x !== 1 ? [`cex.axis = ${+x}`, `cex.lab = ${+x}`] : []);
const range2 = (p, k) => { const lo = p[k + '_lo'], hi = p[k + '_hi']; return lo !== '' && hi !== '' && Number.isFinite(+lo) && Number.isFinite(+hi) && +lo < +hi ? `c(${+lo}, ${+hi})` : null; };
export function bubbleCode(st) {
  const L = st.labels || {}, pg = pageOf(st.plot), p = onTheme(st.plot, pg), a = ['mr'], T = plotText(p), ylab = p.bub_ylab.trim() || (scaled(st.sm) ? rateName(st) : CORS.has(st.sm) ? T?.cor : T?.sm[st.sm] || T?.funnel[st.sm]);
  if (L.cov) a.push(`xlab = ${rStr(L.cov)}`);
  if (ylab) a.push(`ylab = ${rStr(ylab)}`);
  // A little room either side, so the outermost bubbles are not cut off.
  const xlim = range2(p, 'bub_xlim') || 'range(dat$cov) + c(-0.12, 0.12) * diff(range(dat$cov))';
  a.push(`xlim = ${xlim}`);
  if (range2(p, 'bub_ylim') && !(RATIO_AXIS.has(st.sm) && +p.bub_ylim_lo <= 0)) a.push(`ylim = ${range2(p, 'bub_ylim')}`);
  a.push(`col = ${rStr(p.bub_col)}`, `bg = ${rStr(pg ? over(pg.paper, p.bub_col, 0.33) : p.bub_col + '55')}`);
  if (+p.bub_max !== PLOT_DEFAULTS.bub_max) a.push(`max.cex = ${+p.bub_max}`);
  if (!p.bub_regline) a.push('regline = FALSE');
  else { if (p.bub_col_line !== PLOT_DEFAULTS.bub_col_line) a.push(`col.line = ${rStr(p.bub_col_line)}`); if (+p.bub_lwd !== 1) a.push(`lwd = ${+p.bub_lwd}`); }
  if (!p.bub_ref) a.push('ref = NA'); else if (pg) a.push(`col.ref = ${rStr(pg.mute)}`);
  a.push(...axisText(p.bub_text));
  if (!p.bub_studlab) return basePage(p, `bubble(${a.join(', ')})`);
  // The height and the size of each bubble, as bubble() works them out.
  const y = { PLOGIT: 'plogis(m$TE)', PAS: 'sin(m$TE)^2', IRS: 'm$TE^2', ZCOR: 'tanh(m$TE)' }[st.sm] || (RATIO.has(st.sm) || st.sm === 'IRLN' ? 'exp(m$TE)' : 'm$TE');
  return basePage(p, `bubble(${a.join(', ')})`) + `\nw <- if (mr$method %in% c("FE", "EE", "CE")) m$w.common else m$w.random` + named(p, `dat$cov, ${y}${scaled(st.sm) ? ' * m$irscale' : ''}`, 'm$studlab', `pmax(0.5, ${+p.bub_max} * w / max(w, na.rm = TRUE))`, +p.bub_labsize, +p.bub_pos);
}
export function trimfillCode() { return 'tf <- trimfill(m)'; }
const OPEN = { 21: 1, 22: 0, 23: 5, 24: 2 };   // the same shapes, not filled in, for the studies that were added
export function trimfillFunnelCode(st) {
  const p = st.plot, a = ['tf'], pg = pageOf(p);
  if (p.tf_contour) a.push(...contours(pg));
  a.push(...funnelWords(st));
  a.push(`pch = ifelse(tf$trimfill, ${OPEN[p.tf_pch] ?? 1}, ${+p.tf_pch})`, `bg = ${rStr(p.tf_col)}`, `col = ${p.tf_col_fill === p.tf_col ? rStr(p.tf_col) : `ifelse(tf$trimfill, ${rStr(p.tf_col_fill)}, ${rStr(p.tf_col)})`}`, `cex = ${+p.tf_cex}`, ...axisText(p.tf_text));
  if (pg) a.push(...funnelLines(pg));
  return basePage(p, `${p.tf_studlab ? 'f <- ' : ''}funnel(${a.join(', ')})`) + (p.tf_contour && p.tf_legend ? contourKey(p, pg) : '') + (p.tf_studlab ? named(p, 'f$xvals, f$yvals', 'tf$studlab', +p.tf_cex) : '');
}
// The model a plot of single studies compares them with: the one the page reports.
export const pooledBy = st => (st.random ? 'random' : 'common');
// How much each study pulls on the pooled result: metafor's case diagnostics, on the model the page reports.
export function influenceCode(st) {
  const tau = !st.random ? '"EE"' : st.method === 'GLMM' ? '"ML"' : rStr(st.method_tau);
  return `inf <- influence(metafor::rma.uni(yi = m$TE, sei = m$seTE, slab = m$studlab, method = ${tau}${st.random && RAW_RATES.has(st.sm) ? ', control = m$control' : ''}))`;
}
export function baujatCode(st) {
  const pg = pageOf(st.plot), p = onTheme(st.plot, pg), W = LOOK_AXES[p.plot_lang], a = ['m', `pooled = "${pooledBy(st)}"`];
  if (W) a.push(`xlab = ${rStr(W.bauX)}`, `ylab = ${rStr(W.bauY)}`);
  a.push(`pch = ${+p.bau_pch}`, `cex = ${+p.bau_cex}`, `col = ${rStr(p.bau_col)}`, `bg = ${rStr(pg ? over(pg.paper, p.bau_col, 0.33) : p.bau_col + '55')}`);
  a.push('studlab = FALSE');
  if (!p.bau_grid) a.push('grid = FALSE'); else if (pg) a.push(`col.grid = ${rStr(over(pg.paper, pg.mute, 0.4))}`);
  // Most studies are crowded in the corner, so by default only those that stand out have their names on them.
  const all = 'b$studlab', most = 'ifelse(b$x > 0.2 * max(b$x, na.rm = TRUE) | b$y > 0.2 * max(b$y, na.rm = TRUE), b$studlab, "")';
  const names = p.bau_names === 'none' ? '' : named(p, 'b$x, b$y', p.bau_names === 'all' ? all : most, +p.bau_cex, +p.bau_labsize) + `   # ${(LOOK_TXT[p.plot_lang] || LOOK_TXT.en)[2]}`;
  const size = axisText(p.bau_text), call = basePage(p, `${names && 'b <- '}baujat(${a.join(', ')})`) + names;   // baujat() takes no text size, so par() does
  return size.length ? `old <- par(${size.join(', ')})\n${call}\npar(old)` : call;
}
const FILLED = { 21: 16, 22: 15, 23: 18, 24: 17 };   // radial() fills only these
export function galbraithCode(st) {
  const pg = pageOf(st.plot), p = onTheme(st.plot, pg), W = LOOK_AXES[p.plot_lang], L = LOOK_TXT[p.plot_lang] || LOOK_TXT.en, a = ['m'];
  if (p.gal_band) a.push('level = 0.95');
  a.push(`xlab = ${rStr(W?.galX || '1 / standard error')}`, `ylab = ${rStr(W?.galY || 'Effect / standard error (z)')}`);
  a.push(`pch = ${FILLED[p.gal_pch] ?? 16}`, `cex = ${+p.gal_cex}`, `col = ${rStr(p.gal_col)}`, `xlim = c(0, ${p.gal_names === 'none' ? 1.05 : 1.25} * max(1 / m$seTE, na.rm = TRUE))`, ...axisText(p.gal_text));
  const call = basePage(p, `radial(${a.join(', ')})`);
  if (p.gal_names === 'none') return call;
  const all = p.gal_names === 'all';
  return `${call}
precision <- 1 / m$seTE; z <- m$TE / m$seTE   # ${L[2]}
who <- ${all ? 'm$studlab' : 'ifelse(abs(z - coef(lm(z ~ precision - 1)) * precision) > qnorm(0.975), m$studlab, "")'}` + named(p, 'precision, z', 'who', +p.gal_cex, +p.gal_labsize, 4);
}
export function labbeCode(st) {
  const pg = pageOf(st.plot), p = onTheme(st.plot, pg), W = LOOK_AXES[p.plot_lang], T = plotText(p), L = st.labels || {}, glmm = st.method === 'GLMM', M = glmm ? 'sized' : 'm', a = [M, 'xlim = c(0, top)', 'ylim = c(0, top)'];
  if (W) a.push(`xlab = ${rStr(W.rate.replace('{g}', () => L.c || T.ctrl))}`, `ylab = ${rStr(W.rate.replace('{g}', () => L.e || T.exp))}`);
  a.push(`cex = ${+p.lab_cex}`, `col = ${rStr(p.lab_col)}`, `bg = ${rStr(pg ? over(pg.paper, p.lab_col, 0.33) : p.lab_col + '55')}`);
  a.push('lty.common = 2', 'lty.random = 1', ...['common', 'random'].flatMap(x => [`col.${x} = ${rStr(p.lab_col_line)}`, `lwd.${x} = ${+p.lab_lwd}`]));
  a.push(p.lab_ref ? `col.nulleffect = ${rStr(pg ? pg.mute : '#a0a0a0')}` : 'nulleffect = FALSE');
  a.push(...axisText(p.lab_text));
  const sized = glmm ? 'sized <- m; sized$w.common <- sized$w.random <- m$n.e + m$n.c   # a logistic model has no weights: the circles show the number of people\n' : '';
  return `${sized}top <- min(1, 1.08 * max(m$event.e / m$n.e, m$event.c / m$n.c, na.rm = TRUE))\n${basePage(p, `labbe(${a.join(', ')})`)}${p.lab_studlab ? `\nw <- sqrt(${M}$w.${st.random && !st.common ? 'random' : 'common'})   # as labbe() sizes the circles` + named(p, 'm$event.c / m$n.c, m$event.e / m$n.e', 'm$studlab', `${4 * p.lab_cex} * w / max(w, na.rm = TRUE)`, +p.lab_labsize) : ''}`;
}
// The order in which the studies are added.
export const cumSort = st => { const v = st.plot?.cum_sort; return v === 'precision' ? 'seTE' : v === 'cov' && st.use_cov ? 'dat$cov' : null; };
export function cumCode(st) { const by = cumSort(st); return `m.cum <- metacum(m, pooled = "${st.random ? 'random' : 'common'}"${by ? `, sortvar = ${by}` : ''})${namedGlmm(st, 'm.cum')}`; }
export const cumForestCode = st => resultsForestCode(st, 'cum_', 'm.cum', 'Adding', 'cum');
// Trial sequential analysis settings, with defaults.
// pc: the event rate of the control group in %, '' for the one of the studies.
export const TSA_DEFAULTS = { alpha: 0.05, power: 0.9, mc: '', adj: 'D2', futility: 'non-binding', pc: '', ran: false };
// An analysis run before there were futility boundaries goes on without them.
export const tsaOf = st => ({ ...TSA_DEFAULTS, ...(st.tsa?.ran ? { futility: 'none' } : {}), ...(st.tsa || {}) });
// RTSA 0.2.2 also lists the risk difference, but stops there with an error whatever it is given.
export const tsaAvailable = (scn, sm) => (scn === 'binary' && ['RR', 'OR'].includes(sm)) || (scn === 'continuous' && sm === 'MD');
// The smallest effect worth detecting: the one entered, else a conventional default for ratios
// (a 20% relative reduction). Mean differences depend on the outcome's units, so they have no default: null means the user must enter one.
export function tsaMC(scn, st) {
  const T = tsaOf(st);
  if (T.mc !== '' && T.mc != null && Number.isFinite(+T.mc)) return +T.mc;
  return st.sm === 'MD' ? null : 0.8;
}
export function tsaCode(scn, st) {
  const T = tsaOf(st), pc = scn === 'binary' && +T.pc > 0 && +T.pc < 100 ? +(T.pc / 100).toFixed(6) : null;
  const mc = tsaMC(scn, st);
  const data = scn === 'binary'
    ? 'tsa_dat <- data.frame(study = dat$studlab, eI = dat$event.e, nI = dat$n.e, eC = dat$event.c, nC = dat$n.c)'
    : 'tsa_dat <- data.frame(study = dat$studlab, mI = dat$mean.e, sdI = dat$sd.e, nI = dat$n.e, mC = dat$mean.c, sdC = dat$sd.c, nC = dat$n.c)\n# The patients’ standard deviation, pooled over the studies. Left to itself, RTSA 0.2.2 puts the standard error of the pooled result here.\nsd_mc <- with(dat, sqrt(sum((n.e - 1) * sd.e^2 + (n.c - 1) * sd.c^2) / sum(n.e + n.c - 2)))';
  const a = ['type = "analysis"', 'data = tsa_dat', `outcome = ${rStr(st.sm)}`, `mc = ${mc}`, ...(pc ? [`pC = ${pc}`] : []), ...(scn === 'binary' ? [] : ['sd_mc = sd_mc']), 'side = 2',
    `alpha = ${+T.alpha}`, `beta = ${+(1 - T.power).toFixed(3)}`, `futility = ${rStr(T.futility)}`, 'es_alpha = "esOF"', ...(T.futility === 'none' ? [] : ['es_beta = "esOF"']),
    `random_adj = ${rStr(T.adj)}`, `fixed = ${st.random ? 'FALSE' : 'TRUE'}`];
  return `${data}\ntsa <- RTSA(${a.join(', ')})`;
}
function moreScript(scn, st, k) {
  const L = MORE_TXT[st.plot?.plot_lang] || MORE_TXT.en, c = i => '# ' + L[i], out = [];
  if (st.use_sub) out.push(c(0), 'summary(m)', '');
  if (moderators(st).length) out.push(c(1), metaregCode(st), 'mr', ...(st.use_cov ? [c(2), bubbleCode(st)] : []), '');
  if (k >= 3) out.push(c(3), trimfillCode(), 'tf', trimfillFunnelCode(st), '');
  out.push(c(4), cumCode(st), 'm.cum', cumForestCode(st), '');
  const N = LOOK_TXT[st.plot?.plot_lang] || LOOK_TXT.en;
  if (k >= 3) out.push('# ' + N[0], baujatCode(st), '', '# ' + N[4], influenceCode(st), 'inf', '', '# ' + N[1], galbraithCode(st), '');
  if (scn === 'binary') out.push('# ' + N[3], labbeCode(st), '');
  // Trial sequential analysis needs an extra package, so it is in the script only once you have run it.
  if (tsaAvailable(scn, st.sm) && st.tsa?.ran) {
    if (tsaMC(scn, st) == null) out.push(c(5), '# Set mc to the smallest mean difference worth detecting, then remove the # signs:', ...['install.packages("RTSA")', 'library(RTSA)', ...tsaCode(scn, { ...st, tsa: { ...(st.tsa || {}), mc: 0 } }).replace('mc = 0,', 'mc = ...,').split('\n'), 'tsa', 'plot(tsa)'].map(x => '# ' + x), '');
    else out.push(c(5), '# install.packages("RTSA")', 'library(RTSA)', tsaCode(scn, st), 'tsa', c(6), tsaPlotCode(st), '');
  }
  return out;
}

// --- Network meta-analysis (netmeta) ------------------------------------------------
// The treatments in table order, and the reference: the chosen one if it is in the data, else the first.
export function netTreatments(rows) { return [...new Set(rows.flatMap(r => [r.treat, r.treat2]).map(x => String(x ?? '').trim()).filter(Boolean))]; }
export function netRef(rows, st) { const T = netTreatments(rows); return T.includes(st.ref) ? st.ref : T[0] || ''; }
// The treatments from the oldest or least active to the newest, for the funnel plot: the chosen order, or the reference and then the table's.
export function netOrder(rows, st) { const T = netTreatments(rows), first = [...(Array.isArray(st.order) ? st.order : []), netRef(rows, st), ...T]; return [...new Set(first)].filter(x => T.includes(x)); }
export function netCode(scn, st, rows) {
  const arm = scn === 'netbin' ? 'event = event, n = n' : 'n = n, mean = mean, sd = sd';
  const a = ['p', `reference.group = ${rStr(netRef(rows, st))}`, `common = ${st.common ? 'TRUE' : 'FALSE'}`, `random = ${st.random ? 'TRUE' : 'FALSE'}`];
  if (st.random) a.push(`method.tau = ${rStr(st.method_tau)}`);
  a.push(`small.values = ${rStr(st.small || 'desirable')}`);
  if (scn === 'netgen') {
    const rel = RATIO.has(st.sm), l = x => (rel ? `log(${x})` : x), several = new Set(rows.map(r => r.studlab)).size < rows.length;
    a.splice(0, 1, 'TE = TE, seTE = seTE, treat1 = treat, treat2 = treat2', 'studlab = studlab', 'data = dat', `sm = ${rStr(st.sm)}`);
    // Printed results are rounded, so those of a study with three groups never add up exactly. validate() stops real mistakes.
    if (several) a.push('tol.multiarm = max(dat$seTE) / 2');
    return `dat$TE <- ${l('dat$est')}\ndat$seTE <- (${l('dat$upper')} - ${l('dat$lower')}) / (2 * qnorm(0.975))\nnm <- netmeta(${a.join(',\n              ')})`;
  }
  return `p <- pairwise(treat = treat, ${arm}, studlab = studlab, data = dat, sm = ${rStr(st.sm)})\nnm <- netmeta(${a.join(', ')})`;
}
// The network plots in colour (tools/ggforest/network.R). An Arabic line that also holds Latin names or numbers starts with a mark
// (202b) that keeps it right to left; 200e keeps the % beside its number.
export const netColour = p => p?.net_look === 'colour';
const NET_WORDS = {
  tr: { study: '%s çalışma', studies: '%s çalışma', indirect_only: 'Yalnızca dolaylı karşılaştırılanlar', treatment: 'Tedavi', against: '%s ile karşılaştırma', random: 'rastgele etkiler modeli', common: 'ortak etki modeli', ci: '%95 GA', vs: '%s ve %s', comparison: 'Karşılaştırma', direct: 'Doğrudan tahmin', indirect: 'Dolaylı tahmin', network: 'Ağ tahmini', k: 'Çalışma', share: 'Doğrudan kanıt', pscore: 'P-skoru' },
  ar: { study: '\u202bالدراسات: %s', studies: '\u202bالدراسات: %s', indirect_only: 'مقارنة غير مباشرة فقط', treatment: 'العلاج', against: '\u202bمقارنة مع %s', random: 'نموذج التأثيرات العشوائية', common: 'نموذج التأثير المشترك', ci: '\u202bفترة الثقة \u200e95%', vs: '\u202b%s مقابل %s', comparison: '\u202bالمقارنة', direct: 'التقدير المباشر', indirect: 'التقدير غير المباشر', network: 'تقدير الشبكة', k: 'الدراسات', share: 'الدليل المباشر', pscore: 'درجة P' },
};
// Colourful has a colour for each treatment; "Modern" and the themes with a page colour draw the same plots in the theme's colours.
const netModern = p => netColour(p) || p?.layout === 'ggplot';
const inR = s => s.replace(/[\u202b\u200e]/g, m => `\\u${m.charCodeAt(0).toString(16)}`);
function netColourCode(fn, p, args = []) {
  const c = pageOf(p), W = NET_WORDS[p.plot_lang], a = ['nm', ...args];
  if (p.font !== 'sans') a.push(`font = ${rStr(p.font)}`);
  if (c) a.push(`paper = ${rStr(c.paper)}, ink = ${rStr(c.ink)}, mute = ${rStr(c.mute)}`);
  if (W) a.push(inR(`words = c(${Object.entries(W).map(([k, v]) => `${k} = ${rStr(v)}`).join(', ')})`));
  return `${fn}(${a.join(', ')})`;
}
// The width network_rows() gives its plot, in cm, until you choose one.
export const netWidth = p => +(9.4 * p.fontsize / 10).toFixed(1);
// Sizes, axis and decimals of the two forest plots, for network.R.
function netRowArgs(st) {
  const p = st.plot, ax = axisOf(p, st.sm, 'net_'), a = netColour(p) ? [] : [`colours = ${rVec([p.col_square, p.col_study, p.col_diamond])}`];
  if (+p.fontsize !== 10) a.push(`size = ${+p.fontsize}`);
  a.push(`plot = ${isAuto(p, 'plotwidth') ? netWidth(p) : +p.plotwidth}`);
  if (!isAuto(p, 'squaresize')) a.push(`square = ${+(p.squaresize / 0.8).toFixed(3)}`);
  if (+p.lwd !== 1) a.push(`lwd = ${+p.lwd}`);
  if (+p.spacing !== 1) a.push(`spacing = ${+p.spacing}`);
  if (+p.digits !== 2) a.push(`digits = ${+p.digits}`);
  if (ax.xlim) a.push(`xlim = ${`c(${ax.xlim.join(', ')})`}`);
  if (ax.at) a.push(`at = c(${ax.at.join(', ')})`);
  return a;
}
// The same for netmeta's own forest plots, which hand these on to meta's forest(). left: the columns before the plot, written out when
// there are more than netmeta's own. RevMan 5 and JAMA leave the results out unless they are named.
function netMetaArgs(st, left, leftlabs, more) {
  const p = st.plot, d = PLOT_DEFAULTS, ax = axisOf(p, st.sm, 'net_'), W = NET_WORDS[p.plot_lang], own = p.layout !== 'meta', a = [];
  if (own) a.push(`layout = ${rStr(p.layout)}`);
  if (own || W || more) a.push(`leftcols = ${rVec([...left, ...(own ? ['effect', 'ci'] : [])])}`, inR(`leftlabs = ${rVec([...leftlabs, ...(own ? [st.sm, W?.ci || '95% CI'] : [])])}`));
  if (own) a.push('rightcols = FALSE'); else if (W) a.push(inR(`rightlabs = ${rVec([st.sm, W.ci])}`));
  if (p.font !== 'sans') a.push(`fontfamily = ${rStr(p.font)}`);
  const set = (k, arg, v = +p[k]) => { if (p[k] !== d[k]) a.push(`${arg} = ${v}`); };
  set('fontsize', 'fontsize'); if (!isAuto(p, 'fs_heading')) a.push(`fs.heading = ${+p.fs_heading}`);
  if (!isAuto(p, 'squaresize')) a.push(`squaresize = ${+p.squaresize}`);
  set('spacing', 'spacing'); if (!isAuto(p, 'plotwidth')) a.push(`plotwidth = "${+p.plotwidth}cm"`);
  set('colgap', 'colgap', `"${+p.colgap}cm"`); set('lwd', 'lwd');
  for (const [k, arg] of [['col_square', 'col.square'], ['col_square_lines', 'col.square.lines'], ['col_study', 'col.study']]) if (own || p[k] !== d[k]) a.push(`${arg} = ${rStr(p[k])}`);
  set('digits', 'digits');
  if (ax.xlim) a.push(`xlim = c(${ax.xlim.join(', ')})`);
  if (ax.at) a.push(`at = c(${ax.at.join(', ')})`);
  return a;
}
const netModel = (st, W) => W?.[st.random ? 'random' : 'common'];
export function netgraphCode(st, rows = []) {
  const sized = st?.scn !== 'netgen';   // nobody types the number of people beside a ratio
  const d = PLOT_DEFAULTS, pg = pageOf(st?.plot), p = onTheme({ ...d, ...st?.plot }, pg), x = (k, n) => +(n * p[k]).toFixed(2);
  if (netColour(p)) return netColourCode('network_graph', p, [...(p.net_n && sized ? ['n = TRUE'] : []), ...(p.net_dashes ? [] : ['indirect = FALSE']), ...(p.net_k ? [] : ['studies = FALSE']), ...[['net_point', 'circle'], ['net_line', 'line'], ['net_text', 'text']].filter(([k]) => +p[k] !== 1).map(([k, a]) => `${a} = ${+p[k]}`)]);
  // Room beside the graph for long treatment names, and the study counts away from the middle, where lines cross.
  const longest = Math.max(0, ...netTreatments(rows).map(t => t.length)) * p.net_text, room = `scale = ${Math.min(1.6, 1.1 + 0.02 * Math.max(0, longest - 8)).toFixed(2)}${p.net_k ? ', pos.number.of.studies = 0.42' : ''}${p.net_n && sized ? ', labels = paste0(nm$trts, "\\n(n = ", nm$n.trts, ")")' : ''}`;
  const a = ['nm', 'thickness = "number.of.studies"', `lwd.max = ${x('net_line', 6)}`, `number.of.studies = ${p.net_k ? 'TRUE' : 'FALSE'}`, 'points = TRUE', `cex.points = ${x('net_point', 4)}`, `col.points = ${rStr(p.net_col_node)}`, `col = ${rStr(p.net_col_line)}`];
  if (pg && p.net_k) a.push(`col.number.of.studies = ${rStr(pg.paper)}`, `bg.number.of.studies = ${rStr(pg.ink)}`);
  const graph = `netgraph(${[...a, 'multiarm = FALSE', 'plastic = FALSE', `cex = ${x('net_text', 1.1)}`, ...(p.net_k ? [`cex.number.of.studies = ${x('net_text', 1.1)}`] : []), 'offset = 0.04', room].join(', ')})`;
  return (p.font === 'sans' ? '' : `par(family = ${rStr(p.font)})\n`) + basePage(p, graph);
}
export function netForestCode(st) {
  const p = st.plot, L = st.labels || {}, W = NET_WORDS[p.plot_lang], cols = [...(p.net_col_k ? ['k'] : []), ...(p.net_pscore ? ['pscore'] : [])], order = ['effect', 'name'].includes(p.net_sort) ? p.net_sort : '';
  const words = ['xlab', 'left', 'right'].filter(k => L[k]);
  if (netModern(p)) return netColourCode('network_forest', p, [...words.map(k => `${k} = ${rStr(L[k])}`), ...(L.smlab?.trim() ? [`heading = ${rStr(L.smlab.trim())}`] : []), ...(order ? [`order = ${rStr(order)}`] : []), ...(cols.length ? [`columns = ${rVec(cols)}`] : []), ...netRowArgs(st)]);
  const a = ['nm', `sortvar = ${{ effect: 'TE', name: 'nm$trts' }[order] || '-Pscore'}`, ...words.map(k => `${{ xlab: 'xlab', left: 'label.left', right: 'label.right' }[k]} = ${rStr(L[k])}`)];
  if (L.smlab?.trim()) a.push(`smlab = ${rStr(L.smlab.trim())}`);
  else if (W) a.push(inR(`smlab = paste0(sprintf(${rStr(W.against)}, nm$reference.group), "\\n", ${rStr(netModel(st, W))})`));
  a.push(...netMetaArgs(st, ['studlab', ...cols.map(c => (c === 'k' ? 'k' : 'Pscore'))], [W?.treatment || 'Treatment', ...cols.map(c => (c === 'k' ? W?.k || 'Studies' : W?.pscore || 'P-score'))], cols.length > 0));
  return onPage(p, `forest(${a.join(', ')})`);
}
export function netsplitForestCode(st) {
  const p = st.plot, d = PLOT_DEFAULTS, W = NET_WORDS[p.plot_lang];
  if (netModern(p)) return netColourCode('network_split', p, netRowArgs(st));
  const a = ['netsplit(nm)', 'show = "both"'];
  if (W) a.push(inR(`text.direct = ${rStr(W.direct)}, text.indirect = ${rStr(W.indirect)}, text.overall = ${rStr(W.network)}, smlab = ${rStr(netModel(st, W))}`));
  a.push(...netMetaArgs(st, ['studlab', 'k', 'prop', 'I2'], [W?.comparison || 'Comparison', W?.k || 'Studies', W?.share || 'Direct\nevidence', 'I²']));
  for (const [k, arg] of [['col_diamond', 'col.diamond'], ['col_diamond_lines', 'col.diamond.lines']]) if (p.layout !== 'meta' || p[k] !== d[k]) a.push(`${arg} = ${rStr(p[k])}`);
  return onPage(p, `forest(${a.join(', ')})`);
}
// The ranking as bars, the best on top, and each comparison's studies around the average of that comparison (Chaimani, Salanti 2012).
const NET_AXES = {
  en: ['P-score (0: worst, 1: best)', '%s, centred at the average of its comparison', 'Standard error'],
  tr: ['P-skoru (0: en kötü, 1: en iyi)', '%s, kendi karşılaştırmasının ortalamasına göre', 'Standart hata'],
  ar: ['\u202bدرجة P (الأسوأ 0، الأفضل 1)', '\u202b%s بالنسبة إلى متوسط المقارنة نفسها', 'الخطأ المعياري'],
};
const NET_HUES = [['#1d4ed8', '#d97706', '#059669', '#c026d3', '#b91c1c', '#0891b2', '#65a30d', '#7c3aed'], ['#5b8def', '#d98a1f', '#1fa37a', '#c65bd0', '#e5605f', '#1f9fbd', '#7fa82f', '#9a7bf0']];
const netPlot = st => { const d = PLOT_DEFAULTS, pg = pageOf(st.plot); return [onTheme({ ...d, ...st.plot }, pg), pg, NET_AXES[st.plot.plot_lang] || NET_AXES.en]; };
const withFont = (p, code) => (p.font === 'sans' ? '' : `par(family = ${rStr(p.font)})\n`) + basePage(p, code);
export const rankHeight = rows => +(1.1 + 0.36 * netTreatments(rows).length).toFixed(1);
export function netRankCode(st, rows = []) {
  const [p, pg, W] = netPlot(st), longest = Math.max(4, ...netTreatments(rows).map(x => x.length)), x = +(p.fontsize / 10).toFixed(2), of = st.random ? 'random' : 'common';
  const fill = netColour(p) ? `network_look(nm, ${rStr(pg?.paper || '#ffffff')}, ${rStr(pg?.ink || '#1e293b')}, ${rStr(pg?.mute || '#475569')}, ${rStr(p.font)}, list())$col[names(rank)]` : rStr(p.net_col_node);
  return `rank <- sort(netrank(nm)$ranking.${of})\n` + withFont(p, `par(mar = c(4.2, ${+(1.2 + 0.5 * x * Math.min(longest, 44)).toFixed(1)}, 0.6, 3), las = 1)\nbars <- barplot(rank, horiz = TRUE, xlim = c(0, 1), border = NA, col = ${fill}, cex.names = ${x}, xlab = ${inR(rStr(W[0]))})\ntext(rank, bars, sprintf("%.${+p.digits}f", rank), pos = 4, cex = ${x}, xpd = NA)`);
}
// The names of the comparisons stand under the plot: beside the points they would cover some. Two columns if they fit.
const netFunnelKey = (st, rows) => {
  const by = new Map(); if (st.plot.net_fun_legend) for (const r of rows) by.set(r.studlab, [...(by.get(r.studlab) || []), ...(r.treat2 ? [r.treat, r.treat2] : [r.treat])]);
  const names = [...new Set([...by.values()].flatMap(T => T.flatMap((a, i) => T.slice(i + 1).filter(b => b !== a).map(b => [a, b].sort().join(':')))))], cols = Math.max(0, ...names.map(x => x.length)) > 42 ? 1 : 2;
  return { cols, lines: Math.ceil(names.length / cols) };
};
export const netFunnelHeight = (st, rows) => +(5.5 + 0.2 * netFunnelKey(st, rows).lines).toFixed(1);
export function netFunnelCode(st, rows = []) {
  const [p, pg, W] = netPlot(st), dark = pg && parseInt(pg.paper.slice(1, 3), 16) < 110, key = netFunnelKey(st, rows);
  const a = ['nm', `order = ${rVec(netOrder(rows, st))}`, 'pch = rep_len(c(16, 17, 15, 18), pairs)', `col = rep_len(${rVec(NET_HUES[dark ? 1 : 0])}, pairs)`, `cex = ${+p.net_fun_cex}`, inR(`xlab = ${rStr(W[1].replace('%s', st.sm))}, ylab = ${rStr(W[2])}`), 'legend = FALSE', ...(pg ? funnelLines(pg) : [])];
  return 'pairs <- sum(nm$A.matrix > 0) / 2   # the comparisons that were studied directly\n' + withFont(p, `par(mar = c(${+(5 + key.lines).toFixed(1)}, 4.2, 0.8, 0.8))\nf <- funnel(${a.join(', ')})`) +
    (key.lines ? `\nkey <- unique(f[, c("comparison", "pch", "col")])\nlegend(grconvertX(0.5, "ndc"), grconvertY(0.01, "ndc"), key$comparison, pch = key$pch, col = key$col, ncol = ${key.cols}, xjust = 0.5, yjust = 0, bty = "n", cex = 0.9, xpd = NA)` : '');
}
// Once a boundary is crossed, plot() heads the graph with the final estimate beside the interval of another one, the
// median unbiased estimate from that moment (print() gives the pair). Without it, the heading keeps the final interval.
const TSA_HEADING = 'tsa$results$seq_inf[c("median_unbiased", "median_unbiased_z")] <- NULL';
// RTSA prints numbers under every look, also where they run into each other: those that do are left out. AIS (reached) and
// HARIS (needed) always stay; if these two are close, the second goes under the first.
const TSA_AXIS = x => `x.axis <- p.tsa$scales$get_scales("x"); at <- x.axis$breaks; words <- x.axis$labels
near <- ${+(0.075 * x).toFixed(4)} * max(1.1, at); keep <- grepl("IS$", words)
if (sum(keep) == 2 && diff(range(at[keep])) < near) words[keep][2] <- paste0("\\n\\n\\n", words[keep][2])
for (i in which(!keep)) keep[i] <- all(abs(at[i] - at[keep]) >= near)
x.axis$breaks <- at[keep]; x.axis$labels <- words[keep]   # numbers that would run into each other are left out
`;
// RTSA draws with ggplot2 and has no settings for its look, so they are changed on the finished plot.
export function tsaPlotCode(st) {
  const d = PLOT_DEFAULTS, pg = pageOf(st.plot), p = onTheme(st.plot, pg), g = 'ggplot2::', x = +p.tsa_text || 1, add = [];
  const fut = tsaOf(st).futility !== 'none', cols = ['tsa_col_bound', ...(fut ? ['tsa_col_fut'] : []), 'tsa_col_naive', 'tsa_col_z'], own = pg || cols.some(k => p[k] !== d[k]);
  if (own) add.push(`${g}scale_colour_manual(name = "", values = c(aline = ${rStr(p.tsa_col_bound)}, ${fut ? `bline = ${rStr(p.tsa_col_fut)}, ` : ''}naiveline = ${rStr(p.tsa_col_naive)}, zline = ${rStr(p.tsa_col_z)}),\n    labels = c("alpha boundaries", ${fut ? '"beta boundaries", ' : ''}"naive boundaries", "z scores"))`);
  if (x !== 1) add.push(`${g}theme(${[['axis.title.x', 10], ['axis.title.y', 10], ['axis.text.x', 9], ['axis.text.y', 9], ['legend.text', 9], ['plot.tag', 9], ['plot.caption', 8]].map(([k, n]) => `${k} = ${g}element_text(size = ${+(n * x).toFixed(1)})`).join(', ')}, plot.margin = ${g}margin(${(1.4 * x - 0.4).toFixed(2)}, 0.1, 0.1, 0.1, "cm"))`);   // room above for the heading
  const off = [...(p.tsa_head ? [] : ['tag = NULL']), ...(p.tsa_note ? [] : ['caption = NULL'])]; if (off.length) add.push(`${g}labs(${off.join(', ')})`);
  const lwd = +p.tsa_lwd !== d.tsa_lwd ? `for (i in which(vapply(p.tsa$layers, function(l) inherits(l$geom, "GeomLine") && grepl("zline", deparse(l$mapping$colour)[1]), NA))) p.tsa$layers[[i]]$aes_params$linewidth <- ${+p.tsa_lwd}\n` : '';
  return `${TSA_HEADING}\np.tsa <- plot(tsa)\ny.axis <- p.tsa$scales$get_scales("y"); y.axis$name <- "Cumulative Z-score"   # RTSA writes Cummulative\n${TSA_AXIS(x)}${lwd}${add.length ? `p.tsa <- p.tsa + ${add.join(' +\n  ')}\n` : ''}` + onPage(p, 'print(p.tsa)', p.tsa_col_bound, cols.map(k => p[k]));
}
const NET_TXT = {
  en: ['Network meta-analysis script written by Pooled on {date}', '{name}: netmeta(){ver}', 'Run it in R or RStudio to get the same results and plots.', 'once', 'Arm-level data to one row per comparison, then the network model', 'Network graph: line width is the number of studies', 'Forest plot against the reference, best P-score first', 'League table of every pair of treatments', 'Ranking by P-score', 'Consistency: direct against indirect evidence, and the design-by-treatment decomposition', 'Estimates and standard errors on the scale of the analysis, then the network model', 'Comparison-adjusted funnel plot, with the treatments in your order, and Egger’s test (10 studies or more)', 'Use netmeta 3.9-0 or newer: with studies of three or more groups, older versions give a slightly different tau2 for each reference'],
  tr: ['Pooled tarafından {date} tarihinde yazılan ağ meta-analizi betiği', '{name}: netmeta(){ver}', 'Aynı sonuçları ve grafikleri almak için R veya RStudio’da çalıştırın.', 'bir kez', 'Kol düzeyindeki veriler karşılaştırma başına bir satıra, ardından ağ modeli', 'Ağ grafiği: çizgi kalınlığı çalışma sayısıdır', 'Referansa karşı orman grafiği, en yüksek P-skoru önce', 'Her tedavi çiftinin lig tablosu', 'P-skoruna göre sıralama', 'Tutarlılık: doğrudan ve dolaylı kanıt, tasarım-tedavi ayrıştırması', 'Analiz ölçeğinde tahminler ve standart hatalar, ardından ağ modeli', 'Karşılaştırmaya göre düzeltilmiş huni grafiği (tedaviler sizin sıranızla) ve Egger testi (en az 10 çalışma)', 'netmeta 3.9-0 veya daha yenisini kullanın: üç veya daha çok gruplu çalışmalarda eski sürümler her referans için biraz farklı bir tau2 verir'],
  ar: ['نص تحليل تلوي شبكي كتبه Pooled بتاريخ {date}', '{name}: الدالة netmeta(){ver}', 'شغّله في R أو RStudio للحصول على النتائج والرسوم نفسها.', 'مرة واحدة', 'بيانات الأذرع إلى صف لكل مقارنة، ثم نموذج الشبكة', 'مخطط الشبكة: عرض الخط هو عدد الدراسات', 'مخطط الغابة مقابل العلاج المرجعي، الأعلى في درجة P أولًا', 'جدول الدوري لكل زوج من العلاجات', 'الترتيب حسب درجة P', 'الاتساق: الدليل المباشر مقابل غير المباشر، وتفكيك التصميم والعلاج', 'التقديرات والأخطاء المعيارية على مقياس التحليل، ثم نموذج الشبكة', 'مخطط القمع المعدّل حسب المقارنة، بترتيبك للعلاجات، واختبار Egger (10 دراسات أو أكثر)', 'استخدم netmeta 3.9-0 أو أحدث: في الدراسات ذات الثلاث مجموعات أو أكثر تعطي الإصدارات الأقدم قيمة tau2 مختلفة قليلًا لكل علاج مرجعي'],
};
function netScript(scn, rows, st, versions) {
  const S = SCENARIOS[scn], lang = st.plot?.plot_lang;
  const L = NET_TXT[lang] || NET_TXT.en;
  const today = new Date();
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const c = (i, v = {}) => '# ' + L[i].replace(/\{(\w+)\}/g, (m, x) => v[x] ?? m);
  const name = { tr: { netbin: 'Ağ, olaylar', netcont: 'Ağ, ortalamalar', netgen: 'Ağ, oranlar' }, ar: { netbin: 'شبكة، أحداث', netcont: 'شبكة، متوسطات', netgen: 'شبكة، نِسب' } }[lang]?.[scn] || S.name;
  return [
    c(0, { date }),
    c(1, { name, ver: versions ? ` (${versions.netmeta ? `netmeta ${versions.netmeta}, ` : ''}meta ${versions.meta}, ${versions.R})` : '' }),
    c(2), '',
    `# install.packages("netmeta")   ${c(3)}`, ...(scn === 'netgen' && st.random && st.method_tau !== 'DL' && new Set(rows.map(r => r.studlab)).size < rows.length ? [c(12)] : []),
    'library(netmeta)', KEEP_META8, '', ...(netModern(st.plot) ? [NETWORK, ''] : pageOf(st.plot) ? [ON_PAGE, ''] : []),
    dataFrameCode(scn, rows, st), '',
    c(scn === 'netgen' ? 10 : 4),
    netCode(scn, st, rows),
    'summary(nm)', '',
    c(5), netgraphCode(st, rows), '',
    c(6), netForestCode(st), '',
    c(7), 'netleague(nm, digits = 2)', '',
    c(8), 'netrank(nm)', netRankCode(st, rows), '',
    c(9), 'netsplit(nm)', netsplitForestCode(st), 'decomp.design(nm)', '',
    c(11), netFunnelCode(st, rows), 'if (nm$k >= 10) metabias(metagen(f$TE.adj, f$seTE, method.tau = "DL"), method.bias = "Egger")', '',
  ].join('\n');
}

// --- Diagnostic accuracy (tools/ggforest/dta.R, on lme4) ---------------------------
export const LEVELS = [90, 95, 99];
const levelOf = st => (LEVELS.includes(+st.level) ? +st.level : 95);
// How common the condition is, in %, as typed: "5, 20". null: a number that is not one. Empty: the studies' own.
export function prevalences(text) {
  const list = String(text ?? '').split(/[;\s]+|,(?!\d)|,(?=\d+\s*(?:,|$))/).map(x => x.replace(/[%٪]/g, '').replace(',', '.')).filter(Boolean).map(Number);
  return list.every(x => x > 0 && x < 100) ? list.slice(0, 6) : null;
}
export const dtaCode = st => `fit <- dta_fit(dat${['full', 'separate'].includes(st.method) ? `, model = "${st.method}"` : ''}${levelOf(st) === 95 ? '' : `, level = ${levelOf(st) / 100}`})`;
export const dtaPeopleCode = st => { const p = prevalences(st.prev); return `dta_people(fit${p?.length ? `, prevalence = c(${p.map(x => +(x / 100).toFixed(6)).join(', ')})` : ''})`; };
const DTA_WORDS = {
  tr: { study: 'Çalışma', sens: 'Duyarlılık', spec: 'Özgüllük', ci: '%{n} GA', summary: 'Özet', fpr: '1 − özgüllük', each: 'Her daire bir çalışmadır', mark: 'Her nokta bir çalışmadır', spread: 'Çalışmalar arası varyans (τ², logit ölçeği): duyarlılık %s, özgüllük %s', cor: 'Duyarlılık ile özgüllük arasındaki korelasyon: %.2f', point: 'Özet nokta', curve: 'Özet ROC eğrisi', conf: '%{n} güven bölgesi', pred: '%{n} tahmin bölgesi',
    dor: 'Tanısal odds oranı', ess: '1 / √ etkin örneklem büyüklüğü', line: 'Regresyon doğrusu (Deeks)', before: 'Test öncesi olasılık', lr: 'Olabilirlik oranı', after: 'Test sonrası olasılık', pos: 'Pozitif sonuç', neg: 'Negatif sonuç' },
  ar: { study: 'الدراسة', sens: 'الحساسية', spec: 'النوعية', ci: '\u202bفترة الثقة \u200e{n}%', summary: 'الملخص', fpr: '\u202b1 − النوعية', each: 'كل دائرة تمثل دراسة', mark: 'كل نقطة تمثل دراسة', spread: '\u202bالتباين بين الدراسات (τ²، مقياس لوجت): الحساسية \u200e%s، النوعية \u200e%s', cor: '\u202bالارتباط بين الحساسية والنوعية: \u200e%.2f', point: 'نقطة الملخص', curve: '\u202bمنحنى ROC الملخِّص', conf: '\u202bمنطقة الثقة \u200e{n}%', pred: '\u202bمنطقة التنبؤ \u200e{n}%',
    dor: 'نسبة الأرجحية التشخيصية', ess: '\u202b1 / √ حجم العينة الفعّال', line: 'خط الانحدار (ديكس)', before: 'الاحتمال قبل الاختبار', lr: 'نسبة الإمكان', after: 'الاحتمال بعد الاختبار', pos: 'نتيجة إيجابية', neg: 'نتيجة سلبية' },
};
// What both plots take from the settings: only what differs from the functions' own start is written.
function dtaLook(fn, st, args) {
  const pg = pageOf(st.plot), p = onTheme(st.plot, pg), W = DTA_WORDS[p.plot_lang], a = ['fit', ...args, `size = ${+p.fontsize}`];
  if (p.font !== 'sans') a.push(`font = ${rStr(p.font)}`);
  if (fn !== 'dta_fagan' && +p.fs_heading !== +p.fontsize) a.push(`head = ${+p.fs_heading}`);
  if (fn !== 'dta_fagan' && +p.squaresize !== 0.8) a.push(`square = ${+p.squaresize}`);
  if (fn !== 'dta_forest' && !p.dta_key) a.push('key = FALSE');
  if (['dta_roc', 'dta_deeks_plot'].includes(fn)) {
    if (!p.dta_grid) a.push('grid = FALSE');
    if ([22, 23, 24].includes(+p.dta_pch)) a.push(`pch = ${+p.dta_pch}`);
    if (+p.dta_labsize !== 1) a.push(`label = ${+p.dta_labsize}`);
  }
  if (+p.lwd !== 1) a.push(`line = ${+p.lwd}`);
  if (p.dta_percent && ['dta_roc', 'dta_forest'].includes(fn)) a.push('percent = TRUE');
  for (const k of ['study', 'pooled', ...({ dta_roc: ['curve'], dta_forest: ['square'] }[fn] || [])]) if (p[`dta_col_${k}`] !== PLOT_DEFAULTS[`dta_col_${k}`]) a.push(`col_${k} = ${rStr(p[`dta_col_${k}`])}`);
  if (fn === 'dta_roc' && p.dta_col_pred !== p.dta_col_pooled) a.push(`col_pred = ${rStr(p.dta_col_pred)}`);
  if (pg) a.push(`paper = ${rStr(pg.paper)}, ink = ${rStr(pg.ink)}, mute = ${rStr(pg.mute)}`);
  if (W) a.push(`words = list(${Object.entries(W).map(([k, v]) => `${k} = ${rStr(v.replace('{n}', levelOf(st)))}`).join(', ')})`.replace(/[\u202b\u200e]/g, m => `\\u${m.charCodeAt(0).toString(16)}`));
  return `${fn}(${a.join(', ')})`;
}
const DTA_ORDER = { name: 'order(dat$studlab)', sens: 'order(-fit$sens[, 1])', spec: 'order(-fit$spec[, 1])' };
// A place on an axis of sensitivity or specificity: 0.6, or 60 as a percentage. null: not one.
export function dtaPlace(v) { const s = String(v ?? '').replace(/[%٪]/g, '').trim().replace(',', '.'), x = s === '' ? NaN : +s, y = x > 1 ? x / 100 : x; return y >= 0 && y <= 1 ? +y.toFixed(4) : null; }
export function dtaAxis(p) {
  const from = dtaPlace(p.dta_xlim_lo) ?? 0, to = dtaPlace(p.dta_xlim_hi) ?? 1, ok = from < to, at = String(p.dta_at ?? '').split(/[;\s]+/).flatMap(x => (/^0,\d+,?$/.test(x) ? [x.replace(/,$/, '')] : x.split(','))).filter(Boolean).map(dtaPlace).filter(x => x != null);
  return { from: ok ? from : 0, to: ok ? to : 1, at: at.length > 1 ? at : null };
}
export function dtaForestCode(st) {
  const p = st.plot, a = [], ax = dtaAxis(p);
  if (DTA_ORDER[p.dta_sort]) a.push(`order = ${DTA_ORDER[p.dta_sort]}`);
  if (p.dta_stacked) a.push('stacked = TRUE');
  if (['RevMan5', 'JAMA', 'ggplot'].includes(p.layout)) a.push(`layout = ${rStr(p.layout)}`);
  if (!p.dta_counts) a.push('counts = FALSE');
  if (!p.dta_estimates) a.push('estimates = FALSE');
  if (!p.dta_summary) a.push('summary = FALSE');
  if (p.dta_spread) a.push('spread = TRUE');
  if (!p.dta_weight) a.push('weight = FALSE');
  if (+p.digits !== 2) a.push(`digits = ${+p.digits}`);
  if (+p.spacing !== 1) a.push(`spacing = ${+p.spacing}`);
  if (+p.plotwidth !== 6) a.push(`width = ${+p.plotwidth}`);
  if (+p.dta_gap !== 1) a.push(`colgap = ${+p.dta_gap}`);
  if (ax.from > 0) a.push(`from = ${ax.from}`);
  if (ax.to < 1) a.push(`to = ${ax.to}`);
  if (ax.at) a.push(`at = c(${ax.at.join(', ')})`);
  return dtaLook('dta_forest', st, a);
}
export function dtaRocCode(st) {
  const p = st.plot, a = [];
  for (const [k, on] of [['curve', true], ['conf', true], ['by_size', true], ['chance', true], ['names', false], ['reversed', false]]) if (Boolean(p[`dta_${k}`]) !== on) a.push(`${k} = ${on ? 'FALSE' : 'TRUE'}`);
  if (p.dta_pred !== 'auto') a.push(`pred = ${p.dta_pred === 'yes' ? 'TRUE' : 'FALSE'}`);
  if (+p.dta_width !== 13) a.push(`width = ${+p.dta_width}`);
  for (const k of ['sens', 'spec']) { const x = dtaPlace(p[`dta_${k}_lo`]); if (x > 0 && x < 1) a.push(`from_${k} = ${x}`); }
  return dtaLook('dta_roc', st, a);
}
export function dtaDeeksCode(st) {
  const p = st.plot, a = [];
  if (p.dta_deeks_names) a.push('names = TRUE');
  if (!p.dta_deeks_line) a.push('line_deeks = FALSE');
  if (+p.dta_deeks_width !== 13) a.push(`width = ${+p.dta_deeks_width}`);
  return dtaLook('dta_deeks_plot', st, a);
}
// The probability before the test, from 0 to 1: typed beside the nomogram, else the first one under Model. null: the median of the studies.
export const dtaBefore = st => { const p = (prevalences(String(st.plot.dta_pre ?? '').replace(',', '.'))?.[0] ?? prevalences(st.prev)?.[0]); return p ? +(p / 100).toFixed(6) : null; };
export const dtaFaganCode = st => { const p = dtaBefore(st); return dtaLook('dta_fagan', st, [...(p ? [`before = ${p}`] : []), ...(st.plot.dta_fagan_ci ? [] : ['intervals = FALSE'])]); };
const DTA_TXT = {
  en: ['Diagnostic accuracy meta-analysis script written by Pooled on {date}', 'Sensitivity and specificity of a test: glmer() from the lme4 package{ver}', 'Run it in R or RStudio to get the same results and plots.', 'once', 'The functions first: the model, what it means for people, and the two plots', 'TP: has the condition and tests positive. FP: does not have it but tests positive. FN: has it but tests negative. TN: does not have it and tests negative', 'Sensitivity and specificity pooled together', 'Of 1,000 people tested, by how common the condition is', 'Forest plot (to save it, open pdf("forest.pdf", width = 14, height = 8) first and run dev.off() after it)', 'ROC plot', 'Subgroups compared: likelihood ratio tests', 'Deeks’ test and its funnel plot', 'Fagan nomogram: from the probability before the test to the probability after it'],
  tr: ['Pooled tarafından {date} tarihinde yazılan tanı doğruluğu meta-analizi betiği', 'Bir testin duyarlılığı ve özgüllüğü: lme4 paketinden glmer(){ver}', 'Aynı sonuçları ve grafikleri almak için R veya RStudio’da çalıştırın.', 'bir kez', 'Önce fonksiyonlar: model, insanlar için anlamı ve iki grafik', 'TP: hastalığı var, test pozitif. FP: hastalığı yok, test pozitif. FN: hastalığı var, test negatif. TN: hastalığı yok, test negatif', 'Duyarlılık ve özgüllük birlikte birleştirilir', 'Test edilen 1.000 kişide, hastalığın görülme sıklığına göre', 'Orman grafiği (kaydetmek için önce pdf("forest.pdf", width = 14, height = 8) açın, ardından dev.off() çalıştırın)', 'ROC grafiği', 'Alt grupların karşılaştırılması: olabilirlik oranı testleri', 'Deeks testi ve huni grafiği', 'Fagan nomogramı: test öncesi olasılıktan test sonrası olasılığa'],
  ar: ['نص تحليل تلوي لدقة التشخيص كتبه Pooled بتاريخ {date}', 'حساسية اختبار ونوعيته: الدالة glmer() من حزمة lme4{ver}', 'شغّله في R أو RStudio للحصول على النتائج والرسوم نفسها.', 'مرة واحدة', 'الدوال أولًا: النموذج، وما يعنيه للناس، والرسمان', 'TP: لديه الحالة والاختبار إيجابي. FP: ليست لديه والاختبار إيجابي. FN: لديه الحالة والاختبار سلبي. TN: ليست لديه والاختبار سلبي', 'جمع الحساسية والنوعية معًا', 'من كل 1000 شخص يُختبرون، حسب شيوع الحالة', 'مخطط الغابة (لحفظه افتح pdf("forest.pdf", width = 14, height = 8) أولًا ثم شغّل dev.off() بعده)', 'مخطط ROC', 'مقارنة المجموعات الفرعية: اختبارات نسبة الإمكان', 'اختبار ديكس ومخطط القمع', 'مخطط فاغان: من الاحتمال قبل الاختبار إلى الاحتمال بعده'],
};
function dtaScript(rows, st, versions) {
  const L = DTA_TXT[st.plot?.plot_lang] || DTA_TXT.en, today = new Date();
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const c = (i, v = {}) => '# ' + L[i].replace(/\{(\w+)\}/g, (m, x) => v[x] ?? m);
  return [
    c(0, { date }), c(1, { ver: versions ? ` (${versions.lme4 ? `lme4 ${versions.lme4}, ` : ''}${versions.R})` : '' }), c(2), '',
    `# install.packages("lme4")   ${c(3)}`, '',
    c(4), DTA, '',
    c(5), dataFrameCode('dta', rows, st), '',
    c(6), dtaCode(st), 'fit', '',
    c(7), dtaPeopleCode(st), '',
    c(8), dtaForestCode(st), '',
    c(9), dtaRocCode(st), '',
    ...(st.use_sub ? [c(10), 'dta_compare(fit)', ''] : []),
    c(11), ...(rows.length >= 10 ? ["dta_deeks(fit)[c('k', 'bias', 'se_bias', 't', 'df', 'p')]"] : []), dtaDeeksCode(st), '',
    c(12), dtaFaganCode(st), '',
  ].join('\n');
}

// The settings a data type starts with, on the Analyze page and in the script the extraction table exports.
export function defaultsFor(scn) {
  const S = SCENARIOS[scn];
  return {
    sm: S.smDefault, method: S.methodDefault || '', common: false, random: true,
    method_tau: 'REML', hk: false, prediction: true,
    labels: { e: '', c: '', xlab: '', left: '', right: '', smlab: '', sub: '', cov: '', cov2: '', ...(S.sm.some(([k]) => scaled(k)) ? { unit: '' } : {}), ...(S.dta ? { cond: '' } : {}) },
    use_sub: false, use_cov: false, use_cov2: false, reg_sub: false, tau_common: false, tsa: { ...TSA_DEFAULTS },
    ...(scn === 'binary' ? { zero: 'half', allstudies: false, acr: '' } : {}), ...(scn === 'continuous' ? { smd: 'Hedges' } : {}), ...(scn === 'generic' ? { input: 'ci' } : {}),
    ...(S.sm.some(([k]) => scaled(k)) ? { per: 1000 } : {}),
    ...(S.network ? { ref: '', small: 'desirable', order: [], prediction: false } : {}),
    ...(S.dta ? { level: 95, prev: '', prediction: false } : {}),
  };
}

// The plot of the home page and of the first Learn note: the binary example (WHO REACT Working Group, JAMA 2020), as meta pools it: estimate, 95% CI and random-effects weight.
export const HERO = {
  studies: [
    ['DEXA-COVID 19', 1.7143, 0.3057, 9.6129, 0.92],
    ['CoDEX', 0.9079, 0.7323, 1.1256, 33.36],
    ['RECOVERY', 0.7076, 0.5845, 0.8567, 37.76],
    ['CAPE COVID', 0.5353, 0.2763, 1.0372, 5.83],
    ['COVID STEROID', 2.8000, 0.6735, 11.6414, 1.34],
    ['REMAP-CAP', 0.7856, 0.5012, 1.2311, 11.59],
    ['Steroids-SARI', 0.9583, 0.5733, 1.6019, 9.20],
  ],
  pooled: [0.8086, 0.6847, 0.9549], pi: [0.5891, 1.1099],
};
