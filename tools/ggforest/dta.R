# bobyqa: with lme4's usual optimiser the intervals can come out far too narrow.
dta_glmm <- function(formula, d) suppressMessages(suppressWarnings(lme4::glmer(formula, d, family = stats::binomial, control = lme4::glmerControl(optimizer = "bobyqa", optCtrl = list(maxfun = 1e5)))))
# lme4 does not always say that a model failed, so the size of the errors, the spread and the gradient are looked at.
dta_broken <- function(m) inherits(m, "try-error") || !all(is.finite(as.matrix(stats::vcov(m)))) || max(diag(as.matrix(stats::vcov(m)))) > 6.25 || max(vapply(lme4::VarCorr(m), function(v) max(diag(v)), 0)) > 25 || max(0, abs(as.numeric(m@optinfo$derivs$gradient))) > 0.1

# Diagnostic accuracy: sensitivity and specificity pooled together with the bivariate model on the exact counts (lme4), and
# its plots. dat has one row per study: studlab, tp, fp, fn, tn, and subgroup if the studies are in groups.
#   model: "auto" takes a simpler model when the full one cannot be estimated, "full" never does, "separate" pools
#   sensitivity and specificity each on its own. why says what was wrong with the full model.
dta_fit <- function(dat, model = "auto", level = 0.95) {
  n <- nrow(dat); z <- stats::qnorm(1 - (1 - level) / 2); b <- c(sens = NA_real_, spec = NA_real_); V <- S <- matrix(0, 2, 2, dimnames = list(names(b), names(b)))
  yes <- list(sens = dat$tp, spec = dat$tn); no <- list(sens = dat$fn, spec = dat$fp); why <- ""; kind <- ""; exact <- list()
  one_value <- vapply(names(b), function(s) !sum(yes[[s]]) || !sum(no[[s]]), NA)   # everyone, or no one: nothing for a model to fit
  if (model != "separate") {
    d <- data.frame(id = factor(rep(seq_len(n), 2)), yes = unlist(yes, use.names = FALSE), no = unlist(no, use.names = FALSE), sens = rep(1:0, each = n), spec = rep(0:1, each = n))
    d <- d[d$yes + d$no > 0, ]
    m <- if (any(one_value)) structure("", class = "try-error") else try(dta_glmm(cbind(yes, no) ~ 0 + sens + spec + (0 + sens + spec | id), d), silent = TRUE)
    v <- if (!dta_broken(m)) matrix(as.numeric(lme4::VarCorr(m)$id), 2)
    why <- if (is.null(v)) "failed" else if (min(diag(v)) < 1e-4) "no_spread" else if (abs(stats::cov2cor(v)[1, 2]) > 0.99) "correlation" else ""
    if (!is.null(v) && (why == "" || model == "full")) { kind <- "bivariate"; b[] <- lme4::fixef(m); V[] <- as.numeric(stats::vcov(m)); S[] <- v }
    else if (model == "full") stop("The bivariate model could not be estimated from these studies.")
  }
  if (kind == "") {
    kind <- "separate"
    for (s in names(b)) {
      d <- data.frame(id = factor(seq_len(n)), yes = yes[[s]], no = no[[s]]); d <- d[d$yes + d$no > 0, ]
      if (one_value[[s]]) { t <- stats::binom.test(sum(d$yes), sum(d$yes + d$no), conf.level = level); exact[[s]] <- c(t$estimate, t$conf.int); b[s] <- V[s, s] <- NA; next }
      m <- try(dta_glmm(cbind(yes, no) ~ 1 + (1 | id), d), silent = TRUE); v <- if (dta_broken(m)) 0 else as.numeric(lme4::VarCorr(m)$id)
      if (v < 1e-4) { m <- stats::glm(cbind(yes, no) ~ 1, stats::binomial, d); v <- 0; b[s] <- stats::coef(m) } else b[s] <- lme4::fixef(m)
      V[s, s] <- as.numeric(stats::vcov(m)); S[s, s] <- v
    }
  }
  pooled <- t(vapply(names(b), function(s) if (is.null(exact[[s]])) stats::plogis(b[[s]] + c(0, -z, z) * sqrt(V[s, s])) else as.numeric(exact[[s]]), numeric(3)))
  # Likelihood ratios and the diagnostic odds ratio, with their intervals from the delta method.
  p <- stats::plogis(b); se <- p[["sens"]]; sp <- p[["spec"]]
  ratio <- function(est, g) exp(est + c(0, -z, z) * sqrt(drop(t(g) %*% V %*% g)))
  ratios <- rbind(lr_pos = ratio(log(se / (1 - sp)), c(1 - se, sp)), lr_neg = ratio(log((1 - se) / sp), c(-se, -(1 - sp))), dor = ratio(sum(b), c(1, 1)))
  study <- function(x, size) t(mapply(function(x, n) if (n > 0) c(x / n, stats::binom.test(x, n, conf.level = level)$conf.int) else rep(NA_real_, 3), x, size))
  colnames(pooled) <- colnames(ratios) <- c("est", "lower", "upper")
  curve <- if (kind == "bivariate" && !why %in% c("no_spread", "correlation")) { k <- (S[2, 2] / S[1, 1])^0.25; c(accuracy = k * b[[1]] + b[[2]] / k, shape = log(sqrt(S[2, 2] / S[1, 1]))) }
  structure(list(dat = dat, k = n, level = level, model = kind, why = why, coef = b, V = V, S = S, pooled = rbind(pooled, ratios), curve = curve,
    sens = study(dat$tp, dat$tp + dat$fn), spec = study(dat$tn, dat$tn + dat$fp), prevalence = (dat$tp + dat$fn) / (dat$tp + dat$fp + dat$fn + dat$tn), exact = names(exact)), class = "dta_fit")
}
print.dta_fit <- function(x, ...) {
  cat(if (x$model == "bivariate") "Bivariate random effects model" else "Sensitivity and specificity pooled separately", " (", x$k, " studies, ", 100 * x$level, "% intervals)\n\n", sep = "")
  print(round(x$pooled, 4)); cat("\nVariance between studies (logit): sensitivity ", format(x$S[1, 1], digits = 4), ", specificity ", format(x$S[2, 2], digits = 4), sep = "")
  if (x$model == "bivariate") cat(", correlation ", format(stats::cov2cor(x$S)[1, 2], digits = 3), sep = ""); cat("\n"); invisible(x)
}
# What the results mean for people: of so many tested, how many are found, missed and falsely alarmed. prevalence: how common
# the condition is, from 0 to 1; left out, the lower quartile, median and upper quartile of the studies.
dta_people <- function(fit, prevalence = stats::quantile(fit$prevalence, c(0.25, 0.5, 0.75), names = FALSE), people = 1000) {
  at <- function(row, i) fit$pooled[row, i]; ppv <- function(i) { o <- prevalence / (1 - prevalence) * at("lr_pos", i); o / (1 + o) }; npv <- function(i) 1 / (1 + prevalence / (1 - prevalence) * at("lr_neg", i))
  d <- people * prevalence; h <- people - d
  data.frame(prevalence = prevalence, tp = d * at("sens", 1), tp_lower = d * at("sens", 2), tp_upper = d * at("sens", 3), fn = d * (1 - at("sens", 1)), fn_lower = d * (1 - at("sens", 3)), fn_upper = d * (1 - at("sens", 2)),
    tn = h * at("spec", 1), tn_lower = h * at("spec", 2), tn_upper = h * at("spec", 3), fp = h * (1 - at("spec", 1)), fp_lower = h * (1 - at("spec", 3)), fp_upper = h * (1 - at("spec", 2)),
    ppv = ppv(1), ppv_lower = ppv(2), ppv_upper = ppv(3), npv = npv(1), npv_lower = npv(3), npv_upper = npv(2))
}
# What both plots draw with. size: of the words, in points.
dta_look <- function(size, font, paper, ink, mute, words, level) {
  mix <- function(a, b, share) grDevices::rgb(t(grDevices::col2rgb(a) * (1 - share) + grDevices::col2rgb(b) * share), maxColorValue = 255); ci <- paste0(format(100 * level), "%")
  gp <- function(size, col = ink, face = "plain") grid::gpar(fontsize = size, col = col, fontface = face, fontfamily = font, lineheight = 1.05)
  say <- utils::modifyList(list(study = "Study", sens = "Sensitivity", spec = "Specificity", ci = paste(ci, "CI"), summary = "Summary", fpr = "1 \u2212 specificity", each = "Each circle is a study", mark = "Each point is a study", spread = "Variance between studies (\u03c4\u00b2, logit scale): sensitivity %s, specificity %s", cor = "Correlation between sensitivity and specificity: %.2f",
    dor = "Diagnostic odds ratio", ess = "1 / \u221a effective sample size", line = "Regression line (Deeks)", before = "Probability before the test", lr = "Likelihood ratio", after = "Probability after the test",
    pos = "Positive result", neg = "Negative result", point = "Summary point", curve = "Summary ROC curve", conf = paste(ci, "confidence region"), pred = paste(ci, "prediction region")), as.list(words))
  list(say = say, mix = mix, size = size,
    wide = function(x, size, face = "plain") max(0, vapply(x, function(s) grid::convertWidth(grid::grobWidth(grid::textGrob(s, gp = gp(size, face = face))), "inches", valueOnly = TRUE), 0)),
    text = function(s, x, y, size, col = ink, h = 0, face = "plain", rot = 0) grid::grid.text(s, grid::unit(x, "inches"), grid::unit(y, "inches"), hjust = h, vjust = 0.5, rot = rot, gp = gp(size, col, face)),
    line = function(x, y, col, lwd = 1, lty = 1) grid::grid.lines(grid::unit(x, "inches"), grid::unit(y, "inches"), gp = grid::gpar(col = col, lwd = lwd, lty = lty, lineend = "butt")),
    area = function(x, y, fill, col = NA, lwd = 1, lty = 1) grid::grid.polygon(grid::unit(x, "inches"), grid::unit(y, "inches"), gp = grid::gpar(fill = fill, col = col, lwd = lwd, lty = lty)),
    dot = function(x, y, r, fill, col, lwd = 1) grid::grid.circle(grid::unit(x, "inches"), grid::unit(y, "inches"), grid::unit(r, "inches"), gp = grid::gpar(fill = fill, col = col, lwd = lwd)),
    # A study, as a circle (21), a square (22), a diamond (23) or a triangle (24) of about the same area.
    mark = function(x, y, r, fill, col, lwd = 1, pch = 21) { a <- switch(as.character(pch), `22` = pi / 4 + 0:3 * pi / 2, `23` = 0:3 * pi / 2, `24` = pi / 2 + 0:2 * 2 * pi / 3); gp <- grid::gpar(fill = fill, col = col, lwd = lwd, linejoin = "mitre")
      if (is.null(a)) grid::grid.circle(grid::unit(x, "inches"), grid::unit(y, "inches"), grid::unit(r, "inches"), gp = gp) else { r <- r * sqrt(2 * pi / (length(a) * sin(2 * pi / length(a)))); grid::grid.polygon(grid::unit(x + r * cos(a), "inches"), grid::unit(y + r * sin(a), "inches"), gp = gp) } },
    page = function(w, h) { grid::grid.newpage(); grid::grid.rect(gp = grid::gpar(fill = paper, col = NA)); grid::pushViewport(grid::viewport(width = grid::unit(w, "inches"), height = grid::unit(h, "inches"))); grid::grid.polygon(c(0, 1, 1, 0), c(0, 0, 1, 1), gp = grid::gpar(fill = NA, col = NA)) })
}
# A closed shape (or, with open = TRUE, a line) cut to a box: x[1] to x[2] and y[1] to y[2]. A line has a gap (NA) where it leaves the box.
dta_cut <- function(p, x, y, open = FALSE) {
  if (open) { off <- p$x < x[1] - 1e-9 | p$x > x[2] + 1e-9 | p$y < y[1] - 1e-9 | p$y > y[2] + 1e-9; p$x[off] <- NA; return(p) }
  m <- cbind(p$x, p$y)
  for (side in list(c(1, 1, x[1]), c(1, -1, x[2]), c(2, 1, y[1]), c(2, -1, y[2]))) {
    if (!nrow(m)) break; d <- (m[, side[1]] - side[3]) * side[2]; out <- NULL
    for (i in seq_len(nrow(m))) { j <- if (i == 1) nrow(m) else i - 1; if ((d[i] >= 0) != (d[j] >= 0)) out <- rbind(out, m[j, ] + (m[i, ] - m[j, ]) * d[j] / (d[j] - d[i])); if (d[i] >= 0) out <- rbind(out, m[i, ]) }
    m <- if (is.null(out)) matrix(0, 0, 2) else out
  }
  list(x = m[, 1], y = m[, 2])
}
# Each study's name at the free place nearest to its point; one that has no room is left out. turn: which study chooses first.
# taken: what is there already (middle, width and height). box: the edges of the plot.
dta_names <- function(L, who, x, y, r, col, turn, taken, box, label = 1) {
  small <- L$size * 0.75 * label; h <- small * 1.15 / 72; taken <- rbind(cbind(x, y, 2 * r, 2 * r), taken)
  for (i in turn) { tw <- L$wide(who[i], small); spots <- do.call(rbind, lapply(c(0.03, 0.1, 0.2), function(g) { a <- r[i] + g; s <- a + tw / 2; t <- a + h / 2; cbind(x[i] + c(s, -s, 0, 0, s, s, -s, -s), y[i] + c(0, 0, t, -t, t, -t, t, -t)) }))
    free <- apply(spots, 1, function(p) p[1] - tw / 2 > box[1] && p[1] + tw / 2 < box[2] && p[2] - h / 2 > box[3] && p[2] + h / 2 < box[4] && !any(abs(taken[, 1] - p[1]) < (taken[, 3] + tw) / 2 & abs(taken[, 2] - p[2]) < (taken[, 4] + h) / 2))
    if (any(free)) { p <- spots[which(free)[1], ]; taken <- rbind(taken, c(p, tw, h)); L$text(who[i], p[1], p[2], small, col[i], 0.5) } }
}
# A proportion as text: 0.67 or 67%.
dta_number <- function(x, digits, percent) ifelse(is.na(x), "", sprintf(if (percent) paste0("%.", max(0, digits - 2), "f%%") else paste0("%.", digits, "f"), if (percent) 100 * x else x))

# Sensitivity and specificity of every study, side by side or one under the other.
#   order: the rows of dat from top to bottom. counts: the columns with TP, FP, FN and TN. width: of each plot, in cm.
#   layout: "RevMan5" and "JAMA" put the numbers before each plot, with a line under the heading or under every row; "ggplot"
#   shades every other row. summary: the pooled result. spread: the variance between studies, under the plot. weight: larger
#   squares for larger studies. from, to and at: the axis, from 0 to 1. head: size of the headings. colgap: between columns, times.
dta_forest <- function(fit, order = seq_len(fit$k), stacked = FALSE, layout = "meta", counts = TRUE, estimates = TRUE, summary = TRUE, spread = FALSE, weight = TRUE, percent = FALSE, digits = 2, size = 11, head = size, width = 6, square = 0.8, line = 1, spacing = 1, colgap = 1,
                       from = 0, to = 1, at = NULL, font = "sans", col_square = "#1e293b", col_study = "#1e293b", col_pooled = "#8c1c24", paper = "#ffffff", ink = "#000000", mute = "#475569", words = list()) {
  L <- dta_look(size, font, paper, ink, mute, words, fit$level); d <- fit$dat[order, ]; k <- fit$k; row <- max(size, head * 0.9) * 1.75 / 72 * spacing; gap <- size * 1.1 / 72 * colgap; plot <- width / 2.54; num <- function(x) dta_number(x, digits, percent)
  before <- estimates && layout %in% c("RevMan5", "JAMA"); last <- k + summary; if (is.null(at)) at <- if (from == 0 && to == 1) seq(0, 1, 0.2) else pretty(c(from, to), 4); at <- at[at >= from - 1e-9 & at <= to + 1e-9]
  count <- list(TP = d$tp, FP = d$fp, FN = d$fn, TN = d$tn); names_w <- max(L$wide(L$say$study, head, "bold"), L$wide(c(if (summary) L$say$summary, as.character(d$studlab)), size, "bold"))
  sides <- lapply(c(sens = "sens", spec = "spec"), function(s) { v <- rbind(fit[[s]][order, , drop = FALSE], fit$pooled[s, ]); has <- !is.na(v[, 1])
    list(v = v, est = num(v[, 1]), ci = ifelse(has, paste0("[", num(v[, 2]), "; ", num(v[, 3]), "]"), "")) })
  est_w <- lapply(sides, function(s) L$wide(s$est, size, "bold")); ci_w <- lapply(sides, function(s) max(L$wide(s$ci, size, "bold"), L$wide(L$say$ci, head, "bold")))
  # The heading over a plot can be wider than the plot; the axis numbers reach past its ends.
  axis_text <- function(v) if (percent) paste0(round(100 * v, 1), "%") else format(round(v, 3)); over <- max(vapply(L$say[c("sens", "spec")], function(s) L$wide(s, head, "bold"), 0) - plot, 0) / 2
  over <- max(over - gap / 2, 0); side_w <- function(s) plot + 2 * over + if (estimates) gap + est_w[[s]] + gap / 2 + ci_w[[s]] else 0
  count_w <- function(which) if (counts) vapply(which, function(w) gap + max(L$wide(w, head, "bold"), L$wide(count[[w]], size, "bold")), 0) else numeric(0)
  note <- if (spread) { tau <- function(s) if (is.na(fit$coef[[s]])) "\u2013" else sprintf("%.2f", fit$S[s, s])
    c(sprintf(L$say$spread, tau("sens"), tau("spec")), if (fit$model == "bivariate" && min(diag(fit$S)) > 1e-4) sprintf(L$say$cor, stats::cov2cor(fit$S)[1, 2])) }
  high <- row * (last + 1.6) + size * 2.2 / 72; under <- length(note) * size * 1.45 / 72; note_w <- if (spread) L$wide(note, size * 0.9) else 0; faint <- L$mix(mute, paper, 0.55)
  # One table: the names, its counts, and the plots named in `which`, with its top at `top`.
  part <- function(which, cols, top) {
    y <- top - row * (seq_len(last) + 0.6) - if (summary) c(rep(0, k), row * 0.25) else 0; title <- top - row * 0.5; foot <- y[last] - row * 0.75; top_line <- y[1] + row * 0.6
    ends <- names_w + cumsum(count_w(cols)); x0 <- max(names_w, ends) + 1.6 * gap; wide <- x0 + sum(vapply(which, side_w, 0)) + 2 * gap * (length(which) - 1)
    lead <- function(s) over + if (before) est_w[[s]] + gap / 2 + ci_w[[s]] + gap else 0; starts <- x0 + cumsum(c(0, vapply(which, side_w, 0) + 2 * gap))[seq_along(which)] + vapply(which, lead, 0)
    if (layout == "ggplot") for (i in seq_len(last)) if (i %% 2) L$area(c(0, wide, wide, 0), y[i] + c(-0.5, -0.5, 0.5, 0.5) * row, L$mix(paper, ink, 0.05))
    if (layout == "RevMan5") L$line(c(0, wide), c(top_line, top_line), ink)
    if (layout == "JAMA") for (i in 0:last) { a <- c(0, starts + plot + gap / 2); b <- c(starts - gap / 2, wide); keep <- b > a; for (j in which(keep)) L$line(c(a[j], b[j]), rep(if (i) y[i] - row * 0.5 else y[1] + row * 0.5, 2), if (i) faint else ink, if (i) 0.7 else 1) }
    L$text(L$say$study, 0, title, head, h = 0, face = "bold"); for (i in seq_len(k)) L$text(as.character(d$studlab[i]), 0, y[i], size); if (summary) L$text(L$say$summary, 0, y[last], size, face = "bold")
    if (counts) for (j in seq_along(cols)) { L$text(cols[j], ends[j], title, head, h = 1, face = "bold"); for (i in seq_len(k)) L$text(count[[cols[j]]][i], ends[j], y[i], size, h = 1) }
    for (s in which) {
      left <- starts[[match(s, which)]]; X <- function(v) left + plot * (v - from) / (to - from); v <- sides[[s]]$v; n <- if (s == "sens") d$tp + d$fn else d$tn + d$fp; big <- 0.17 * size / 11 * square * (if (weight) 0.55 + 0.45 * sqrt(n / max(n, 1)) else rep(0.85, k)); inside <- function(p) p >= from - 1e-9 & p <= to + 1e-9; hold <- function(p) pmin(pmax(p, from), to)
      L$text(L$say[[s]], left + plot / 2, title, head, h = 0.5, face = "bold"); L$line(c(left, left), c(foot, top_line), L$mix(mute, paper, 0.5))
      if (summary && inside(v[k + 1, 1])) L$line(X(v[c(k + 1, k + 1), 1]), c(foot, top_line), col_pooled, 1, "13")
      for (i in seq_len(k)) if (n[i] > 0) {
        if (v[i, 3] > from && v[i, 2] < to) L$line(X(hold(v[i, 2:3])), y[c(i, i)], col_study, 1.2 * line); b <- big[i] / 2; u <- 0.05 * size / 11   # an arrow where the axis cuts the line off
        if (v[i, 2] < from - 1e-9) L$line(left + c(u, 0, u), y[i] + c(u, 0, -u), col_study, 1.2 * line); if (v[i, 3] > to + 1e-9) L$line(left + plot - c(u, 0, u), y[i] + c(u, 0, -u), col_study, 1.2 * line)
        if (inside(v[i, 1])) L$area(X(v[i, 1]) + c(-b, b, b, -b), y[i] + c(-b, -b, b, b), col_square)
      }
      if (summary && v[k + 1, 3] > from && v[k + 1, 2] < to) L$area(X(hold(v[k + 1, c(2, 1, 3, 1)])), y[last] + c(0, 1, 0, -1) * 0.1 * size / 11, col_pooled)
      L$line(left + c(0, plot), c(foot, foot), mute); for (tick in at) { L$line(X(c(tick, tick)), foot - c(0, 0.05), mute); L$text(axis_text(tick), X(tick), foot - 0.06 - size * 0.6 / 72, size * 0.85, mute, 0.5) }
      if (estimates) { a <- if (before) left - over - gap - ci_w[[s]] - gap / 2 else left + plot + over + gap + est_w[[s]]; e <- a + gap / 2 + ci_w[[s]]; L$text(L$say$ci, e, title, head, h = 1, face = "bold")
        for (i in seq_len(last)) { face <- if (i > k) "bold" else "plain"; L$text(sides[[s]]$est[i], a, y[i], size, h = 1, face = face); L$text(sides[[s]]$ci[i], e, y[i], size, h = 1, face = face) } }
    }
  }
  if (stacked) {
    a <- c("TP", "FN"); b <- c("TN", "FP"); wide <- max(note_w, max(sum(count_w(a)) + side_w("sens"), sum(count_w(b)) + side_w("spec")) + names_w + 1.6 * gap)
    L$page(wide, 2 * high + row + under); part("sens", a, 2 * high + row + under); part("spec", b, high + under)
  } else { all <- names(count); L$page(max(note_w, names_w + sum(count_w(all)) + 1.6 * gap + side_w("sens") + 2 * gap + side_w("spec")), high + under); part(c("sens", "spec"), all, high + under) }
  for (i in seq_along(note)) L$text(note[i], 0, under - (i - 0.35) * size * 1.45 / 72, size * 0.9, ink); grid::popViewport(); invisible(fit)
}

# The studies, the summary point and what surrounds it, with sensitivity up the side and false alarms along the bottom.
#   pred: the region where a new study would fall; NA draws it from 10 studies on. reversed: the axis reads specificity, from 1 to 0.
#   from_sens, from_spec: where the axes start; both end at 1. pch: the shape of a study, from 21 to 24. label: size of the names. key: what each mark means.
dta_roc <- function(fit, curve = TRUE, conf = TRUE, pred = NA, by_size = TRUE, names = FALSE, chance = TRUE, reversed = FALSE, percent = FALSE, from_sens = 0, from_spec = 0, grid = TRUE, key = TRUE, pch = 21, label = 1, size = 11, head = size, width = 13, square = 0.8, line = 1,
                    font = "sans", col_study = "#1e293b", col_pooled = "#8c1c24", col_curve = col_study, col_pred = col_pooled, col_groups = NULL, paper = "#ffffff", ink = "#000000", mute = "#475569", words = list()) {
  L <- dta_look(size, font, paper, ink, mute, words, fit$level); w <- width / 2.54; left <- size * 4.6 / 72 + max(head - size, 0) / 72; low <- size * 4 / 72 + max(head - size, 0) / 72; d <- fit$dat; u <- size / 72
  both <- !is.na(fit$sens[, 1]) & !is.na(fit$spec[, 1]); sx <- 1 - fit$spec[both, 1]; sy <- fit$sens[both, 1]; n <- (d$tp + d$fp + d$fn + d$tn)[both]
  dark <- sum(grDevices::col2rgb(paper) * c(0.2126, 0.7152, 0.0722)) < 110; group <- if (is.null(d$subgroup)) NULL else factor(d$subgroup, unique(d$subgroup))
  if (!is.null(group) && is.null(col_groups)) col_groups <- rep_len(if (dark) c("#5b8def", "#d98a1f", "#1fa37a", "#c65bd0", "#e5605f", "#1f9fbd") else c("#1d4ed8", "#d97706", "#059669", "#c026d3", "#b91c1c", "#0891b2"), nlevels(group))
  col <- if (is.null(group)) rep(col_study, sum(both)) else col_groups[as.integer(group)[both]]
  regions <- fit$model == "bivariate" && !fit$why %in% c("no_spread", "correlation") && fit$k > 2; curve <- curve && !is.null(fit$curve); conf <- conf && regions; pred <- regions && (if (is.na(pred)) fit$k >= 10 else pred)
  keys <- c(if (length(sx)) if (is.null(group)) (if (pch == 21) "each" else "mark") else paste0("group", seq_len(nlevels(group))), "point", if (curve) "curve", if (conf) "conf", if (pred) "pred"); words_of <- function(k) if (startsWith(k, "group")) levels(group)[as.integer(substring(k, 6))] else L$say[[k]]
  # The key goes under the plot, in as many columns as fit.
  key_w <- max(vapply(keys, function(k) L$wide(words_of(k), size), 0)) + 3.6 * u; across <- max(1, min(length(keys), floor((w + left) / key_w))); lines <- if (key) ceiling(length(keys) / across) else 0; under <- low + lines * 1.6 * u + 0.4 * u; H <- w + under + 0.1; W <- left + w + 0.1
  L$page(W, H); x1 <- 1 - from_spec; y0 <- from_sens; X <- function(v) left + w * v / x1; Y <- function(v) under + w * (v - y0) / (1 - y0); faint <- L$mix(mute, paper, 0.75); ends_x <- c(0, x1); ends_y <- c(y0, 1); whole <- x1 == 1 && y0 == 0
  marks <- function(a) { t <- if (diff(a) == 1) seq(0, 1, 0.2) else pretty(a, 4); t[t >= a[1] - 1e-9 & t <= a[2] + 1e-9] }; s <- function(v) if (percent) paste0(round(100 * v, 1), "%") else format(round(v, 3))
  curved <- function(x, y, col, lwd, lty = 1) { p <- if (whole) list(x = x, y = y) else dta_cut(list(x = x, y = y), X(ends_x), Y(ends_y), TRUE); if (sum(!is.na(p$x)) > 1) L$line(p$x, p$y, col, lwd, lty) }
  region <- function(r, fill, col, lwd, lty = 1) if (whole) L$area(r$x, r$y, fill, col, lwd, lty) else { p <- dta_cut(r, X(ends_x), Y(ends_y)); if (length(p$x) > 2) L$area(p$x, p$y, fill); curved(r$x, r$y, col, lwd, lty) }
  for (tick in marks(ends_x)) { if (grid) L$line(X(c(tick, tick)), Y(ends_y), faint, 0.6); L$text(s(if (reversed) 1 - tick else tick), X(tick), Y(y0) - 0.9 * u, size * 0.9, mute, 0.5) }
  for (tick in marks(ends_y)) { if (grid) L$line(X(ends_x), Y(c(tick, tick)), faint, 0.6); L$text(s(tick), X(0) - 0.5 * u, Y(tick), size * 0.9, mute, 1) }
  if (chance) { a <- if (whole) 0:1 else c(y0, x1); if (diff(a) > 0) L$line(X(a), Y(a), L$mix(mute, paper, 0.35), 1, "33") }
  ring <- function(C) { a <- seq(0, 2 * pi, length.out = 241); p <- fit$coef + t(chol(C)) %*% rbind(cos(a), sin(a)) * sqrt(2 * stats::qf(fit$level, 2, fit$k - 2)); list(x = X(1 - stats::plogis(p[2, ])), y = Y(stats::plogis(p[1, ]))) }
  if (pred) { r <- ring(fit$V + fit$S); region(r, L$mix(paper, col_pred, 0.05), col_pred, 1.1 * line, "42") }
  if (conf) { r <- ring(fit$V); region(r, L$mix(paper, col_pooled, 0.16), col_pooled, 1.3 * line) }
  # The curve is drawn only as far as the studies reach.
  if (curve) { f <- range(pmin(pmax(sx, 0.005), 0.995)); f <- stats::plogis(seq(stats::qlogis(f[1]), stats::qlogis(f[2]), length.out = 200)); b <- fit$curve[["shape"]]; curved(X(f), Y(stats::plogis(fit$curve[["accuracy"]] * exp(-b / 2) + exp(-b) * stats::qlogis(f))), col_curve, 2 * line) }
  L$line(X(ends_x[c(1, 2, 2, 1, 1)]), Y(ends_y[c(1, 1, 2, 2, 1)]), mute, 1); on <- sx <= x1 + 1e-9 & sy >= y0 - 1e-9
  r <- u * 0.55 * square / 0.8 * (if (by_size) 0.6 + 1.5 * sqrt(n / max(n)) else rep(1, length(n))); for (i in order(-r)) if (on[i]) L$mark(X(sx[i]), Y(sy[i]), r[i], NA, col[i], 1.3 * line, pch)
  px <- X(1 - fit$pooled["spec", 1]); py <- Y(fit$pooled["sens", 1]); if (1 - fit$pooled["spec", 1] <= x1 && fit$pooled["sens", 1] >= y0) L$dot(px, py, 0.5 * u, col_pooled, paper, 1)
  if (names && any(on)) dta_names(L, as.character(d$studlab)[both][on], X(sx[on]), Y(sy[on]), r[on], col[on], order(-n[on]), c(px, py, u, u), c(X(ends_x), Y(ends_y)), label)
  L$text(if (reversed) L$say$spec else L$say$fpr, left + w / 2, Y(y0) - 2.4 * u, head, h = 0.5, face = "bold"); L$text(L$say$sens, 0.7 * head / 72, under + w / 2, head, h = 0.5, face = "bold", rot = 90)
  step <- (w + left) / across
  if (key) for (i in seq_along(keys)) { q <- keys[i]; x <- (i - 1) %% across * step + 0.2 * u; y <- under - low - (i - 1) %/% across * 1.6 * u - 0.3 * u; a <- x + c(0, 2.2 * u); m <- x + 1.1 * u
    if (q == "point") L$dot(m, y, 0.5 * u, col_pooled, paper) else if (q == "curve") L$line(a, c(y, y), col_curve, 2 * line) else if (q == "conf") L$line(a, c(y, y), col_pooled, 1.3 * line) else if (q == "pred") L$line(a, c(y, y), col_pred, 1.1 * line, "42")
    else L$mark(m, y, 0.5 * u, NA, if (q %in% c("each", "mark")) col_study else col_groups[as.integer(substring(q, 6))], 1.3 * line, pch)
    L$text(words_of(q), x + 2.8 * u, y, size) }
  grid::popViewport(); invisible(fit)
}

# Do the groups in dat$subgroup differ in sensitivity or specificity? Likelihood ratio tests between models with and without the
# groups, which share one spread between studies. A study that stands in two groups, such as one that did both tests, counts as one study.
dta_compare <- function(fit) {
  d <- fit$dat; g <- factor(d$subgroup, unique(d$subgroup)); z <- stats::qnorm(1 - (1 - fit$level) / 2); enough <- function(x) all(tapply(x > 0, g, sum) >= 2)
  if (nlevels(g) < 2) return(list(why = "one_group")); if (!enough(d$tp + d$fn) || !enough(d$fp + d$tn)) return(list(why = "small_group"))
  id <- if (any(tapply(g, d$studlab, function(x) length(unique(x))) > 1)) d$studlab else seq_along(g)
  long <- rbind(data.frame(id = id, g = g, yes = d$tp, no = d$fn, sens = 1, spec = 0), data.frame(id = id, g = g, yes = d$tn, no = d$fp, sens = 0, spec = 1)); long <- long[long$yes + long$no > 0, ]; long$id <- factor(long$id)
  run <- function(fixed, spread, d) { m <- try(dta_glmm(stats::as.formula(paste("cbind(yes, no) ~ 0 +", fixed, "+", spread)), d), silent = TRUE); if (dta_broken(m)) NULL else m }
  gain <- function(big, small) 2 * (as.numeric(stats::logLik(big)) - as.numeric(stats::logLik(small)))
  both <- "(0 + sens + spec | id)"; full <- if (fit$model == "bivariate") run("g:sens + g:spec", both, long); model <- "bivariate"
  v <- if (!is.null(full)) matrix(as.numeric(lme4::VarCorr(full)$id), 2)
  if (!is.null(v) && min(diag(v)) >= 1e-4 && abs(stats::cov2cor(v)[1, 2]) <= 0.99) {
    less <- list(run("sens + spec", both, long), run("sens + g:spec", both, long), run("g:sens + spec", both, long)); if (any(vapply(less, is.null, NA))) return(list(why = "failed"))
    chisq <- vapply(less, function(m) gain(full, m), 0); b <- lme4::fixef(full); se <- sqrt(diag(as.matrix(stats::vcov(full))))
  } else {   # each on its own, as dta_fit() does when the two cannot be modelled together
    model <- "separate"; side <- lapply(c("sens", "spec"), function(s) { x <- long[long[[s]] == 1, ]; list(run("g", "(1 | id)", x), run("1", "(1 | id)", x)) })
    if (any(vapply(unlist(side), is.null, NA))) return(list(why = "failed"))
    one <- vapply(side, function(m) gain(m[[1]], m[[2]]), 0); chisq <- c(sum(one), one); b <- unlist(lapply(side, function(m) lme4::fixef(m[[1]]))); se <- unlist(lapply(side, function(m) sqrt(diag(as.matrix(stats::vcov(m[[1]]))))))
  }
  at <- list(seq_len(nlevels(g)), nlevels(g) + seq_len(nlevels(g))); p <- function(s, side) stats::plogis(b[at[[s]]] + side * z * se[at[[s]]]); chisq <- pmax(chisq, 0); df <- c(2, 1, 1) * (nlevels(g) - 1)
  groups <- data.frame(group = levels(g), k = as.vector(table(g)), sens = p(1, 0), sens_lower = p(1, -1), sens_upper = p(1, 1), spec = p(2, 0), spec_lower = p(2, -1), spec_upper = p(2, 1), row.names = NULL)
  list(why = "", model = model, groups = groups, tests = data.frame(test = c("both", "sensitivity", "specificity"), chisq = chisq, df = df, p = stats::pchisq(chisq, df, lower.tail = FALSE)))
}

# Deeks' test: do small studies report a better test than large ones? The log of the diagnostic odds ratio on 1 / sqrt(effective
# sample size), weighted by that size. 0.5 is added only to studies with an empty cell.
dta_deeks <- function(fit) {
  d <- fit$dat; d <- d[d$tp + d$fn > 0 & d$fp + d$tn > 0, ]; n1 <- d$tp + d$fn; n2 <- d$fp + d$tn; add <- ifelse(d$tp * d$fp * d$fn * d$tn == 0, 0.5, 0); ess <- 4 * n1 * n2 / (n1 + n2)
  out <- list(k = nrow(d), studies = data.frame(studlab = d$studlab, dor = (d$tp + add) * (d$tn + add) / ((d$fp + add) * (d$fn + add)), x = 1 / sqrt(ess), row.names = NULL))
  if (nrow(d) < 3 || diff(range(out$studies$x)) < 1e-9) return(out)
  s <- summary(stats::lm(log(dor) ~ x, out$studies, weights = ess))$coefficients
  c(out, list(intercept = s[1, 1], bias = s[2, 1], se_bias = s[2, 2], t = s[2, 3], df = nrow(d) - 2, p = s[2, 4]))
}
# line_deeks: the regression line of the test, drawn from 10 studies on.
dta_deeks_plot <- function(fit, names = FALSE, line_deeks = TRUE, grid = TRUE, key = TRUE, pch = 21, label = 1, size = 11, head = size, width = 13, square = 0.8, line = 1, font = "sans", col_study = "#1e293b", col_pooled = "#8c1c24", paper = "#ffffff", ink = "#000000", mute = "#475569", words = list()) {
  D <- dta_deeks(fit); s <- D$studies; if (!nrow(s)) stop("No study has people both with and without the condition."); L <- dta_look(size, font, paper, ink, mute, words, fit$level); u <- size / 72; w <- width / 2.54; h <- w * 0.8; more <- max(head - size, 0) / 72; left <- size * 5.4 / 72 + more; one <- if (pch == 21) "each" else "mark"; line_deeks <- line_deeks && !is.null(D$bias) && D$k >= 10
  top <- max(pretty(c(0, s$x))); r <- range(log10(s$dor), 0); r <- c(floor(r[1] * 2) / 2, ceiling(r[2] * 2) / 2); if (diff(r) < 1) r <- r + c(-0.5, 0.5)
  keys <- c(one, if (is.finite(fit$pooled["dor", 1])) "summary", if (line_deeks) "line"); key_w <- max(vapply(L$say[keys], function(k) L$wide(k, size), 0)) + 3.6 * u; across <- max(1, min(length(keys), floor((w + left) / key_w))); low <- size * 4 / 72 + more; under <- low + (if (key) ceiling(length(keys) / across) * 1.6 * u else 0) + 0.4 * u
  L$page(left + w + size * 1.6 / 72, h + under + 0.1); X <- function(v) left + w * (v - r[1]) / diff(r); Y <- function(v) under + h * (1 - v / top); faint <- L$mix(mute, paper, 0.75)
  ticks <- seq(ceiling(r[1]), floor(r[2])); if (length(ticks) < 2) ticks <- r; if (length(ticks) > 7) ticks <- ticks[ticks %% 2 == 0]
  for (v in ticks) { if (grid) L$line(X(c(v, v)), Y(c(0, top)), faint, 0.6); L$text(format(signif(10^v, 2), scientific = FALSE, trim = TRUE, drop0trailing = TRUE), X(v), Y(top) - 0.9 * u, size * 0.9, mute, 0.5) }
  for (v in pretty(c(0, top))) if (v <= top) { if (grid) L$line(X(r), Y(c(v, v)), faint, 0.6); L$text(format(v), X(r[1]) - 0.5 * u, Y(v), size * 0.9, mute, 1) }
  if ("summary" %in% keys) { v <- log10(fit$pooled["dor", 1]); if (v > r[1] && v < r[2]) L$line(X(c(v, v)), Y(c(0, top)), mute, 1.1 * line, "33") }
  if (line_deeks) {   # only as far as it stays on the plot
    v <- seq(min(s$x), max(s$x), length.out = 200); e <- (D$intercept + D$bias * v) / log(10); on <- e >= r[1] & e <= r[2]; if (sum(on) > 1) L$line(X(e[on]), Y(v[on]), col_pooled, 1.6 * line)
  }
  L$line(X(r[c(1, 2, 2, 1, 1)]), Y(c(0, 0, top, top, 0)), mute, 1); rad <- 0.5 * u * square / 0.8; px <- X(log10(s$dor)); py <- Y(s$x)
  for (i in seq_len(nrow(s))) L$mark(px[i], py[i], rad, L$mix(paper, col_study, 0.35), col_study, 1.2 * line, pch)
  if (names) dta_names(L, as.character(s$studlab), px, py, rep(rad, nrow(s)), rep(col_study, nrow(s)), order(s$x), NULL, c(X(r[1]), X(r[2]), Y(top), Y(0)), label)
  L$text(L$say$dor, X(mean(r)), Y(top) - 2.4 * u, head, h = 0.5, face = "bold"); L$text(L$say$ess, 0.7 * head / 72, Y(top / 2), head, h = 0.5, face = "bold", rot = 90)
  if (key) for (i in seq_along(keys)) { x <- (i - 1) %% across * (w + left) / across + 0.2 * u; y <- under - low - (i - 1) %/% across * 1.6 * u - 0.3 * u; a <- x + c(0, 2.2 * u)
    if (i == 1) L$mark(x + 1.1 * u, y, rad, L$mix(paper, col_study, 0.35), col_study, 1.2 * line, pch) else if (keys[i] == "line") L$line(a, c(y, y), col_pooled, 1.6 * line) else L$line(a, c(y, y), mute, 1.1 * line, "33")
    L$text(L$say[[keys[i]]], x + 2.8 * u, y, size) }
  grid::popViewport(); invisible(D)
}

# The Fagan nomogram: a straight line from the probability before the test, through the likelihood ratio, to the probability after it.
#   before: from 0 to 1; left out, the median of the studies. intervals: the bars on the right, from the intervals of the likelihood ratios.
dta_fagan <- function(fit, before = stats::median(fit$prevalence), intervals = TRUE, key = TRUE, size = 11, line = 1, font = "sans", col_study = "#1e293b", col_pooled = "#8c1c24", paper = "#ffffff", ink = "#000000", mute = "#475569", words = list()) {
  lr <- log(fit$pooled[c("lr_pos", "lr_neg"), ]); if (!all(is.finite(lr))) { message("No nomogram: there are no likelihood ratios."); return(invisible(fit)) }
  L <- dta_look(size, font, paper, ink, mute, words, fit$level); u <- size / 72
  # Both outer axes are log odds, the left one upside down, so the middle of a line is half the log of the likelihood ratio.
  o <- stats::qlogis(before); after <- o + lr; far <- min(max(6.95, abs(o), abs(after), abs(lr) / 2) + 0.05, 14); half <- 20 * u; H <- 2 * half + 9 * u; W <- 40 * u; x <- c(10, 20, 30) * u; mid <- half + 4.5 * u; Y <- function(v) mid + half * v / far
  L$page(W, H); pc <- c(0.0001, 0.001, 0.01, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 98, 99, 99.5, 99.8, 99.9, 99.99, 99.999, 99.9999); pc <- pc[abs(stats::qlogis(pc / 100)) <= far]
  number <- function(v) format(v, scientific = FALSE, trim = TRUE, drop0trailing = TRUE); at <- stats::qlogis(pc / 100)
  L$line(x[c(1, 1)], Y(c(-far, far)), mute); L$line(x[c(3, 3)], Y(c(-far, far)), mute); ratios <- c(1, 2, 5) * rep(10^(-5:5), each = 3); ratios <- ratios[abs(log(ratios)) / 2 <= min(far, 3.6)]; m <- log(ratios) / 2; L$line(x[c(2, 2)], Y(range(m)), mute)
  col <- c(col_pooled, col_study); lty <- c("solid", "42")
  for (i in 1:2) { if (intervals) L$line(x[3] + (if (i == 1) 0.45 else 0.95) * c(u, u) * 0.5, Y(pmin(pmax(after[i, 2:3], -far), far)), col[i], 3 * line); L$line(x[c(1, 3)], Y(c(-o, after[i, 1])), col[i], 1.8 * line, lty[i]) }
  for (i in seq_along(at)) { L$line(x[1] + c(-0.4 * u, 0), Y(-at[c(i, i)]), mute); L$text(number(pc[i]), x[1] - 0.7 * u, Y(-at[i]), size * 0.8, mute, 1); L$line(x[3] + c(-0.4 * u, 0), Y(at[c(i, i)]), mute); L$text(number(pc[i]), x[3] + 1 * u, Y(at[i]), size * 0.8, mute, 0) }
  for (i in seq_along(m)) { L$line(x[2] + c(-0.2, 0.2) * u, Y(m[c(i, i)]), mute); t <- number(ratios[i]); tw <- L$wide(t, size * 0.8); L$area(x[2] + 0.5 * u + c(0, tw, tw, 0), Y(m[i]) + c(-1, -1, 1, 1) * 0.42 * u, paper); L$text(t, x[2] + 0.5 * u, Y(m[i]), size * 0.8, mute, 0) }
  share <- function(v) paste0(if (v < 0.01) format(signif(100 * v, 2), scientific = FALSE) else format(round(100 * v, if (v < 0.095 || v > 0.905) 1 else 0)), "%"); y <- Y(after[, 1]); apart <- 1.3 * u; if (y[1] - y[2] < apart) y <- mean(y) + c(1, -1) * apart / 2
  L$text(share(before), x[1] - 5.5 * u, Y(-o), size * 1.1, ink, 0.5, "bold"); for (i in 1:2) L$text(share(stats::plogis(after[i, 1])), x[3] + 5.8 * u, y[i], size * 1.1, col[i], 0.5, "bold")
  title <- c(L$say$before, L$say$lr, L$say$after); fit_in <- min(1, 12.6 * u / max(vapply(title, function(s) L$wide(s, size * 0.9, "bold"), 0)))
  for (i in 1:3) L$text(title[i], c(7, 20, 33)[i] * u, mid + half + 2 * u, size * 0.9 * fit_in, h = 0.5, face = "bold")
  if (key) { say <- c(L$say$pos, L$say$neg); kw <- vapply(say, function(k) L$wide(k, size), 0) + 2.8 * u; from <- W / 2 - (sum(kw) + 2 * u) / 2; for (i in 1:2) { L$line(from + c(0, 2.2 * u), c(1.3, 1.3) * u, col[i], 1.8 * line, lty[i]); L$text(say[i], from + 2.8 * u, 1.3 * u, size); from <- from + kw[i] + 2 * u } }
  grid::popViewport(); invisible(fit)
}
