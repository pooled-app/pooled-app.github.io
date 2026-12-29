# Diagnostic accuracy: sensitivity and specificity pooled together with the bivariate model on the exact counts (lme4), and
# its two plots. dat has one row per study: studlab, tp, fp, fn, tn, and subgroup if the studies are in groups.
#   model: "auto" takes a simpler model when the full one cannot be estimated, "full" never does, "separate" pools
#   sensitivity and specificity each on its own. why says what was wrong with the full model.
dta_fit <- function(dat, model = "auto", level = 0.95) {
  n <- nrow(dat); z <- stats::qnorm(1 - (1 - level) / 2); b <- c(sens = NA_real_, spec = NA_real_); V <- S <- matrix(0, 2, 2, dimnames = list(names(b), names(b)))
  yes <- list(sens = dat$tp, spec = dat$tn); no <- list(sens = dat$fn, spec = dat$fp); why <- ""; kind <- ""; exact <- list()
  # bobyqa: with lme4's usual optimiser the intervals can come out far too narrow.
  glmm <- function(formula, d) suppressMessages(suppressWarnings(lme4::glmer(formula, d, family = stats::binomial, control = lme4::glmerControl(optimizer = "bobyqa", optCtrl = list(maxfun = 1e5)))))
  broken <- function(m) inherits(m, "try-error") || !all(is.finite(as.matrix(stats::vcov(m)))) || max(diag(as.matrix(stats::vcov(m)))) > 6.25 || max(vapply(lme4::VarCorr(m), function(v) max(diag(v)), 0)) > 25 || max(0, abs(as.numeric(m@optinfo$derivs$gradient))) > 0.1
  one_value <- vapply(names(b), function(s) !sum(yes[[s]]) || !sum(no[[s]]), NA)   # everyone, or no one: nothing for a model to fit
  if (model != "separate") {
    d <- data.frame(id = factor(rep(seq_len(n), 2)), yes = unlist(yes, use.names = FALSE), no = unlist(no, use.names = FALSE), sens = rep(1:0, each = n), spec = rep(0:1, each = n))
    d <- d[d$yes + d$no > 0, ]
    m <- if (any(one_value)) structure("", class = "try-error") else try(glmm(cbind(yes, no) ~ 0 + sens + spec + (0 + sens + spec | id), d), silent = TRUE)
    v <- if (!broken(m)) matrix(as.numeric(lme4::VarCorr(m)$id), 2)
    why <- if (is.null(v)) "failed" else if (min(diag(v)) < 1e-4) "no_spread" else if (abs(stats::cov2cor(v)[1, 2]) > 0.99) "correlation" else ""
    if (!is.null(v) && (why == "" || model == "full")) { kind <- "bivariate"; b[] <- lme4::fixef(m); V[] <- as.numeric(stats::vcov(m)); S[] <- v }
    else if (model == "full") stop("The bivariate model could not be estimated from these studies.")
  }
  if (kind == "") {
    kind <- "separate"
    for (s in names(b)) {
      d <- data.frame(id = factor(seq_len(n)), yes = yes[[s]], no = no[[s]]); d <- d[d$yes + d$no > 0, ]
      if (one_value[[s]]) { t <- stats::binom.test(sum(d$yes), sum(d$yes + d$no), conf.level = level); exact[[s]] <- c(t$estimate, t$conf.int); b[s] <- V[s, s] <- NA; next }
      m <- try(glmm(cbind(yes, no) ~ 1 + (1 | id), d), silent = TRUE); v <- if (broken(m)) 0 else as.numeric(lme4::VarCorr(m)$id)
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
  say <- utils::modifyList(list(study = "Study", sens = "Sensitivity", spec = "Specificity", ci = paste(ci, "CI"), summary = "Summary", fpr = "1 \u2212 specificity", each = "Each circle is a study",
    point = "Summary point", curve = "Summary ROC curve", conf = paste(ci, "confidence region"), pred = paste(ci, "prediction region")), as.list(words))
  list(say = say, mix = mix, size = size,
    wide = function(x, size, face = "plain") max(0, vapply(x, function(s) grid::convertWidth(grid::grobWidth(grid::textGrob(s, gp = gp(size, face = face))), "inches", valueOnly = TRUE), 0)),
    text = function(s, x, y, size, col = ink, h = 0, face = "plain", rot = 0) grid::grid.text(s, grid::unit(x, "inches"), grid::unit(y, "inches"), hjust = h, vjust = 0.5, rot = rot, gp = gp(size, col, face)),
    line = function(x, y, col, lwd = 1, lty = 1) grid::grid.lines(grid::unit(x, "inches"), grid::unit(y, "inches"), gp = grid::gpar(col = col, lwd = lwd, lty = lty, lineend = "butt")),
    area = function(x, y, fill, col = NA, lwd = 1, lty = 1) grid::grid.polygon(grid::unit(x, "inches"), grid::unit(y, "inches"), gp = grid::gpar(fill = fill, col = col, lwd = lwd, lty = lty)),
    dot = function(x, y, r, fill, col, lwd = 1) grid::grid.circle(grid::unit(x, "inches"), grid::unit(y, "inches"), grid::unit(r, "inches"), gp = grid::gpar(fill = fill, col = col, lwd = lwd)),
    page = function(w, h) { grid::grid.newpage(); grid::grid.rect(gp = grid::gpar(fill = paper, col = NA)); grid::pushViewport(grid::viewport(width = grid::unit(w, "inches"), height = grid::unit(h, "inches"))); grid::grid.polygon(c(0, 1, 1, 0), c(0, 0, 1, 1), gp = grid::gpar(fill = NA, col = NA)) })
}
# A proportion as text: 0.67 or 67%.
dta_number <- function(x, digits, percent) ifelse(is.na(x), "", sprintf(if (percent) paste0("%.", max(0, digits - 2), "f%%") else paste0("%.", digits, "f"), if (percent) 100 * x else x))

# Sensitivity and specificity of every study, side by side or one under the other.
#   order: the rows of dat from top to bottom. counts: the columns with TP, FP, FN and TN. width: of each plot, in cm.
dta_forest <- function(fit, order = seq_len(fit$k), stacked = FALSE, counts = TRUE, estimates = TRUE, percent = FALSE, digits = 2, size = 11, width = 6, square = 0.8, line = 1, spacing = 1,
                       font = "sans", col_square = "#1e293b", col_study = "#1e293b", col_pooled = "#8c1c24", paper = "#ffffff", ink = "#000000", mute = "#475569", words = list()) {
  L <- dta_look(size, font, paper, ink, mute, words, fit$level); d <- fit$dat[order, ]; k <- fit$k; row <- size * 1.75 / 72 * spacing; gap <- size * 1.1 / 72; plot <- width / 2.54; num <- function(x) dta_number(x, digits, percent)
  count <- list(TP = d$tp, FP = d$fp, FN = d$fn, TN = d$tn); names_w <- L$wide(c(L$say$study, L$say$summary, as.character(d$studlab)), size, "bold")
  sides <- lapply(c(sens = "sens", spec = "spec"), function(s) { v <- rbind(fit[[s]][order, , drop = FALSE], fit$pooled[s, ]); has <- !is.na(v[, 1])
    list(v = v, est = num(v[, 1]), ci = ifelse(has, paste0("[", num(v[, 2]), "; ", num(v[, 3]), "]"), "")) })
  est_w <- lapply(sides, function(s) L$wide(s$est, size, "bold")); ci_w <- lapply(sides, function(s) L$wide(c(s$ci, L$say$ci), size, "bold"))
  side_w <- function(s) plot + if (estimates) gap + est_w[[s]] + gap / 2 + ci_w[[s]] else 0
  count_w <- function(which) if (counts) vapply(which, function(w) gap + L$wide(c(w, count[[w]]), size, "bold"), 0) else numeric(0)
  high <- row * (k + 2.6) + size * 2.2 / 72
  # One table: the names, its counts, and the plots named in `which`, with its top at `top`.
  part <- function(which, cols, top) {
    y <- top - row * (seq_len(k + 1) + 0.6) - c(rep(0, k), row * 0.25); head <- top - row * 0.5; foot <- y[k + 1] - row * 0.75
    L$text(L$say$study, 0, head, size, h = 0, face = "bold"); for (i in seq_len(k)) L$text(as.character(d$studlab[i]), 0, y[i], size); L$text(L$say$summary, 0, y[k + 1], size, face = "bold")
    ends <- names_w + cumsum(count_w(cols)); if (counts) for (j in seq_along(cols)) { L$text(cols[j], ends[j], head, size, h = 1, face = "bold"); for (i in seq_len(k)) L$text(count[[cols[j]]][i], ends[j], y[i], size, h = 1) }
    x0 <- max(names_w, ends) + 1.6 * gap
    for (s in which) {
      X <- function(v) x0 + plot * v; v <- sides[[s]]$v; n <- if (s == "sens") d$tp + d$fn else d$tn + d$fp; big <- 0.17 * size / 11 * square * (0.55 + 0.45 * sqrt(n / max(n, 1)))
      L$text(L$say[[s]], X(0.5), head, size, h = 0.5, face = "bold"); L$line(X(c(0, 0)), c(foot, y[1] + row * 0.6), L$mix(mute, paper, 0.5))
      L$line(X(v[c(k + 1, k + 1), 1]), c(foot, y[1] + row * 0.6), col_pooled, 1, "13")
      for (i in seq_len(k)) if (n[i] > 0) { L$line(X(v[i, 2:3]), y[c(i, i)], col_study, 1.2 * line); b <- big[i] / 2; L$area(X(v[i, 1]) + c(-b, b, b, -b), y[i] + c(-b, -b, b, b), col_square) }
      L$area(X(v[k + 1, c(2, 1, 3, 1)]), y[k + 1] + c(0, 1, 0, -1) * 0.1 * size / 11, col_pooled)
      L$line(X(0:1), c(foot, foot), mute); for (tick in seq(0, 1, 0.2)) { L$line(X(c(tick, tick)), foot - c(0, 0.05), mute); L$text(if (percent) paste0(100 * tick, "%") else format(tick), X(tick), foot - 0.06 - size * 0.6 / 72, size * 0.85, mute, 0.5) }
      if (estimates) { a <- x0 + plot + gap + est_w[[s]]; e <- x0 + side_w(s); L$text(L$say$ci, e, head, size, h = 1, face = "bold")
        for (i in seq_len(k + 1)) { face <- if (i > k) "bold" else "plain"; L$text(sides[[s]]$est[i], a, y[i], size, h = 1, face = face); L$text(sides[[s]]$ci[i], e, y[i], size, h = 1, face = face) } }
      x0 <- x0 + side_w(s) + 2 * gap
    }
  }
  if (stacked) {
    a <- c("TP", "FN"); b <- c("TN", "FP"); wide <- max(sum(count_w(a)) + side_w("sens"), sum(count_w(b)) + side_w("spec")) + names_w + 1.6 * gap
    L$page(wide, 2 * high + row); part("sens", a, 2 * high + row); part("spec", b, high)
  } else { all <- names(count); L$page(names_w + sum(count_w(all)) + 1.6 * gap + side_w("sens") + 2 * gap + side_w("spec"), high); part(c("sens", "spec"), all, high) }
  grid::popViewport(); invisible(fit)
}

# The studies, the summary point and what surrounds it, with sensitivity up the side and false alarms along the bottom.
#   pred: the region where a new study would fall; NA draws it from 10 studies on. reversed: the axis reads specificity, from 1 to 0.
dta_roc <- function(fit, curve = TRUE, conf = TRUE, pred = NA, by_size = TRUE, names = FALSE, chance = TRUE, reversed = FALSE, percent = FALSE, size = 11, width = 13, square = 0.8, line = 1,
                    font = "sans", col_study = "#1e293b", col_pooled = "#8c1c24", col_curve = col_study, col_groups = NULL, paper = "#ffffff", ink = "#000000", mute = "#475569", words = list()) {
  L <- dta_look(size, font, paper, ink, mute, words, fit$level); w <- width / 2.54; left <- size * 4.6 / 72; low <- size * 4 / 72; d <- fit$dat; u <- size / 72
  both <- !is.na(fit$sens[, 1]) & !is.na(fit$spec[, 1]); sx <- 1 - fit$spec[both, 1]; sy <- fit$sens[both, 1]; n <- (d$tp + d$fp + d$fn + d$tn)[both]
  dark <- sum(grDevices::col2rgb(paper) * c(0.2126, 0.7152, 0.0722)) < 110; group <- if (is.null(d$subgroup)) NULL else factor(d$subgroup, unique(d$subgroup))
  if (!is.null(group) && is.null(col_groups)) col_groups <- rep_len(if (dark) c("#5b8def", "#d98a1f", "#1fa37a", "#c65bd0", "#e5605f", "#1f9fbd") else c("#1d4ed8", "#d97706", "#059669", "#c026d3", "#b91c1c", "#0891b2"), nlevels(group))
  col <- if (is.null(group)) rep(col_study, sum(both)) else col_groups[as.integer(group)[both]]
  regions <- fit$model == "bivariate" && !fit$why %in% c("no_spread", "correlation") && fit$k > 2; curve <- curve && !is.null(fit$curve); conf <- conf && regions; pred <- regions && (if (is.na(pred)) fit$k >= 10 else pred)
  keys <- c(if (length(sx)) if (is.null(group)) "each" else paste0("group", seq_len(nlevels(group))), "point", if (curve) "curve", if (conf) "conf", if (pred) "pred"); label <- function(k) if (startsWith(k, "group")) levels(group)[as.integer(substring(k, 6))] else L$say[[k]]
  # The key goes under the plot, in as many columns as fit.
  key_w <- max(vapply(keys, function(k) L$wide(label(k), size), 0)) + 3.6 * u; across <- max(1, min(length(keys), floor((w + left) / key_w))); lines <- ceiling(length(keys) / across); under <- low + lines * 1.6 * u + 0.4 * u; H <- w + under + 0.1; W <- left + w + 0.1
  L$page(W, H); X <- function(v) left + w * v; Y <- function(v) under + w * v; faint <- L$mix(mute, paper, 0.75)
  for (tick in seq(0, 1, 0.2)) { s <- function(v) if (percent) paste0(round(100 * v), "%") else format(round(v, 1)); L$line(X(c(tick, tick)), Y(0:1), faint, 0.6); L$line(X(0:1), Y(c(tick, tick)), faint, 0.6)
    L$text(s(if (reversed) 1 - tick else tick), X(tick), Y(0) - 0.9 * u, size * 0.9, mute, 0.5); L$text(s(tick), X(0) - 0.5 * u, Y(tick), size * 0.9, mute, 1) }
  if (chance) L$line(X(0:1), Y(0:1), L$mix(mute, paper, 0.35), 1, "33")
  ring <- function(C) { a <- seq(0, 2 * pi, length.out = 241); p <- fit$coef + t(chol(C)) %*% rbind(cos(a), sin(a)) * sqrt(2 * stats::qf(fit$level, 2, fit$k - 2)); list(x = X(1 - stats::plogis(p[2, ])), y = Y(stats::plogis(p[1, ]))) }
  if (pred) { r <- ring(fit$V + fit$S); L$area(r$x, r$y, L$mix(paper, col_pooled, 0.05), col_pooled, 1.1 * line, "42") }
  if (conf) { r <- ring(fit$V); L$area(r$x, r$y, L$mix(paper, col_pooled, 0.16), col_pooled, 1.3 * line) }
  # The curve is drawn only as far as the studies reach.
  if (curve) { f <- range(pmin(pmax(sx, 0.005), 0.995)); f <- stats::plogis(seq(stats::qlogis(f[1]), stats::qlogis(f[2]), length.out = 200)); b <- fit$curve[["shape"]]; L$line(X(f), Y(stats::plogis(fit$curve[["accuracy"]] * exp(-b / 2) + exp(-b) * stats::qlogis(f))), col_curve, 2 * line) }
  L$line(X(c(0, 1, 1, 0, 0)), Y(c(0, 0, 1, 1, 0)), mute, 1)
  r <- u * 0.55 * square / 0.8 * (if (by_size) 0.6 + 1.5 * sqrt(n / max(n)) else rep(1, length(n))); for (i in order(-r)) L$dot(X(sx[i]), Y(sy[i]), r[i], NA, col[i], 1.3 * line)
  px <- X(1 - fit$pooled["spec", 1]); py <- Y(fit$pooled["sens", 1]); L$dot(px, py, 0.5 * u, col_pooled, paper, 1)
  if (names && length(sx)) {   # each name at the free place nearest to its circle; one that has no room is left out
    small <- size * 0.75; h <- small * 1.15 / 72; taken <- rbind(cbind(X(sx), Y(sy), 2 * r, 2 * r), c(px, py, u, u)); who <- as.character(d$studlab)[both]
    for (i in order(-n)) { tw <- L$wide(who[i], small); spots <- do.call(rbind, lapply(c(0.03, 0.1, 0.2), function(g) { a <- r[i] + g; s <- a + tw / 2; t <- a + h / 2; cbind(X(sx[i]) + c(s, -s, 0, 0, s, s, -s, -s), Y(sy[i]) + c(0, 0, t, -t, t, -t, t, -t)) }))
      free <- apply(spots, 1, function(p) p[1] - tw / 2 > X(0) && p[1] + tw / 2 < X(1) && p[2] - h / 2 > Y(0) && p[2] + h / 2 < Y(1) && !any(abs(taken[, 1] - p[1]) < (taken[, 3] + tw) / 2 & abs(taken[, 2] - p[2]) < (taken[, 4] + h) / 2))
      if (any(free)) { p <- spots[which(free)[1], ]; taken <- rbind(taken, c(p, tw, h)); L$text(who[i], p[1], p[2], small, col[i], 0.5) } }
  }
  L$text(if (reversed) L$say$spec else L$say$fpr, X(0.5), Y(0) - 2.4 * u, size, h = 0.5, face = "bold"); L$text(L$say$sens, 0.7 * u, Y(0.5), size, h = 0.5, face = "bold", rot = 90)
  step <- (w + left) / across
  for (i in seq_along(keys)) { q <- keys[i]; x <- (i - 1) %% across * step + 0.2 * u; y <- under - low - (i - 1) %/% across * 1.6 * u - 0.3 * u; a <- x + c(0, 2.2 * u); m <- x + 1.1 * u
    if (q == "point") L$dot(m, y, 0.5 * u, col_pooled, paper) else if (q == "curve") L$line(a, c(y, y), col_curve, 2 * line) else if (q == "conf") L$line(a, c(y, y), col_pooled, 1.3 * line) else if (q == "pred") L$line(a, c(y, y), col_pooled, 1.1 * line, "42")
    else L$dot(m, y, 0.5 * u, NA, if (q == "each") col_study else col_groups[as.integer(substring(q, 6))], 1.3 * line)
    L$text(label(q), x + 2.8 * u, y, size) }
  grid::popViewport(); invisible(fit)
}
